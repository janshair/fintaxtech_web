import { appKnowledge } from '../src/content/app-knowledge';
import { describe, expect, it, vi } from 'vitest';
import { company } from '../src/content/site';
import { pages } from '../src/content/pages';
import { publicProfiles } from '../src/content/social';
import { indexablePaths, seoPages } from '../src/content/seo';
import { structuredData } from '../src/lib/seo';
import { GET as getLLMS } from '../src/pages/llms.txt';
import { locations } from '../src/content/locations';
// The article list comes from Astro's content collection, which only exists inside a build.
vi.mock('../src/lib/blog', () => ({ getPublishedPosts: async () => [] }));

describe('company identity and discovery', () => {
  it('connects the visible company identity to the registered entity and official profiles', () => {
    const graph = structuredData('/about/', pages.about.title, pages.about.intro)['@graph'];
    const organization = graph.find((node) => node['@type'] === 'Organization');
    expect(organization).toMatchObject({
      '@id': `${company.url}/#organization`,
      name: company.name,
      legalName: company.legal,
      description: `${company.description} ${company.scope}`,
      slogan: company.tagline,
      identifier: {
        '@type': 'PropertyValue',
        propertyID: 'Companies House',
        value: company.number,
        url: company.registryURL,
      },
      sameAs: [...publicProfiles.map((profile) => profile.url), company.registryURL],
    });
    expect(graph.find((node) => node['@type'] === 'AboutPage')).toMatchObject({
      mainEntity: { '@id': `${company.url}/#organization` },
    });
  });

  it('keeps the optional agent summary aligned with identity and canonical public routes', async () => {
    const summary = await (await getLLMS()).text();
    for (const location of locations) {
      const link = `[${location.name}](${location.canonical})`;
      if (location.indexable) expect(summary).toContain(link);
      else expect(summary).not.toContain(link);
    }
    for (const path of [
      '/book/',
      '/services/',
      '/services/websites/london/',
      '/services/mobile-apps/scotland/',
      '/work/client-01/',
      '/ai-content-policy/',
    ])
      expect(summary).toContain(`](${company.url}${path})`);
    for (const value of [
      company.description,
      company.tagline,
      company.legal,
      company.number,
      company.registryURL,
    ])
      expect(summary).toContain(value);
    for (const profile of publicProfiles) expect(summary).toContain(profile.url);
    const links = [...summary.matchAll(/\]\((https:[^)]+)\)/g)].map((match) => new URL(match[1]));
    for (const url of links.filter((url) => url.origin === company.url)) {
      if (
        url.pathname === '/sitemap.xml' ||
        appKnowledge.some((app) => app.llmsRoute === url.pathname)
      )
        continue;
      expect(indexablePaths).toContain(url.pathname);
      expect(seoPages[url.pathname]?.noindex).not.toBe(true);
    }
    expect(summary).toContain('not access control');
    expect(summary).toContain('after full payment');
  });
});
