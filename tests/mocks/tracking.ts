import { vi } from 'vitest';

/** Every tracking setting, so a real ID in the environment can never reach a test. */
const off = {
  PUBLIC_GA4_MEASUREMENT_ID: '',
  PUBLIC_GOOGLE_ADS_ID: '',
  PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL: '',
  PUBLIC_GOOGLE_ADS_CONTACT_LABEL: '',
  PUBLIC_GOOGLE_ADS_BOOKING_LABEL: '',
  PUBLIC_GOOGLE_ADS_CONVERSION_MODE: '',
  PUBLIC_ANALYTICS_DEBUG: '',
  PUBLIC_ENQUIRY_ATTRIBUTION: '',
};
export const ga4 = { PUBLIC_GA4_MEASUREMENT_ID: 'G-TEST123' };
export const directAds = {
  PUBLIC_GOOGLE_ADS_CONVERSION_MODE: 'direct',
  PUBLIC_GOOGLE_ADS_ID: 'AW-123456789',
  PUBLIC_GOOGLE_ADS_ENQUIRY_LABEL: 'enquiry_label',
  PUBLIC_GOOGLE_ADS_CONTACT_LABEL: 'contact_label',
  PUBLIC_GOOGLE_ADS_BOOKING_LABEL: 'booking_label',
};

interface Page {
  env?: Partial<typeof off>;
  /** The canonical path, unless `path` says the address differs. */
  canonical?: string;
  path?: string;
  search?: string;
  host?: string;
  referrer?: string;
  title?: string;
  redirects?: boolean;
  cookies?: string[];
  stored?: Record<string, string>;
  /** Makes localStorage throw, as some private modes do. */
  blockedStorage?: boolean;
  gtag?: ((...args: unknown[]) => void) | null;
}

/** A page with a fake Google tag. Nothing in it can reach the network. */
export async function openPage({
  env = ga4,
  path,
  canonical = path ?? '/',
  search = '',
  host = 'fintaxtech.co.uk',
  referrer = '',
  title = 'Page title | FinTaxTech',
  redirects = false,
  cookies = [],
  stored = {},
  blockedStorage = false,
  gtag,
}: Page = {}) {
  vi.resetModules();
  for (const [name, value] of Object.entries({ ...off, ...env })) vi.stubEnv(name, value);
  const calls: any[][] = [];
  const scripts: { src: string; async: boolean }[] = [];
  const jar = new Set(cookies);
  const storage = new Map(Object.entries(stored));
  const listeners = new Map<string, (event: any) => void>();
  const listen = (name: string, listener: (event: any) => void) => {
    if (listeners.has(name)) throw new Error(`${name} has two listeners`);
    listeners.set(name, listener);
  };
  const use = <T>(work: () => T) => {
    if (blockedStorage) throw new Error('Storage is blocked');
    return work();
  };
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => use(() => storage.get(key) ?? null),
    setItem: (key: string, value: string) => use(() => void storage.set(key, value)),
    removeItem: (key: string) => use(() => void storage.delete(key)),
  });
  vi.stubGlobal('window', {
    dataLayer: [],
    ...(gtag !== null && { gtag: gtag ?? ((...args: unknown[]) => void calls.push(args)) }),
    addEventListener: listen,
  });
  vi.stubGlobal('location', {
    origin: `https://${host}`,
    hostname: host,
    pathname: path ?? canonical,
    search,
  });
  vi.stubGlobal(
    'Element',
    class {
      closest() {
        return this;
      }
    },
  );
  vi.stubGlobal('document', {
    referrer,
    // A demonstration puts the name from its link here. It must never be sent.
    title: 'Private Name Ltd',
    get cookie() {
      return [...jar].map((name) => `${name}=1`).join('; ');
    },
    set cookie(value: string) {
      if (value.includes('Max-Age=0')) jar.delete(value.split('=')[0]);
    },
    createElement: () => ({}),
    head: { append: (script: any) => scripts.push(script) },
    addEventListener: listen,
    querySelector: (selector: string) => {
      if (selector.includes('canonical')) return { href: `https://fintaxtech.co.uk${canonical}` };
      if (selector.includes('refresh')) return redirects ? {} : null;
      if (selector.includes('og:title')) return { content: title };
      return null;
    },
  });
  const analytics = await import('../../src/lib/analytics');
  return {
    ...analytics,
    calls,
    scripts,
    jar,
    storage,
    events: (name?: string) =>
      calls
        .filter(([command, event]) => command === 'event' && (!name || event === name))
        .map(([, event, parameters]) => ({ event, ...parameters })),
    allow: (analyticsAllowed = true, advertising = true) =>
      analytics.setConsent({ analytics: analyticsAllowed, advertising }),
    emit: (name: string, event: any) => listeners.get(name)!(event),
    click(href: string, dataset: Record<string, string> = {}, attributes: string[] = []) {
      const url = new URL(href, `https://${host}`);
      const target = Object.assign(new (Element as any)(), {
        protocol: url.protocol,
        hostname: url.hostname,
        pathname: url.pathname,
        origin: url.origin,
        dataset,
        hasAttribute: (name: string) => attributes.includes(name),
      });
      listeners.get('click')!({ target, defaultPrevented: false });
    },
  };
}

export function closePage() {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
}
