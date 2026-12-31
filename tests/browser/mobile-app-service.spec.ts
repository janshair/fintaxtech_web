import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { metoni } from '../../src/content/metoni';
import { safos } from '../../src/content/safos';
import { priceLabel, pricingGroups, startingLabel } from '../../src/content/pricing';
import { mobileAppService } from '../../src/content/services';
import { booking, company, home } from '../../src/content/site';

const products = [metoni, safos];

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

test('mobile app service content, verified destinations and SEO are in the initial HTML', async ({
  request,
}) => {
  const response = await request.get(mobileAppService.route, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const document = [...elements(parse(await response.text()))];
  const find = (tag: string) => document.find((node) => node.tagName === tag)!;
  const meta = (name: string) =>
    attr(
      document.find((node) => node.tagName === 'meta' && attr(node, 'name') === name)!,
      'content',
    );
  const canonical = document.find(
    (node) => node.tagName === 'link' && attr(node, 'rel') === 'canonical',
  )!;
  const url = company.url + mobileAppService.route;
  expect(text(find('title'))).toBe(mobileAppService.seoTitle);
  expect(meta('description')).toBe(mobileAppService.description);
  expect(attr(canonical, 'href')).toBe(url);
  expect(document.some((node) => attr(node, 'name') === 'robots')).toBe(false);

  const main = find('main');
  const content = [...elements(main)];
  expect(content.filter((node) => node.tagName === 'h1').map(text)).toEqual([
    'Mobile App Development for UK Businesses',
  ]);
  const body = text(main).replace(/\s+/g, ' ');
  expect(body).toContain('Based in Dundee, Scotland');
  expect(body).toContain('across Scotland and the UK');
  expect(body).not.toMatch(/\b(?:pricing|deposits?|budgets?|payment schedules?)\b/i);
  // Prices come from the packages page's catalogue, so the two pages cannot disagree.
  const group = pricingGroups.find(({ id }) => id === 'mobile-apps')!;
  expect(body).toContain(startingLabel(group));
  for (const pkg of group.packages) {
    expect(body).toContain(pkg.name);
    expect(body).toContain(priceLabel(pkg));
  }
  for (const heading of [
    'Native iOS',
    'Native Android',
    'Flutter',
    'Kotlin Multiplatform',
    'Backend and integrations',
    'Testing and deployment',
  ])
    expect(content.filter((node) => node.tagName === 'h3').map(text)).toContain(heading);

  const links = content.filter((node) => node.tagName === 'a');
  const consultationLinks = links.filter((node) => text(node).trim() === home.contactLabel);
  expect(consultationLinks.map((node) => attr(node, 'href'))).toEqual([
    booking.route,
    booking.route,
  ]);
  expect(links.some((node) => attr(node, 'href') === '/contact/')).toBe(true);

  const projects = content.filter((node) => node.tagName === 'article');
  expect(projects).toHaveLength(products.length);
  for (const [index, product] of products.entries()) {
    const parts = [...elements(projects[index])];
    expect(text(parts.find((node) => node.tagName === 'h3')!)).toBe(product.name);
    expect(text(projects[index])).toContain('FinTaxTech product');
    expect(parts.filter((node) => node.tagName === 'a').map((node) => attr(node, 'href'))).toEqual([
      product.route,
      product.appStoreURL,
      product.playStoreURL,
    ]);
    expect((await request.get(product.route, { maxRedirects: 0 })).status()).toBe(200);
    const screenshots = parts.filter((node) => node.tagName === 'img');
    expect(screenshots).toHaveLength(2);
    for (const image of screenshots) {
      expect(attr(image, 'alt')).toMatch(/^(Metoni Android|Safos iOS) .+/);
      expect(Number(attr(image, 'width'))).toBeGreaterThan(0);
      expect(Number(attr(image, 'height'))).toBeGreaterThan(0);
      expect((await request.get(attr(image, 'src')!)).status()).toBe(200);
    }
  }

  const schema = document.find((node) => attr(node, 'type') === 'application/ld+json')!;
  const graph: { '@type': string | string[]; '@id': string }[] = JSON.parse(text(schema))['@graph'];
  expect(graph.some((node) => [node['@type']].flat().includes('FAQPage'))).toBe(false);
  expect(graph.find((node) => node['@type'] === 'Service')).toMatchObject({
    '@id': url + '#service',
    name: mobileAppService.name,
    url,
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Scotland' },
      { '@type': 'Country', name: 'United Kingdom' },
    ],
  });
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`mobile app service layout and keyboard interaction at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(mobileAppService.route);
    await expect(page.locator('[data-service-hero]')).toHaveAttribute(
      'data-motion-state',
      'finished',
    );
    const projects = page.getByRole('region', { name: 'Our Mobile Applications' });
    for (const theme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: theme === 'dark' ? 'dark' : 'light' });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      for (const product of products) {
        const card = projects.getByRole('article', { name: product.name });
        for (const image of await card.getByRole('img').all()) {
          await image.scrollIntoViewIfNeeded();
          await expect
            .poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth))
            .toBeGreaterThan(0);
        }
      }
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(audit.violations).toEqual([]);
    }
    const faq = page.locator('summary').filter({ hasText: 'Can my app work offline?' });
    await faq.press('Enter');
    await expect(faq).toBeFocused();
    await expect(faq.locator('..')).toHaveAttribute('open', '');
    const cta = page.getByRole('link', { name: home.contactLabel }).first();
    await cta.press('Enter');
    await expect(page).toHaveURL(booking.route);
  });
}
