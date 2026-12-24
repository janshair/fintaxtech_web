import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/templates/website/3d/electrical-24/';
const pick = (page: Page, name: string, value: string) =>
  page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
const next = (page: Page) => page.locator('[data-next]').click();
async function fault(page: Page) {
  await pick(page, 'job', 'fault');
  await next(page);
  await pick(page, 'property', 'house');
  await pick(page, 'landlord', 'yes');
  await pick(page, 'age', 'old');
  await next(page);
  await pick(page, 'circuit', 'kitchen');
  await pick(page, 'symptom', 'hot');
  await expect(page.locator('[data-hot]')).toContainText(
    'keep clear and call us now. If there’s a fire, call 999.',
  );
  await pick(page, 'symptom', 'sometimes');
  await expect(page.locator('[data-hot]')).toBeHidden();
  await next(page);
  await visit(page);
}
async function visit(page: Page) {
  await pick(page, 'day', 'Tuesday');
  await pick(page, 'time', 'Morning');
  await page.locator('#postcode').fill('ls11aa');
  await page.locator('[data-finish]').click();
}

// The pictures and the live board share one set of controls, so the whole flow
// is checked without waiting for WebGL.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('books a sample visit, then another at the same address after a reload', async ({ page }) => {
  await page.goto(route + '?name=Test%20Electrical&area=Leeds');
  await expect(page).toHaveTitle(/^Test Electrical/);
  await expect(page.locator('[data-welcome]')).toBeHidden();
  await fault(page);
  const chart = page.locator('[data-chart]');
  await expect(chart).toBeFocused();
  for (const text of [
    'Test Electrical',
    'TE-',
    'Fault finding',
    'House, before 1970, let out',
    'Kitchen circuit trips now and then',
    'Tuesday morning',
    'Leeds, LS1 1AA',
    'Demo: nothing is booked.',
  ])
    await expect(chart).toContainText(text);
  await expect(page.locator('body')).not.toContainText(/Upstairs Lights|Harrogate/);
  await expect(page.locator('[data-next-card]')).toContainText('Need something else at LS1 1AA?');
  await expect(page.locator('[data-another]')).toBeVisible();

  // Any Book button now starts the next one, with the address kept.
  await page.locator('.bar [data-book]').click();
  await expect(page.locator('[data-step="1"]')).toBeVisible();
  await expect(page.locator('input[name="job"]:checked')).toHaveCount(0);
  await expect(page.locator('#postcode')).toHaveValue('LS1 1AA');

  await page.reload();
  const welcome = page.locator('[data-welcome]');
  await expect(welcome).toContainText('Welcome back. Book another job at LS1 1AA?');
  await welcome.locator('[data-again]').click();
  await expect(page.locator('[data-step="1"]')).toBeVisible();
  await pick(page, 'job', 'ev');
  await next(page);
  await expect(page.locator('input[name="property"]:checked')).toHaveValue('house');
  await expect(page.locator('input[name="age"]:checked')).toHaveValue('old');
  await next(page);
  await pick(page, 'parking', 'street');
  await expect(page.locator('[data-street]')).toContainText('We’ll talk you through the options.');
  await next(page);
  await expect(page.locator('#postcode')).toHaveValue('LS1 1AA');
  await pick(page, 'day', 'Friday');
  await pick(page, 'time', 'Afternoon');
  await page.locator('[data-finish]').click();
  await expect(chart).toContainText('Friday afternoon');
  // Forgetting clears it for good.
  await page.reload();
  await welcome.locator('[data-forget]').click();
  await page.reload();
  await expect(welcome).toBeHidden();
});

test('still books when the browser blocks storage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await page.goto(route);
  await fault(page);
  await expect(page.locator('[data-chart]')).toContainText('Kitchen circuit');
  await page.reload();
  await expect(page.locator('[data-welcome]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('every switch works its part of the drawn home, from the keyboard too', async ({ page }) => {
  await page.goto(route);
  // Let the demonstration trip happen first.
  await expect(page.locator('[data-hint]')).toBeVisible();
  const kitchen = page.locator('[data-switch="kitchen"]');
  await expect(kitchen).toHaveAttribute('aria-checked', 'false');
  // A tripped breaker is explained, never reset.
  await kitchen.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-trip-card]')).toContainText('Breakers trip for a reason.');
  await expect(kitchen).toHaveAttribute('aria-checked', 'false');
  for (const id of [
    'lights-up',
    'lights-down',
    'sockets-up',
    'sockets-down',
    'cooker',
    'shower',
    'outside',
  ]) {
    const button = page.locator(`[data-switch="${id}"]`);
    const parts = page.locator(`[data-home="hero"] [data-circuit="${id}"]`);
    expect(await parts.count()).toBeGreaterThan(0);
    await button.focus();
    await page.keyboard.press('Space');
    await expect(button).toHaveAttribute('aria-checked', 'false');
    await expect(button).toContainText('Off');
    await expect(parts.first()).toHaveAttribute('data-off', '');
    await page.keyboard.press('Space');
    await expect(button).toHaveAttribute('aria-checked', 'true');
    await expect(parts.first()).not.toHaveAttribute('data-off');
  }
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

for (const width of [390, 1280])
  test(`has no accessibility violations or sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(route);
    await fault(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
