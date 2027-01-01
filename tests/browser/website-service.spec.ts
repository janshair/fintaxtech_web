import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { priceLabel, pricingGroups, startingLabel } from '../../src/content/pricing';
import { websiteService } from '../../src/content/services';
import { booking, company } from '../../src/content/site';
import { featuredWork } from '../../src/content/work';

function* elements(
  node: DefaultTreeAdapterMap['node'],
): Generator<DefaultTreeAdapterMap['element']> {
  if ('tagName' in node) yield node;
  if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
}

function text(node: DefaultTreeAdapterMap['node']): string {
  if ('value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(text).join('') : '';
}

const attr = (node: DefaultTreeAdapterMap['element'], name: string) =>
  node.attrs.find((attribute) => attribute.name === name)?.value;

test('website service evidence, discoverability and SEO are in the initial HTML', async ({
  request,
}) => {
  const response = await request.get(websiteService.route, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const document = [...elements(parse(await response.text()))];
  const find = (tag: string) => document.find((node) => node.tagName === tag)!;
  const description = document.find((node) => attr(node, 'name') === 'description')!;
  const canonical = document.find((node) => attr(node, 'rel') === 'canonical')!;
  const url = company.url + websiteService.route;
  expect(text(find('title'))).toBe('Web Design Agency for UK Businesses | FinTaxTech');
  expect(attr(description, 'content')).toBe(websiteService.description);
  expect(attr(canonical, 'href')).toBe(url);
  expect(document.some((node) => attr(node, 'name') === 'robots')).toBe(false);

  const main = find('main');
  const content = [...elements(main)];
  expect(content.filter((node) => node.tagName === 'h1').map(text)).toEqual([
    'Web Design Agency for UK Businesses',
  ]);
  const body = text(main).replace(/\s+/g, ' ');
  expect(body).toContain('Based in Dundee, Scotland');
  for (const phrase of [
    'Search engine optimisation',
    'Answer engine optimisation',
    'Generative engine optimisation',
    'What the client reported',
    'One desktop lab test',
  ])
    expect(body).toContain(phrase);
  expect(body).not.toMatch(
    /\b(?:pricing|deposits?|budgets?|payment schedules?|full payment|detailed brief)\b/i,
  );
  // Prices come from the packages page's catalogue, so the two pages cannot disagree.
  const group = pricingGroups.find(({ id }) => id === 'websites')!;
  expect(body).toContain(startingLabel(group));
  for (const pkg of group.packages) {
    expect(body).toContain(pkg.name);
    expect(body).toContain(priceLabel(pkg));
  }

  const links = content.filter((node) => node.tagName === 'a');
  // The top of the page, the quote form and the closing section each offer a booking.
  expect(
    links.filter((node) => text(node).trim() === booking.label).map((node) => attr(node, 'href')),
  ).toEqual([booking.route, booking.route, booking.route]);
  expect(links.map((node) => attr(node, 'href'))).toEqual(
    expect.arrayContaining(['/contact/', featuredWork.route, featuredWork.caseStudy.audit.url]),
  );
  expect((await request.get(featuredWork.route)).ok()).toBe(true);
  expect((await request.get(booking.route)).ok()).toBe(true);

  const project = content.find((node) => node.tagName === 'article')!;
  const evidence = [...elements(project)];
  const screenshots = evidence.filter((node) => node.tagName === 'img');
  expect(screenshots.map((node) => attr(node, 'alt'))).toEqual([
    'Ask Appliance Repairs blog index with appliance advice and links to repair guides.',
    featuredWork.automation.outputAlt,
  ]);
  for (const image of screenshots) {
    expect((await request.get(attr(image, 'src')!)).ok()).toBe(true);
    expect(Number(attr(image, 'width'))).toBeGreaterThan(0);
    expect(Number(attr(image, 'height'))).toBeGreaterThan(0);
  }
  expect(
    attr(
      evidence.find((node) => node.tagName === 'time')!,
      'datetime',
    ),
  ).toBe(featuredWork.caseStudy.audit.date);
  expect(evidence.filter((node) => node.tagName === 'dt').map(text)).toEqual([
    'Performance',
    'Accessibility',
    'Best Practices',
    'SEO',
  ]);
  expect(evidence.filter((node) => node.tagName === 'dd').map(text)).toEqual([
    '100',
    '97',
    '100',
    '100',
  ]);

  const schema = document.find((node) => attr(node, 'type') === 'application/ld+json')!;
  const graph: { '@type': string | string[]; '@id': string }[] = JSON.parse(text(schema))['@graph'];
  expect(graph.some((node) => [node['@type']].flat().includes('FAQPage'))).toBe(false);
  expect(graph.find((node) => node['@type'] === 'Service')).toMatchObject({
    '@id': url + '#service',
    name: websiteService.name,
    url,
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Scotland' },
      { '@type': 'Country', name: 'United Kingdom' },
    ],
  });
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`website service layout and keyboard interaction at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(websiteService.route);
    const project = page.getByRole('article', { name: featuredWork.name });
    const images = project.getByRole('img');
    await expect(images).toHaveCount(2);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
        .toBeGreaterThan(0);
    }
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    const faq = page
      .locator('summary')
      .filter({ hasText: 'How do you handle accessibility and support?' });
    await faq.press('Enter');
    await expect(faq).toBeFocused();
    await expect(faq.locator('..')).toHaveAttribute('open', '');
    const cta = page.getByRole('link', { name: booking.label }).first();
    await cta.press('Enter');
    await expect(page).toHaveURL(booking.route);
  });
}
