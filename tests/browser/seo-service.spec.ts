import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { priceLabel, pricingGroups } from '../../src/content/pricing';
import { seoService } from '../../src/content/services';

const packages = pricingGroups.find(({ id }) => id === 'seo')!.packages;

test('SEO service publishes its search title, prices and schema in the initial HTML', async ({
  request,
}) => {
  const response = await request.get(seoService.route);
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toContain('<title>SEO Services for UK Businesses | FinTaxTech</title>');
  expect(html).toContain('href="https://fintaxtech.co.uk/services/seo/"');
  expect(html).not.toMatch(/name="robots" content="[^"]*noindex/);
  for (const pkg of packages) expect(html).toContain(priceLabel(pkg));
  const graph = JSON.parse(
    html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)![1],
  )['@graph'];
  expect(graph.find((node: any) => node['@type'] === 'Service')).toMatchObject({
    name: 'SEO, AEO & GEO',
    url: 'https://fintaxtech.co.uk/services/seo/',
  });
  expect(await (await request.get('/sitemap.xml')).text()).toContain(
    '<loc>https://fintaxtech.co.uk/services/seo/</loc>',
  );
});

for (const width of [320, 768, 1440]) {
  test(`SEO service fits ${width}px and is accessible in both themes`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(seoService.route);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(seoService.heading);
    await expect(page.locator('.price-card .price')).toHaveText(packages.map(priceLabel));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
    }
  });
}
