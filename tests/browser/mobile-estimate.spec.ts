import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mobileEstimateCopy as c } from '../../src/content/mobile-estimate';

for (const [suffix, total, monthly] of [
  ['', '£17,546.00', '£149.00/month'],
  ['usd/', '23,687.10', '201.15/month'],
  ['pkr/', '2,368,710.00', '20,115.00/month'],
]) {
  test(`mobile calculator ${suffix || 'GBP'} stays on its route and produces an estimate`, async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: suffix === 'pkr/' ? 390 : 1440, height: 900 });
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    const route = `/estimate/mobile/${suffix}`;
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(route);
    await expect(page.locator('h1')).toHaveText(c.title);
    await expect(page.getByRole('link', { name: 'Start your enquiry', exact: true })).toHaveCount(
      0,
    );
    const errors: string[] = [],
      posts: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (r.method() === 'POST') posts.push(r.url());
    });
    await page.getByRole('button', { name: c.begin, exact: true }).click();
    const choose = (name: string, value: string) =>
      page.locator(`input[name="${name}"][value="${value}"]`).check();
    const next = () => page.getByRole('button', { name: c.next, exact: true }).click();
    await choose('platform', 'both');
    await choose('app_type', 'booking');
    await next();
    for (const id of [
      'booking',
      'registration',
      'social_sign_in',
      'profiles',
      'payments',
      'push',
      'camera',
    ])
      await choose('features', id);
    await next();
    await choose('design', 'standard');
    await choose('screens', '6_10');
    await next();
    await choose('admin_dashboard', 'none');
    await next();
    await choose('publishing', 'undecided');
    await choose('maintenance', 'basic');
    await next();
    await expect(page.locator('[data-estimate-form]')).not.toContainText(/[£]|17,546/);
    await page.getByLabel(c.name, { exact: true }).fill('Example Customer');
    await page.getByLabel(c.email, { exact: true }).fill('example@example.com');
    await page.getByLabel(c.consent, { exact: true }).check();
    await page.getByRole('button', { name: 'Confirm & View Estimate', exact: true }).click();
    await expect(page.locator('[data-estimate-form] h2')).toHaveText(c.resultTitle);
    await expect(page.locator('.estimate-total').first()).toContainText(total);
    await expect(page.locator('.estimate-total').last()).toContainText(monthly);
    await expect(page.getByRole('combobox')).toHaveCount(0);
    expect(
      (await new AxeBuilder({ page }).include('.mobile-estimate').analyze()).violations,
    ).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: c.download, exact: true }).click(),
    ]);
    expect(await download.failure()).toBeNull();
    expect(errors).toEqual([]);
    expect(posts).toEqual([]);
    const catalogue = await request.get('/estimate/mobile/catalogue.json');
    expect(catalogue.status()).toBe(200);
    expect((await catalogue.json()).catalogue['backend.standard'].amount_pence).toBe(299900);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex,nofollow');
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain(route);
    await page.reload();
    await expect(page.getByRole('button', { name: c.begin, exact: true })).toBeVisible();
  });
}
