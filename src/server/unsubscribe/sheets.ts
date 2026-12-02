import { randomBytes } from 'node:crypto';
import { validContactEmail } from '../../lib/email.ts';
import { unsubscribePage, unsubscribeResponseOrigin } from '../../lib/unsubscribe.ts';

export interface SuppressionStore {
  suppress(email: string): Promise<void>;
  isSuppressed(email: string): Promise<boolean>;
  createLink(email: string, placement?: 'fragment' | 'query'): Promise<string>;
}

export function createSheetsSuppressionStore(
  endpoint: string,
  secret: string,
  fetcher: typeof fetch = fetch,
): SuppressionStore {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint))
    throw new Error('Invalid unsubscribe Apps Script URL');
  if (!/^[a-f0-9]{64}$/.test(secret)) throw new Error('Invalid unsubscribe integration secret');

  async function call(
    action: 'suppress' | 'check' | 'register-link',
    address: string,
    token?: string,
  ) {
    if (typeof address !== 'string' || address.length > 320 || !validContactEmail(address))
      throw new Error('Invalid email address');
    const email = address.trim().toLowerCase();
    const signal = AbortSignal.timeout(18_000);
    let response = await fetcher(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action, email, token }),
      redirect: 'manual',
      signal,
    });
    // ContentService returns the result at a temporary URL. Never replay the POST there.
    if (response.status === 302 || response.status === 303) {
      const result = new URL(response.headers.get('location') ?? '');
      if (
        result.origin !== unsubscribeResponseOrigin ||
        result.pathname !== '/macros/echo' ||
        result.username ||
        result.password
      )
        throw new Error('Unexpected unsubscribe response origin');
      await response.body?.cancel();
      response = await fetcher(result, { redirect: 'error', signal });
    }
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
      throw new Error('Unsubscribe register unavailable');
    const data = await response.json();
    if (data?.ok !== true) throw new Error('Unsubscribe register unavailable');
    return data;
  }

  return {
    async suppress(email) {
      await call('suppress', email);
    },
    async isSuppressed(email) {
      const data = await call('check', email);
      if (typeof data.suppressed !== 'boolean') throw new Error('Unsubscribe register unavailable');
      return data.suppressed;
    },
    async createLink(email, placement = 'fragment') {
      const token = randomBytes(32).toString('base64url');
      await call('register-link', email, token);
      const link = new URL(unsubscribePage, 'https://fintaxtech.co.uk');
      if (placement === 'query') link.searchParams.set('token', token);
      else link.hash = new URLSearchParams({ token }).toString();
      return link.href;
    },
  };
}
