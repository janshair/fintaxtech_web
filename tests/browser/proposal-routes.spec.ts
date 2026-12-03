import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { estimateKinds, estimateCurrencyPaths } from '../../src/content/estimate-currency';
import { brandingEstimateCopy } from '../../src/content/branding-estimate';
import { mobileEstimateCopy } from '../../src/content/mobile-estimate';
import { websiteEstimateCopy } from '../../src/content/website-estimate';
import { aiEstimateCopy } from '../../src/content/ai-automation-estimate';
const copies = {
  branding: brandingEstimateCopy,
  mobile: mobileEstimateCopy,
  website: websiteEstimateCopy,
  'ai-automation': aiEstimateCopy,
};
for (const kind of estimateKinds)
  test(`${kind} estimate entry opens its calculator without enquiry navigation`, async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    for (const suffix of ['', ...estimateCurrencyPaths.map((c) => `${c}/`)]) {
      const route = `/estimate/${kind}/${suffix}`;
      expect((await page.goto(route))?.status()).toBe(200);
      expect(new URL(page.url()).pathname).toBe(route);
      await expect(page.locator('h1')).toHaveText(copies[kind].title);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
        'href',
        'https://fintaxtech.co.uk' + route,
      );
      await expect(page.locator('meta[name=robots]')).toHaveAttribute(
        'content',
        'noindex,nofollow',
      );
      await expect(page.getByRole('link', { name: 'Start your enquiry', exact: true })).toHaveCount(
        0,
      );
      await page.getByRole('button', { name: copies[kind].begin, exact: true }).click();
      await expect(page.locator('[data-estimate-form]')).toBeVisible();
    }
  });
test('calculator entry works at mobile width in both themes', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto('/estimate/website/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await page.locator('[data-estimate-begin]').click();
    expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
  }
  expect((await request.get('/estimate/mobile/catalogue.json')).status()).toBe(200);
  expect((await request.get('/estimate/mobile/eur/')).status()).toBe(404);
});
