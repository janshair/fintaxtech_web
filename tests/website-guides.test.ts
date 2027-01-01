import { describe, expect, it } from 'vitest';
import { motionIndustryPages } from '../src/content/motion-industries';
import { threeDIndustryPages } from '../src/content/three-d-industries';
import { structuredData } from '../src/lib/seo';
import { templatesText } from '../src/lib/llms';

const groups = [
  { pages: threeDIndustryPages, price: 'from £999 + VAT', amount: 999 },
  { pages: motionIndustryPages, price: 'from £699 + VAT', amount: 699 },
];
const all = groups.flatMap(({ pages }) => pages);

describe('3D and motion website pages for each trade', () => {
  it('gives the starting price in the search description and the cost answer', () => {
    for (const { pages, price } of groups)
      for (const { slug, description, guide } of pages) {
        expect(description, slug).toContain(price);
        expect(description.length, slug).toBeLessThanOrEqual(160);
        expect(guide.faqs[0][0], slug).toMatch(/^How much does an? .+ cost\?$/);
        expect(guide.faqs[0][1], slug).toContain(price);
      }
  });

  it('explains booking in words written for that trade', () => {
    for (const { slug, guide } of all) {
      expect(guide.booking.options, slug).toHaveLength(3);
      expect(guide.booking.tools.length, slug).toBeGreaterThan(0);
    }
    for (const text of [
      (page: (typeof all)[number]) => page.description,
      (page: (typeof all)[number]) => page.guide.booking.question,
      (page: (typeof all)[number]) => page.guide.booking.answer,
      (page: (typeof all)[number]) => page.guide.faqs[0][0],
    ])
      expect(new Set(all.map(text)).size).toBe(all.length);
  });

  it('describes the service, its starting price and its questions to search engines', () => {
    for (const { pages, amount } of groups)
      for (const { route, title, description, guide } of pages) {
        const graph = structuredData(route, title, description)['@graph'] as Record<
          string,
          unknown
        >[];
        const node = (id: string) => graph.find((item) => String(item['@id']).endsWith(id))!;
        expect(node('#service'), route).toMatchObject({
          '@type': 'Service',
          name: title,
          offers: {
            priceSpecification: {
              minPrice: amount,
              priceCurrency: 'GBP',
              valueAddedTaxIncluded: false,
            },
          },
        });
        const page = node('#webpage');
        expect(page['@type']).toEqual(['WebPage', 'FAQPage']);
        expect(page.about).toEqual({ '@id': node('#service')['@id'] });
        expect((page.mainEntity as { name: string }[]).map(({ name }) => name)).toEqual(
          guide.faqs.map(([question]) => question),
        );
      }
  });

  it('lists every page for AI tools, without prices', () => {
    const text = templatesText();
    for (const { route, intro } of all)
      expect(text).toContain(`https://fintaxtech.co.uk${route}): ${intro}`);
    expect(text).not.toContain('£');
  });
});
