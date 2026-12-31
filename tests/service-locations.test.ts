import { describe, expect, it } from 'vitest';
import { createLocation, homeCountry, locationAliases, locations } from '../src/content/locations';
import { pricedServices } from '../src/content/priced-services';
import {
  createServiceLocationPage,
  serviceLocationAliases,
  serviceLocationFromPath,
  serviceLocationPages,
  serviceLocationPath,
  servicePages,
} from '../src/content/service-locations';
import { indexablePaths, seoPages } from '../src/content/seo';
import { company } from '../src/content/site';
import { canonicalURL, structuredData } from '../src/lib/seo';
import type { ServiceId } from '../src/lib/types';

const serviceIds = Object.keys(servicePages) as ServiceId[];
const subjects: Record<ServiceId, string> = {
  websites: 'Web Design Agency',
  'mobile-apps': 'Mobile App Development',
  'ai-automation': 'AI Automation',
  branding: 'Branding Agency',
  seo: 'SEO Services',
};
// Main service pages that target a broader search than their area pages.
const mainPageSubjects: Partial<typeof subjects> = {
  branding: 'Logo Design & Branding Agency',
  'ai-automation': 'AI Agents & Automation',
};
const targetHeadings: Record<string, string> = {
  '/services/websites/dundee/': 'Web Design and Development in Dundee',
  '/services/websites/scotland/': 'Web Design and Development in Scotland',
  '/services/branding/dundee/': 'Logo Design and Branding in Dundee',
  '/services/mobile-apps/wolverhampton/': 'Mobile App Development in Wolverhampton',
  '/services/mobile-apps/scotland/': 'Mobile App Development in Scotland',
  '/services/ai-automation/stirling/': 'Digital Transformation Services in Stirling',
  '/services/seo/bournemouth/': 'SEO Services in Bournemouth',
};

describe('service location pages', () => {
  it('uses the existing canonical service routes and a variant for each canonical location', () => {
    expect(serviceIds.map((id) => servicePages[id].route)).toEqual([
      '/services/websites/',
      '/services/mobile-apps/',
      '/services/ai-automation/',
      '/services/branding/',
      '/services/seo/',
    ]);
    expect(serviceLocationPages).toHaveLength(serviceIds.length * locations.length);
    for (const service of serviceIds) {
      expect(indexablePaths).toContain(servicePages[service].route);
      expect(servicePages[service].seoTitle).toBe(
        `${mainPageSubjects[service] ?? subjects[service]} for UK Businesses | FinTaxTech`,
      );
      for (const location of locations) {
        const path = serviceLocationPath(service, location);
        const page = serviceLocationFromPath(path)!;
        expect(page.location).toBe(location);
        expect(page.service).toBe(service);
        const audience =
          location.areaType !== 'City'
            ? `Businesses Across ${location.inText}`
            : location.name.includes(',')
              ? `Businesses in ${location.name}`
              : `${location.name} Businesses`;
        expect(page.searchTitle).toBe(
          targetHeadings[path] ?? `${subjects[service]} for ${audience}`,
        );
        const heading = {
          'ai-automation': `AI and Software Automation for ${audience}`,
          seo: `SEO, AEO and GEO Services for ${audience}`,
        }[service as string];
        expect(page.heading).toBe(targetHeadings[path] ?? heading ?? page.searchTitle);
        expect(page.intro).toMatch(/deliver projects remotely/);
        expect(page.description).toContain(location.inText);
        expect(seoPages[path].title).toBe(page.searchTitle);
        expect(canonicalURL(`${path}?utm_source=test`)).toBe(company.url + path);
      }
    }
    for (const key of ['path', 'heading', 'description'] as const)
      expect(new Set(serviceLocationPages.map((page) => page[key])).size).toBe(
        serviceLocationPages.length,
      );
    for (const path of [
      '/services/unknown/dundee/',
      '/services/websites/unknown/',
      '/services/branding/Dundee/',
      '/services/prompt-services/dundee/',
      '/services/ai-automation/__proto__/',
    ]) {
      expect(serviceLocationFromPath(path)).toBeUndefined();
      expect(seoPages[path]).toBeUndefined();
    }
  });

  it('indexes every service variant and keeps local evidence where it has been written', () => {
    for (const page of serviceLocationPages) {
      expect(indexablePaths).toContain(page.path);
      expect(seoPages[page.path].noindex).toBeFalsy();
    }
    const evidenced = serviceLocationPages.filter(({ evidence }) => evidence?.indexingReason);
    expect(evidenced.map(({ path }) => path)).toEqual([
      '/services/websites/london/',
      '/services/websites/dundee/',
      '/services/websites/scotland/',
      '/services/mobile-apps/wolverhampton/',
      '/services/mobile-apps/scotland/',
      '/services/ai-automation/stirling/',
      '/services/ai-automation/scotland/',
      '/services/branding/dundee/',
      '/services/branding/scotland/',
      '/services/seo/london/',
      '/services/seo/bournemouth/',
      '/services/seo/dundee/',
      '/services/seo/scotland/',
    ]);
    const scotland = serviceLocationFromPath('/services/mobile-apps/scotland/')!;
    expect(evidenced[0].evidence?.paragraphs.join(' ')).toContain('postcode coverage checker');
    expect(scotland.evidence?.paragraphs.join(' ')).toContain(
      'Metoni and Safos are products FinTaxTech built and published.',
    );
    expect(scotland.evidence?.links.map(({ href }) => href)).toEqual([
      '/metoni/',
      '/safos/',
      '/estimate/mobile/',
      '/blog/why-mobile-app-quotes-vary/',
      '/blog/how-to-choose-an-app-development-agency/',
    ]);
  });

  it('tells overseas readers that prices are in pounds on pages that show them', () => {
    const ireland = serviceLocationPages.filter(({ location }) => location.slug === 'ireland');
    expect(ireland).toHaveLength(serviceIds.length);
    for (const { service, evidence } of ireland) {
      const answer = evidence!.questions!.find(({ question }) => question.includes('currency'))!;
      expect(answer.answer.includes('shown in pounds')).toBe(pricedServices.includes(service));
    }
  });

  it('describes places outside the UK without UK-only wording, and leaves UK pages as they were', () => {
    for (const [name, areaType, country] of [
      ['Texas', 'AdministrativeArea', 'United States'],
      ['Sydney', 'City', 'Australia'],
    ] as const) {
      const location = createLocation({ name, areaType, country });
      expect(location.serviceArea).toContain('worldwide');
      for (const text of [
        location.description,
        location.availability,
        ...location.faqs.flat(),
        ...serviceIds.flatMap((service) => {
          const page = createServiceLocationPage(service, location);
          expect(page.description).toContain('works remotely with clients worldwide');
          return [page.heading, page.searchTitle, page.intro, page.description];
        }),
      ]) {
        expect(text).not.toMatch(/\bUK\b|United Kingdom/);
        // Dundee always comes with Scotland for readers who may not know it.
        expect(text).not.toMatch(/Dundee(?!, Scotland)/);
      }
    }
    for (const page of serviceLocationPages) {
      if (page.location.country !== homeCountry || page.evidence) continue;
      expect(page.location.serviceArea).toBeUndefined();
      expect(page.description).toContain('delivers projects remotely across the UK');
    }
  });

  it('consolidates aliases into the canonical variant for the same service', () => {
    expect(serviceLocationAliases).toHaveLength(locationAliases.length * serviceIds.length);
    for (const { path, destination, service, location } of serviceLocationAliases) {
      expect(serviceLocationFromPath(path)).toBeUndefined();
      expect(serviceLocationFromPath(destination)).toMatchObject({ service, location });
      expect(seoPages[path]).toMatchObject({ canonical: destination, noindex: true });
      expect(indexablePaths).not.toContain(path);
    }
  });

  it('identifies the service and its area without creating a second organisation', () => {
    for (const { path, service, location, heading, description } of serviceLocationPages) {
      const graph = structuredData(path, heading, description)['@graph'];
      const provider = graph.filter((entry) => entry['@type'] === 'Organization');
      expect(provider).toHaveLength(1);
      expect(provider[0].address?.addressLocality).toBe('Dundee');
      expect(graph.filter((entry) => entry['@type'] === 'Service')).toEqual([
        expect.objectContaining({
          '@id': company.url + path + '#service',
          name: servicePages[service].name,
          areaServed: { '@type': location.areaType, name: location.name },
          provider: { '@id': provider[0]['@id'] },
        }),
      ]);
    }
  });
});
