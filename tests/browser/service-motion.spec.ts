import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { priceLabel, pricingGroups, startingLabel } from '../../src/content/pricing';
import { brandingService, services } from '../../src/content/services';
import { booking, company, home } from '../../src/content/site';
import { serviceMotion } from '../../src/content/service-motion';
import { featuredWork as work } from '../../src/content/work';

const brandAnchor = work.route + '#ask-appliance-brand';
const diagramServices = services.filter(
  ({ id }) => id !== 'ai-automation' && id !== 'seo',
);
const assetNames = ['primary logo', 'brand guide cover', 'colour palette', 'typography'];

test('branding copy, project evidence and metadata are in the initial HTML', async ({
  request,
}) => {
  const response = await request.get(brandingService.route);
  expect(response.ok()).toBe(true);
  const document = parse(await response.text());
  function* elements(
    node: DefaultTreeAdapterMap['node'],
  ): Generator<DefaultTreeAdapterMap['element']> {
    if ('tagName' in node) yield node;
    if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
  }
  const attr = (node: DefaultTreeAdapterMap['element'], name: string) =>
    node.attrs.find((attribute) => attribute.name === name)?.value;
  function text(node: DefaultTreeAdapterMap['node']): string {
    if ('value' in node) return node.value;
    return 'childNodes' in node ? node.childNodes.map(text).join('') : '';
  }
  const all = [...elements(document)];
  const main = [...elements(all.find(({ tagName }) => tagName === 'main')!)];
  const mainText = text(main[0]).replace(/\s+/g, ' ');
  expect(main.filter(({ tagName }) => tagName === 'h1').map(text)).toEqual([
    'Branding Agency for UK Businesses',
  ]);
  for (const phrase of [
    brandingService.intro,
    'Selected Branding Work',
    work.name,
    'provides design services only',
    'Logo design and visual identity',
    'Brand colours and typography',
    'Brand guidelines',
    'Business card and stationery design',
    'Social media graphics',
    'Digital marketing assets',
    'Brand refreshes and redesigns',
  ]) {
    expect(mainText).toContain(phrase);
  }
  expect(mainText).not.toMatch(/\b(?:pricing|payments?|deposits?|budgets?)\b/i);
  // Prices come from the packages page's catalogue, so the two pages cannot disagree.
  const group = pricingGroups.find(({ id }) => id === 'branding')!;
  expect(mainText).toContain(startingLabel(group));
  for (const pkg of group.packages) {
    expect(mainText).toContain(pkg.name);
    expect(mainText).toContain(priceLabel(pkg));
  }
  expect(text(all.find(({ tagName }) => tagName === 'title')!)).toBe(brandingService.seoTitle);
  const canonical = company.url + brandingService.route;
  expect(
    attr(
      all.find((node) => attr(node, 'rel') === 'canonical')!,
      'href',
    ),
  ).toBe(canonical);
  expect(
    attr(
      all.find((node) => attr(node, 'name') === 'description')!,
      'content',
    ),
  ).toBe(brandingService.description);
  expect(all.some((node) => attr(node, 'name') === 'robots')).toBe(false);
  const graph = all
    .filter((node) => attr(node, 'type') === 'application/ld+json')
    .flatMap((node) => JSON.parse(text(node))['@graph']);
  expect(graph.filter((node) => node['@type'] === 'Service')).toEqual([
    expect.objectContaining({
      '@id': canonical + '#service',
      name: brandingService.name,
      description: brandingService.description,
    }),
  ]);
  expect(graph.some((node) => [node['@type']].flat().includes('FAQPage'))).toBe(false);

  const links = main.filter(({ tagName }) => tagName === 'a');
  expect(
    links.filter((a) => text(a).trim() === home.contactLabel).map((a) => attr(a, 'href')),
  ).toEqual([booking.route, booking.route]);
  const project = main.find((node) => attr(node, 'aria-labelledby') === 'branding-project-title')!;
  const assets = [...elements(project)].filter(({ tagName }) => tagName === 'figure');
  expect(assets).toHaveLength(4);
  expect(
    assets.map((asset) =>
      attr(
        [...elements(asset)].find(({ tagName }) => tagName === 'img')!,
        'alt',
      ),
    ),
  ).toEqual([work.brand.logoAlt, ...work.brand.guide.map(([, alt]) => alt)]);
  for (const asset of assets) {
    const original = [...elements(asset)].find(({ tagName }) => tagName === 'a')!;
    const image = await request.get(attr(original, 'href')!);
    expect(image.ok()).toBe(true);
    expect(image.headers()['content-type']).toMatch(/^image\/webp/);
  }
  expect(links.some((a) => attr(a, 'href') === brandAnchor)).toBe(true);
  const caseStudy = await request.get(work.route);
  expect(await caseStudy.text()).toContain('id="ask-appliance-brand"');
});

test('the branding hero diagram pauses off screen and finishes once', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(brandingService.route);
  const hero = page.locator('[data-service-hero]');
  await expect(hero).toHaveAccessibleName(serviceMotion.branding.heroLabel);
  await hero.scrollIntoViewIfNeeded();
  await expect(hero).toHaveAttribute('data-motion-state', 'running');
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  );
  await expect(hero).toHaveAttribute('data-motion-state', 'paused');
  const times = await hero.evaluate(async (node) => {
    const animations = node.getAnimations({ subtree: true });
    // Wait for the CSS pause before collecting elapsed times.
    await Promise.all(animations.map((animation) => animation.ready));
    return animations.map((animation) => animation.currentTime);
  });
  expect(times.length).toBeGreaterThan(0);
  await page.waitForTimeout(100);
  expect(
    await hero.evaluate((node) =>
      node.getAnimations({ subtree: true }).map((animation) => animation.currentTime),
    ),
  ).toEqual(times);
  await hero.scrollIntoViewIfNeeded();
  const initial = await hero.boundingBox();
  await expect(hero).toHaveAttribute('data-motion-state', 'finished');
  const final = await hero.boundingBox();
  expect(final?.width).toBe(initial?.width);
  expect(final?.height).toBe(initial?.height);
  expect(await hero.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`branding images, keyboard links and accessibility at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(brandingService.route);
    const hero = page.locator('[data-service-hero]');
    await expect(hero).toHaveAttribute('data-motion-state', 'finished');
    expect(await hero.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
    }

    for (const name of assetNames) {
      const link = page.getByRole('link', { name: `View ${name}` });
      await link.focus();
      await expect(link).toBeFocused();
      await expect(page.locator('figure').filter({ has: link }).locator('img')).toBeVisible();
    }
    const logo = page.getByRole('link', { name: 'View primary logo' });
    const imagePath = await logo.getAttribute('href');
    await logo.press('Enter');
    await expect(page).toHaveURL(imagePath!);
    await page.goBack();
    await page
      .getByRole('link', { name: 'Read the Ask Appliance Repairs branding case study' })
      .press('Enter');
    await expect(page).toHaveURL(brandAnchor);
    await expect(page.locator('#ask-appliance-brand')).toBeVisible();

    await page.goto(brandingService.route);
    const question = page
      .locator('summary')
      .filter({ hasText: 'Which file formats will I receive?' });
    await question.press('Enter');
    await expect(question).toBeFocused();
    await expect(question.locator('..')).toHaveAttribute('open', '');
    await page.getByRole('link', { name: 'Read our guide to logo file formats' }).press('Enter');
    await expect(page).toHaveURL('/blog/logo-file-formats-explained/');

    await page.goto(brandingService.route);
    await page.getByRole('link', { name: home.contactLabel }).first().press('Enter');
    await expect(page).toHaveURL(booking.route);
  });
}

test('all service hero diagrams remain complete without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const service of diagramServices) {
    await page.goto(`http://localhost:4323/services/${service.id}/`);
    await expect(page.locator('[data-service-hero]')).toHaveAccessibleName(
      serviceMotion[service.id].heroLabel,
    );
    await expect(page.locator('[data-service-hero] [data-motion-end]')).toHaveCSS('opacity', '1');
  }
  await context.close();
});
