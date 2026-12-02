import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { createSheetsSuppressionStore } from '../src/server/unsubscribe/sheets';

const secret = 'ab'.repeat(32);
const inputEmail = '  Test.User+Campaign@Example.com ';
const email = 'test.user+campaign@example.com';
const date = Date.UTC(2026, 11, 1);
const headers = ['Email', 'Channel', 'Source', 'Unsubscribed At (UTC)', 'Status'];
const endpoint = 'https://script.google.com/macros/s/TEST_ONLY/exec';
const googleResponse = 'https://script.googleusercontent.com/macros/echo?test';
function fakeAppsScript() {
  const rows = [headers.slice()];
  let locked = false;
  let now = date;
  const cache = new Map<string, string>();
  const values = new Map([
    ['UNSUBSCRIBE_SCRIPT_SECRET', secret],
    ['UNSUBSCRIBE_SPREADSHEET_ID', 'TEST_SPREADSHEET'],
  ]);
  const releaseLock = vi.fn(() => {
    expect(locked).toBe(true);
    locked = false;
  });
  const tryLock = vi.fn(() => {
    expect(locked).toBe(false);
    locked = true;
    return true;
  });
  const get = vi.fn((_spreadsheet, range) => {
    expect(locked).toBe(true);
    expect(range).toBe('Unsubscribed!A1:E');
    return { values: rows };
  });
  const append = vi.fn((record, _spreadsheet, range, options) => {
    expect(locked).toBe(true);
    expect(range).toBe('Unsubscribed!A1:E');
    expect(options).toMatchObject({ valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS' });
    rows.push(...record.values);
    return { updates: { updatedRows: 1 } };
  });
  const context = {
    Date: class extends Date {
      static now() {
        return now;
      }
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (name: string) => values.get(name),
        getProperties: () => Object.fromEntries(values),
        deleteProperty: (name: string) => values.delete(name),
        setProperty: (name: string, value: string) => values.set(name, value),
      }),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      computeDigest: (_algorithm: string, data: string) =>
        createHash('sha256').update(data).digest(),
      base64EncodeWebSafe: (bytes: Buffer) => bytes.toString('base64url'),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (name: string) => cache.get(name),
        put: (name: string, value: string) => {
          expect(locked).toBe(true);
          cache.set(name, value);
        },
      }),
    },
    HtmlService: {
      createHtmlOutput: (html: string) => ({ setTitle: () => ({ addMetaTag: () => html }) }),
    },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (value: string) => ({ text: value, setMimeType: () => value }),
    },
    LockService: { getScriptLock: () => ({ tryLock, releaseLock }) },
    Sheets: { Spreadsheets: { Values: { get, append } } },
  };
  const { doPost, doGet } = runInNewContext(
    readFileSync('scripts/google-apps-script/unsubscribe/Code.gs', 'utf8') +
      '\n({ doGet, doPost });',
    context,
  );
  return {
    rows,
    get,
    append,
    releaseLock,
    tryLock,
    values,
    advance(ms: number) {
      now += ms;
    },
    doGet,
    send(data: unknown) {
      return JSON.parse(
        doPost({ postData: { type: 'application/json', contents: JSON.stringify(data) } }),
      );
    },
    website(fields: Record<string, string>, queryString?: string): string {
      return doPost({
        queryString,
        postData: {
          type: 'application/x-www-form-urlencoded',
          contents: new URLSearchParams(fields).toString(),
        },
        parameters: Object.fromEntries(
          Object.entries(fields).map(([name, value]) => [name, [value]]),
        ),
      });
    },
  };
}

describe('personalised unsubscribe links', () => {
  it('registers an opaque token through the private integration and prefills without writing', async () => {
    const gs = fakeAppsScript();
    const fetcher: typeof fetch = async (_, request) =>
      Response.json(gs.send(JSON.parse(String(request?.body))));
    const store = createSheetsSuppressionStore(endpoint, secret, fetcher);
    await expect(store.createLink('not-an-email')).rejects.toThrow();
    const link = new URL(await store.createLink(inputEmail));
    const token = new URLSearchParams(link.hash.slice(1)).get('token')!;
    expect(link.origin + link.pathname).toBe('https://fintaxtech.co.uk/unsub/');
    expect(link.search).toBe('');
    expect(token).toMatch(/^[a-zA-Z0-9_-]{43}$/);
    expect(Buffer.from(token, 'base64url').includes(Buffer.from(email))).toBe(false);
    expect([...gs.values.keys()].every((key) => !key.includes(token))).toBe(true);
    expect(JSON.parse(gs.website({ action: 'website-prefill', token }))).toEqual({
      ok: true,
      email,
    });
    expect(gs.doGet().text).toContain('/unsub/');
    expect(gs.append).not.toHaveBeenCalled();
    expect(gs.get).not.toHaveBeenCalled();
    expect(new URL(await store.createLink(email, 'query')).searchParams.get('token')).not.toBe(
      token,
    );
  });

  it('rejects unknown, expired and unauthenticated links and removes expired registrations', async () => {
    const gs = fakeAppsScript();
    const token = 'a'.repeat(43);
    const second = 'b'.repeat(43);
    const issue = (token: string, key = secret) =>
      gs.send({ action: 'register-link', email, secret: key, token });
    const prefill = (token: string) => JSON.parse(gs.website({ action: 'website-prefill', token }));
    expect(issue(token, '')).toEqual({ ok: false });
    expect(prefill(token)).toEqual({ ok: false });
    expect(issue(token)).toEqual({ ok: true });
    expect(issue(token)).toEqual({ ok: false });
    expect(prefill('invalid')).toEqual({ ok: false });
    expect(prefill(second)).toEqual({ ok: false });
    gs.advance(365 * 24 * 60 * 60 * 1000);
    expect(prefill(token)).toEqual({ ok: false });
    expect(issue(second)).toEqual({ ok: true });
    expect([...gs.values.keys()].filter((key) => key.startsWith('UNSUBSCRIBE_LINK_'))).toHaveLength(
      1,
    );
    expect(gs.rows).toHaveLength(1);
  });
});

describe('Google Sheets suppression register', () => {
  it('checks and appends while locked, uses raw strings, and preserves the original timestamp on repeat', () => {
    const gs = fakeAppsScript();
    expect(gs.send({ secret, action: 'check', email })).toEqual({ ok: true, suppressed: false });
    expect(gs.send({ secret, action: 'suppress', email: '=Example@Example.com' })).toEqual({
      ok: true,
    });
    expect(gs.send({ secret, action: 'suppress', email: '  =EXAMPLE@example.com  ' })).toEqual({
      ok: true,
    });
    expect(gs.send({ secret, action: 'check', email: '=example@example.com' })).toEqual({
      ok: true,
      suppressed: true,
    });
    expect(gs.append).toHaveBeenCalledTimes(1);
    expect(gs.rows[1]).toEqual([
      '=example@example.com',
      'Email',
      'Website',
      expect.stringMatching(/^\d{4}-.*Z$/),
      'Unsubscribed',
    ]);
    expect(gs.releaseLock).toHaveBeenCalledTimes(4);
  });

  it('rejects unauthenticated and invalid requests, times out safely, and releases locks on failure', () => {
    const gs = fakeAppsScript();
    expect(gs.send({ secret: 'x', action: 'suppress', email })).toEqual({ ok: false });
    expect(gs.send({ secret, action: 'suppress', email: 'not-an-email' })).toEqual({ ok: false });
    expect(gs.get).not.toHaveBeenCalled();
    gs.tryLock.mockReturnValueOnce(false);
    expect(gs.send({ secret, action: 'suppress', email })).toEqual({ ok: false });
    expect(gs.releaseLock).not.toHaveBeenCalled();
    gs.append.mockImplementationOnce(() => {
      throw new Error('Sheet unavailable');
    });
    expect(gs.send({ secret, action: 'suppress', email })).toEqual({ ok: false });
    expect(gs.releaseLock).toHaveBeenCalledOnce();
    expect(gs.rows).toHaveLength(1);
    gs.rows[0][0] = 'Misconfigured';
    expect(gs.send({ secret, action: 'check', email })).toEqual({ ok: false });
  });

  it('follows the standard Google response redirect by GET without forwarding the shared key', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(null, { status: 302, headers: { Location: googleResponse } }),
      )
      .mockResolvedValueOnce(Response.json({ ok: true, suppressed: true }));
    const store = createSheetsSuppressionStore(endpoint, secret, fetcher);
    await expect(store.isSuppressed(inputEmail)).resolves.toBe(true);
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ secret, action: 'check', email }),
    });
    expect(fetcher.mock.calls[1][1]).not.toHaveProperty('body');
    expect(fetcher.mock.calls[1][0].toString()).toBe(googleResponse);
  });

  it('fails closed on an unexpected redirect, a bad response or a Sheets failure', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(null, { status: 302, headers: { Location: 'https://elsewhere.example/' } }),
      )
      .mockResolvedValueOnce(Response.json({ ok: false }))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    const store = createSheetsSuppressionStore(endpoint, secret, fetcher);
    await expect(store.suppress(email)).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledOnce();
    await expect(store.suppress(email)).rejects.toThrow();
    await expect(store.isSuppressed(email)).rejects.toThrow();
  });
});

describe('public unsubscribe form', () => {
  it('only allows opt-out and token prefill and rejects invalid and abusive form submissions', () => {
    const gs = fakeAppsScript();
    const send = (fields: Record<string, string>, queryString?: string) =>
      JSON.parse(gs.website(fields, queryString));
    expect(send({ action: 'check', email })).toEqual({ ok: false });
    expect(send({ action: 'suppress', email })).toEqual({ ok: false });
    expect(send({ action: 'register-link', email })).toEqual({ ok: false });
    expect(send({ action: 'website-submit', email: 'invalid' })).toEqual({ ok: false });
    expect(send({ action: 'website-submit', email: 'x'.repeat(2049) })).toEqual({ ok: false });
    expect(send({ action: 'website-submit', email, website: 'filled by a bot' })).toEqual({
      ok: false,
    });
    expect(send({ action: 'website-submit', email }, 'action=check')).toEqual({ ok: false });
    expect(gs.get).not.toHaveBeenCalled();
    expect(gs.append).not.toHaveBeenCalled();
  });

  it('returns the same success for a repeat and never exposes register state', () => {
    const gs = fakeAppsScript();
    const submit = (email: string) => JSON.parse(gs.website({ action: 'website-submit', email }));
    expect(submit(inputEmail)).toEqual({ ok: true });
    expect(submit(email)).toEqual({ ok: true });
    expect(submit(email.toUpperCase())).toEqual({ ok: true });
    expect(gs.append).toHaveBeenCalledOnce();
    expect(gs.rows[1][0]).toBe(email);
    expect(gs.website({ action: 'website-form', email })).toContain('You have been unsubscribed.');
    expect(gs.website({ action: 'website-form', email })).not.toContain(email);
    gs.append.mockImplementationOnce(() => {
      throw new Error('Sheets unavailable');
    });
    const failed = gs.website({ action: 'website-form', email: 'different@example.com' });
    expect(failed).toContain('We couldn’t process your request.');
    expect(failed).not.toContain('You have been unsubscribed.');
    expect(gs.rows).toHaveLength(2);
  });

  it('throttles public submissions without affecting trusted register checks', () => {
    const gs = fakeAppsScript();
    const submit = () => JSON.parse(gs.website({ action: 'website-submit', email }));
    for (let i = 0; i < 40; i++) expect(submit()).toEqual({ ok: true });
    expect(submit()).toEqual({ ok: false });
    expect(gs.send({ action: 'check', email, secret })).toEqual({ ok: true, suppressed: true });
    gs.advance(60_000);
    expect(submit()).toEqual({ ok: true });
    expect(gs.append).toHaveBeenCalledOnce();
  });
});
