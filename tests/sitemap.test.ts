import { describe, it, expect } from 'vitest';
import { sitemapXML } from '../src/lib/sitemap';

describe('sitemap', () => {
  it('lists each page once and dates only the pages whose last change is known', () => {
    const xml = sitemapXML([
      { path: '/' },
      { path: '/blog/' },
      { path: '/blog/', changed: new Date('2027-01-01') },
      { path: '/blog/example/', changed: new Date('2026-12-24') },
      { path: '/blog/example/' },
    ]);
    expect([...xml.matchAll(/<url>(.*?)<\/url>/g)].map(([, entry]) => entry)).toEqual([
      '<loc>https://fintaxtech.co.uk/</loc>',
      '<loc>https://fintaxtech.co.uk/blog/</loc><lastmod>2027-01-01</lastmod>',
      '<loc>https://fintaxtech.co.uk/blog/example/</loc><lastmod>2026-12-24</lastmod>',
    ]);
  });
});
