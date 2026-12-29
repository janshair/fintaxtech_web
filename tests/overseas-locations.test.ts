import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createLocation, homeCountry, locations } from '../src/content/locations';
import { overseasEvidence, overseasPlaces, overseasSeeds } from '../src/content/overseas-locations';
import { seoPages } from '../src/content/seo';
import { createServiceLocationPage, servicePages } from '../src/content/service-locations';
import { callAdvice, callTimes } from '../src/lib/call-times';
import type { ServiceId } from '../src/lib/types';

const serviceIds = Object.keys(servicePages) as ServiceId[];
const places = overseasSeeds.map(createLocation);

describe('wording for places outside the UK', () => {
  it('gives every place its own address, outside the UK and clear of the UK list', () => {
    expect(new Set(places.map(({ slug }) => slug)).size).toBe(places.length);
    for (const { slug, country } of places) {
      expect(country).not.toBe(homeCountry);
      expect(
        locations.some((l) => l.country === homeCountry && l.slug === slug),
        slug,
      ).toBe(false);
    }
  });

  it('writes a title and paragraphs for every service that no other page repeats', () => {
    const copy = places.flatMap((place) =>
      serviceIds.flatMap((service) => {
        const page = createServiceLocationPage(service, place);
        const evidence = overseasEvidence(service, place.slug)!;
        expect(page.evidence).toEqual(evidence);
        expect(evidence.paragraphs.join(' ').split(' ').length, page.path).toBeGreaterThan(18);
        return [evidence.title, ...evidence.paragraphs];
      }),
    );
    copy.push(...places.map((place) => place.paragraphs[0]));
    expect(new Set(copy).size).toBe(copy.length);
  });

  it('links only to pages that exist, and quotes no figures or local presence', () => {
    for (const place of places) {
      expect(place.faqs).toHaveLength(3);
      expect(place.availability).toContain(`do not have an office in ${place.inText}`);
      for (const service of serviceIds) {
        const { title, paragraphs, links, questions } = overseasEvidence(service, place.slug)!;
        for (const { href } of links) {
          const path = href.split('#')[0];
          const article = /^\/blog\/(.+)\/$/.exec(path)?.[1];
          if (article) expect(existsSync(`src/content/blog/${article}.md`), href).toBe(true);
          else expect(seoPages, href).toHaveProperty([path]);
        }
        const text = [title, ...paragraphs, ...questions!.map((q) => q.answer)].join(' ');
        expect(text).not.toMatch(/[£$€]|our (?:local )?(?:office|team|clients?) in|guarantee/i);
        expect(text).toContain('pounds sterling');
      }
    }
  });

  it('offers dollar estimates to American readers only', () => {
    for (const { seed, dollarEstimates } of overseasPlaces)
      expect(Boolean(dollarEstimates), seed.name).toBe(seed.country === 'United States');
  });

  it('covers four times the first 15 cities, and gives shared names their own address', () => {
    expect(places.filter(({ areaType }) => areaType === 'City')).toHaveLength(60);
    const slugs = places.map(({ slug }) => slug);
    for (const slug of [
      'perth-australia',
      'hamilton-canada',
      'hamilton-new-zealand',
      'new-york',
      'new-york-state',
      'washington-dc',
      'washington-state',
      'hawkes-bay',
      'manawatu-whanganui',
    ])
      expect(slugs).toContain(slug);
    const perth = places.find(({ slug }) => slug === 'perth-australia')!;
    expect(JSON.stringify(createServiceLocationPage('seo', perth))).toContain(
      'Businesses in Perth, Australia',
    );
  });

  it('publishes the first batch only, and leaves the rest without pages', () => {
    const live = locations.filter(({ country }) => country !== homeCountry);
    expect(live).toHaveLength(21);
    const slugs = live.map(({ slug }) => slug);
    for (const slug of ['usa', 'new-york', 'australia', 'perth-australia', 'dublin'])
      expect(slugs).toContain(slug);
    expect(slugs).not.toContain('texas');
    expect(seoPages).not.toHaveProperty(['/services/seo/texas/']);
  });

  it('suggests call times from the shared part of the day', () => {
    expect(callAdvice('Europe/Dublin')).toContain('same working day');
    expect(callAdvice('America/New_York')).toContain('Your morning');
    expect(callAdvice('Pacific/Honolulu')).toContain('late in your evening');
    expect(callAdvice('Australia/Perth')).toContain('end of your working day');
    expect(callTimes([['Adelaide', 'Australia/Adelaide']])).toContain('7:30pm to 4:30am');
  });

  it('converts our office hours, by season where the difference changes', () => {
    const uk = 'We work Monday to Friday, 9am to 6pm UK time.';
    expect(callTimes([['Dublin', 'Europe/Dublin']])).toBe(uk);
    expect(
      callTimes([
        ['New York', 'America/New_York'],
        ['Chicago', 'America/Chicago'],
      ]),
    ).toBe(`${uk} In New York, that is 4am to 1pm. In Chicago, that is 3am to midday.`);
    expect(callTimes([['Sydney', 'Australia/Sydney']])).toBe(
      `${uk} In Sydney, that is 8pm to 5am in January and 6pm to 3am in July.`,
    );
  });
});
