import { canonicalURL } from './seo';

export interface SitemapPage {
  path: string;
  // When the page's content last changed. Leave it out unless the date is known: search engines
  // stop trusting a sitemap's dates when they turn out to be wrong.
  changed?: Date;
}

export function sitemapXML(pages: SitemapPage[]) {
  const dates = new Map<string, Date | undefined>();
  for (const { path, changed } of pages) {
    const url = canonicalURL(path);
    dates.set(url, changed ?? dates.get(url));
  }
  const entries = [...dates].map(
    ([url, changed]) =>
      `<url><loc>${url}</loc>${changed ? `<lastmod>${changed.toISOString().slice(0, 10)}</lastmod>` : ''}</url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join('')}</urlset>`;
}
