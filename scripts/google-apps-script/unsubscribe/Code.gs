const REGISTER = 'Unsubscribed!A1:E';
const HEADERS = ['Email', 'Channel', 'Source', 'Unsubscribed At (UTC)', 'Status'];
const LINK_PREFIX = 'UNSUBSCRIBE_LINK_';
const LINK_LIMIT = 1000;
const LINK_LIFETIME = 365 * 24 * 60 * 60 * 1000;

function doGet() {
  return ContentService.createTextOutput('Unsubscribe at https://fintaxtech.co.uk/unsub/');
}

function doPost(event) {
  let nativeForm = false;
  try {
    const post = event?.postData;
    const type = post?.type?.split(';')[0].trim();
    const web = type === 'application/x-www-form-urlencoded';
    const fields = event?.parameters ?? {};
    nativeForm = web && fields.action?.[0] === 'website-form';
    if (event?.queryString || !post?.contents || post.contents.length > 2048)
      return nativeForm ? confirmation(false) : reply({ ok: false });

    const properties = PropertiesService.getScriptProperties();
    if (web) {
      const result = handleWebsite(fields, properties);
      return nativeForm ? confirmation(result.ok) : reply(result);
    }
    if (type !== 'application/json') return reply({ ok: false });
    const input = JSON.parse(post.contents);
    const secret = properties.getProperty('UNSUBSCRIBE_SCRIPT_SECRET');
    if (!authorised(input?.secret, secret)) return reply({ ok: false });

    const email = normaliseEmail(input.email);
    if (!email) return reply({ ok: false });
    if (input.action === 'register-link') {
      if (!validToken(input.token)) return reply({ ok: false });
      return reply(withLock(() => registerLink(properties, input.token, email)));
    }
    if (input.action !== 'suppress' && input.action !== 'check') return reply({ ok: false });
    return reply(withLock(() => useRegister(properties, input.action, email)));
  } catch {
    // Keep exception details, request contents and the register out of application logs.
    return nativeForm ? confirmation(false) : reply({ ok: false });
  }
}

function handleWebsite(fields, properties) {
  if (Object.values(fields).some((values) => !Array.isArray(values) || values.length !== 1))
    return { ok: false };
  const action = fields.action?.[0];
  if (action === 'website-prefill') {
    const token = fields.token?.[0];
    if (!validToken(token)) return { ok: false };
    return withLock(() => {
      if (!allowWebsiteRequest('prefill', 90)) return { ok: false };
      const stored = properties.getProperty(linkKey(token));
      if (!stored) return { ok: false };
      const entry = JSON.parse(stored);
      const email = normaliseEmail(entry.email);
      return email && entry.expiresAt > Date.now() ? { ok: true, email } : { ok: false };
    });
  }
  if (action !== 'website-submit' && action !== 'website-form') return { ok: false };
  const email = normaliseEmail(fields.email?.[0]);
  if (!email || fields.website?.[0]) return { ok: false };

  return withLock(() => {
    if (!allowWebsiteRequest('submit', 40)) return { ok: false };
    return useRegister(properties, 'suppress', email);
  });
}

function allowWebsiteRequest(kind, limit) {
  const cache = CacheService.getScriptCache();
  const key = 'unsubscribe-' + kind + '-' + Math.floor(Date.now() / 60000);
  const count = Number(cache.get(key) ?? '0');
  if (count >= limit) return false;
  cache.put(key, String(count + 1), 120);
  return true;
}

function withLock(run) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return { ok: false };
  try {
    return run();
  } finally {
    lock.releaseLock();
  }
}

function useRegister(properties, action, email) {
  const spreadsheet = properties.getProperty('UNSUBSCRIBE_SPREADSHEET_ID');
  if (!spreadsheet) return { ok: false };
  const [header, ...rows] = Sheets.Spreadsheets.Values.get(spreadsheet, REGISTER).values || [];
  if (JSON.stringify(header) !== JSON.stringify(HEADERS)) return { ok: false };
  let exists = false;
  for (const row of rows) {
    if (row.every((value) => value === '')) continue;
    const [address, channel, , , status] = row;
    if (
      typeof address !== 'string' ||
      !address.trim() ||
      channel !== 'Email' ||
      status !== 'Unsubscribed'
    )
      return { ok: false };
    if (address.trim().toLowerCase() === email) exists = true;
  }
  if (action === 'check') return { ok: true, suppressed: exists };
  if (!exists) {
    const result = Sheets.Spreadsheets.Values.append(
      { values: [[email, 'Email', 'Website', new Date().toISOString(), 'Unsubscribed']] },
      spreadsheet,
      REGISTER,
      { valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS' },
    );
    if (result.updates?.updatedRows !== 1) return { ok: false };
  }
  return { ok: true };
}

function normaliseEmail(value) {
  if (typeof value !== 'string' || value.length > 320) return undefined;
  const email = value.trim().toLowerCase();
  if (!email || email.length > 254) return undefined;
  const parts = email.split('@');
  if (parts.length !== 2) return undefined;
  const [local, domain] = parts;
  const labels = domain.split('.');
  return local.length <= 64 &&
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) &&
    !local.startsWith('.') &&
    !local.endsWith('.') &&
    !local.includes('..') &&
    labels.length >= 2 &&
    labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)) &&
    /^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i.test(labels[labels.length - 1])
    ? email
    : undefined;
}

function validToken(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{43}$/.test(value);
}

function linkKey(token) {
  const digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    token,
    Utilities.Charset.UTF_8,
  );
  return LINK_PREFIX + Utilities.base64EncodeWebSafe(digest).replace(/=+$/, '');
}

function registerLink(properties, token, email) {
  const now = Date.now();
  const key = linkKey(token);
  let count = 0;
  for (const [name, value] of Object.entries(properties.getProperties())) {
    if (!name.startsWith(LINK_PREFIX)) continue;
    if (JSON.parse(value).expiresAt <= now) properties.deleteProperty(name);
    else {
      if (name === key) return { ok: false };
      count++;
    }
  }
  if (count >= LINK_LIMIT) return { ok: false };
  properties.setProperty(key, JSON.stringify({ email, expiresAt: now + LINK_LIFETIME }));
  return { ok: true };
}

function authorised(value, expected) {
  if (
    typeof value !== 'string' ||
    !/^[a-f0-9]{64}$/.test(value) ||
    typeof expected !== 'string' ||
    !/^[a-f0-9]{64}$/.test(expected)
  )
    return false;
  let different = 0;
  for (let i = 0; i < 64; i++) different |= value.charCodeAt(i) ^ expected.charCodeAt(i);
  return different === 0;
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function confirmation(ok) {
  const title = ok ? 'You have been unsubscribed.' : 'We couldn’t process your request.';
  const body = ok
    ? 'You will no longer receive marketing emails from FinTaxTech at this email address.'
    : 'Please try again or contact <a href="mailto:ask@fintaxtech.co.uk">ask@fintaxtech.co.uk</a> to unsubscribe.';
  const html =
    '<!doctype html><html lang="en-GB"><head><meta charset="utf-8">' +
    '<meta name="referrer" content="no-referrer"><style>' +
    ':root{color-scheme:light dark}body{font:1rem/1.6 system-ui;margin:0;padding:2rem}' +
    'main{max-width:36rem;margin:auto}a:focus-visible{outline:2px solid currentColor}' +
    '</style></head><body><main><h1>' +
    title +
    '</h1><p>' +
    body +
    '</p><p><a target="_top" href="https://fintaxtech.co.uk/unsub/">Back to FinTaxTech</a></p></main></body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle(title)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
