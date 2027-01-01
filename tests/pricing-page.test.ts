import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pricedServices } from '../src/content/priced-services';
import {
  pricingCopy,
  pricingFaqs,
  pricingGroups,
  pricingSummaryText,
  priceLabel,
  startingLabel,
  startingNote,
  templatePriceLabel,
  templatePrices,
} from '../src/content/pricing';
import { answersVisual } from '../src/content/home-motion';
import { pages } from '../src/content/pages';
import { seoPages } from '../src/content/seo';
import { home, paymentStages } from '../src/content/site';
import websiteCatalogue from '../src/content/website-estimate/pricing.json';
import { motionGallery, threeDGallery } from '../src/content/templates';
import { structuredData } from '../src/lib/seo';

const group = (id: string) => pricingGroups.find((g) => g.id === id)!;
const prices = (id: string) =>
  Object.fromEntries(group(id).packages.map((pkg) => [pkg.name, pkg.price]));

describe('pricing page packages', () => {
  it('retains the internal catalogue prices for each service', () => {
    expect(prices('websites')).toEqual({
      'Placeholder Website': 399,
      'Single Landing Page': 699,
      'Business Website': 999,
      'Corporate Website': 1999,
      'E-commerce Website': 2999,
      '3D and Custom Web Application': undefined,
    });
    expect(prices('branding')).toEqual({
      'Design Set': 180,
      'Logo Design': 369,
      'Logo and Brand Style': 468,
      'Full Brand Identity': 618,
      'Brand Launch Kit': 798,
    });
    expect(prices('mobile-apps')).toEqual({
      'Starter App': 3248,
      'iOS and Android App': 4498,
      'Growth App': 6248,
    });
    expect(prices('ai-automation')).toEqual({
      'Starter Automation': 999,
      'Assistant with Knowledge Base': 1198,
      'Multi-Workflow Automation': 1698,
    });
    expect(prices('seo')).toEqual({
      'Search Visibility Audit': 349,
      'Local Visibility Setup': 699,
      'Complete Visibility Setup': 999,
      'Visibility Care': 399,
      'Visibility Growth': 699,
    });
  });

  it('gives a delivery time only where a catalogue confirms one', () => {
    const { packages } = group('websites');
    expect(
      Object.fromEntries(packages.flatMap((p) => (p.delivery ? [[p.name, p.delivery]] : []))),
    ).toEqual({
      'Business Website': '2–3 weeks',
      'Corporate Website': '4–6 weeks',
      'E-commerce Website': '4–6 weeks',
    });
    for (const { delivery, includes } of packages)
      expect(includes.some((item) => item.startsWith('Typical delivery'))).toBe(!!delivery);
    expect(group('branding').packages.flatMap(({ delivery }) => delivery ?? [])).toEqual([
      '10–15 working days',
    ]);
    expect(group('ai-automation').packages.flatMap(({ delivery }) => delivery ?? [])).toEqual([
      '5–10 working days',
    ]);
    // App schedules are only confirmed after a review, so none may be shown.
    expect(group('mobile-apps').packages.some((pkg) => pkg.delivery)).toBe(false);
  });

  it('lists every service page that shows prices, so the build check allows them', () => {
    const folder = new URL('../src/components/services/', import.meta.url);
    const shown = readdirSync(folder)
      .map((name) => readFileSync(new URL(name, folder), 'utf8'))
      .filter((source) => source.includes('../../content/pricing'))
      .map((source) => source.match(/pricingGroups\.find\(\(\{ id \}\) => id === '([^']+)'/)?.[1]);
    expect(shown.sort()).toEqual([...pricedServices].sort());
  });

  it('starts each service at its cheapest priced package', () => {
    for (const g of pricingGroups) {
      const priced = g.packages.flatMap((pkg) => (pkg.price === undefined ? [] : [pkg.price]));
      expect(g.startingPrice).toBe(Math.min(...priced));
    }
    expect(startingLabel(group('websites'))).toBe('from £399 + VAT');
    expect(priceLabel(group('websites').packages[4])).toBe('£2,999 + VAT');
    expect(priceLabel(group('websites').packages[5])).toBe('Quoted after review');
    expect(startingLabel(group('mobile-apps'))).toBe('from £3,248 + VAT');
    expect(startingLabel(group('seo'))).toBe('from £349 + VAT');
    expect(group('seo').packages.map(priceLabel)).toEqual([
      '£349 + VAT',
      '£699 + VAT',
      '£999 + VAT',
      '£399 + VAT a month',
      '£699 + VAT a month',
    ]);
  });

  it('gives the same motion and 3D starting prices everywhere', () => {
    expect(templatePrices).toEqual({ [motionGallery.route]: 699, [threeDGallery.route]: 999 });
    expect(templatePriceLabel('/templates/website/motion/')).toBe('From £699 + VAT');
    expect(templatePriceLabel('/templates/website/3d/')).toBe('From £999 + VAT');
    const source = (path: string) =>
      readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
    expect(source('components/templates/GalleryHead.astro')).toContain(
      'templatePriceLabel(gallery.route',
    );
    for (const route of Object.keys(templatePrices))
      expect(source('components/PricingPackages.astro')).toContain(
        `templatePriceLabel('${route}')`,
      );
    // Written out in these sentences, so they must be changed with the price.
    const cost = threeDGallery.questions.find(({ question }) => question.includes('cost'))!;
    expect(cost.answer).toContain('starts from £999 + VAT.');
    const article = source('content/blog/how-much-does-a-3d-website-cost.md');
    expect(article.match(/£\d+ \+ VAT/g)).toEqual(['£999 + VAT', '£999 + VAT']);
    expect(article.match(/£/g)).toHaveLength(2);
  });

  it('names what each starting price buys', () => {
    expect(pricingGroups.map(startingNote)).toEqual([
      'For the Design Set',
      'For the Placeholder Website',
      'For the Starter App',
      'For the Starter Automation',
      'For the Search Visibility Audit',
    ]);
  });

  it('says which costs the website and app prices leave out', () => {
    const notes = (id: string) => group(id).notes.join(' ');
    expect(notes('websites')).toContain('Domain registration, hosting and ongoing maintenance');
    expect(notes('websites')).toContain('You need an existing logo');
    expect(notes('mobile-apps')).toMatch(/Publishing .* priced separately/);
  });

  it('gives the same website payment stages everywhere', () => {
    const { paymentSchedule } = websiteCatalogue.commercialTerms;
    const figures = paymentSchedule.map(({ percent }) => `${percent}%`);
    expect(paymentStages.websites.match(/\d+%/g)).toEqual(figures);
    expect(answersVisual.thread[1][1].match(/\d+%/g)).toEqual(figures);
    expect(answersVisual.label).toContain(answersVisual.thread[1][1]);
    const wording = [
      JSON.stringify(home.faqs),
      JSON.stringify(pages.pricing),
      JSON.stringify(pages['service-payment-terms']),
    ];
    for (const text of wording) {
      expect(text).toContain(paymentStages.websites);
      expect(text).toContain(paymentStages.other);
    }
    expect(JSON.stringify(pages['how-it-works'])).toContain('30% is due after design approval');
  });

  it('links every service to its estimate and examples', () => {
    expect(pricingGroups.map((g) => g.id)).toEqual([
      'branding',
      'websites',
      'mobile-apps',
      'ai-automation',
      'seo',
    ]);
    expect(pricingGroups.map((g) => g.estimate.href)).toEqual([
      '/estimate/branding/',
      '/estimate/website/',
      '/estimate/mobile/',
      '/estimate/ai-automation/',
      '/enquiry/?service=seo',
    ]);
    expect(group('websites').examples).toMatchObject({
      href: '/templates/website/',
      text: 'Choose your favourite design.',
    });
  });

  it('keeps public metadata, schema and llms.txt free of prices', () => {
    const seo = seoPages['/pricing/'];
    expect(pricingCopy.title).toBe('Packages');
    expect(seo.title).toBe(pricingCopy.seoTitle);
    expect(seo.description).not.toMatch(/[£€$]\s*\d/);
    expect(seo.description.length).toBeLessThanOrEqual(200);

    const graph = structuredData('/pricing/', seo.title, seo.description)['@graph'] as Record<
      string,
      any
    >[];
    const page = graph.find((node) => [node['@type']].flat().includes('FAQPage'))!;
    expect(page.mainEntity).toHaveLength(pricingFaqs.length);
    const catalogue = graph.find((node) => node['@id']?.endsWith('#packages'))!;
    const offers = catalogue.itemListElement.flatMap((g: any) => g.itemListElement);
    expect(offers).toHaveLength(pricingGroups.flatMap((group) => group.packages).length);
    for (const offer of offers) {
      expect(offer).not.toHaveProperty('price');
      expect(offer).not.toHaveProperty('priceSpecification');
    }

    const text = pricingSummaryText();
    expect(text).toContain('Website packages');
    expect(text).toContain('Starter Automation');
    expect(text).not.toMatch(/[£€$]\s*\d/);
  });
});
