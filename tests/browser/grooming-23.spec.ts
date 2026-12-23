import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/templates/website/3d/grooming-23/';
const pick = (page: Page, name: string, value: string) =>
  page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
const next = (page: Page) => page.locator('[data-next]').click();
async function book(page: Page) {
  await page.locator('#dog-name').fill('Biscuit');
  await pick(page, 'size', 'large');
  await pick(page, 'visit', 'new');
  await next(page);
  await pick(page, 'coat', 'curly');
  await pick(page, 'colour', 'ginger');
  await pick(page, 'condition', 'knotted');
  await expect(page.locator('[data-knotted]')).toContainText(
    'Sometimes the kindest thing is a short clip and a fresh start. We’ll talk it through at drop-off.',
  );
  await next(page);
  await pick(page, 'groom', 'full');
  await next(page);
  await expect(page.locator('[data-nails-option]')).toBeHidden();
  await pick(page, 'ribbon', 'denim');
  await page.locator('label:has(input[name="cologne"])').click();
  await next(page);
  await pick(page, 'day', 'Tuesday');
  await pick(page, 'time', 'Morning');
  await page.locator('#postcode').fill('ls11aa');
  await page.locator('#owner').fill('Sam');
  await page.locator('[data-finish]').click();
}

// The stills and the live dog share one set of controls, so the whole flow is
// checked without waiting for WebGL.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('books a sample drop-off, then the same again after a reload', async ({ page }) => {
  await page.goto(route + '?name=Test%20Grooming&area=Leeds');
  await expect(page).toHaveTitle(/^Test Grooming/);
  await expect(page.locator('[data-welcome]')).toBeHidden();
  await next(page);
  await expect(page.locator('[data-step="1"] .step-error')).toContainText(
    'What do we call your dog?',
  );
  await book(page);
  const tag = page.locator('[data-tag]');
  await expect(tag).toBeFocused();
  for (const text of [
    'Biscuit',
    'Test Grooming',
    'TG-',
    'Full groom',
    'Bandana in denim, cologne',
    'Tuesday, morning, with Sam',
    'Leeds, LS1 1AA',
    'Demo: nothing is booked.',
  ])
    await expect(tag).toContainText(text);
  await expect(page.locator('body')).not.toContainText(/Big Shake|Skipton/);
  await expect(page.locator('[data-next-card]')).toContainText('Book Biscuit’s next groom');

  await page.reload();
  const welcome = page.locator('[data-welcome]');
  await expect(welcome).toContainText('Same again for Biscuit?');
  await expect(welcome).toContainText('Full groom, bandana in denim, cologne.');
  await welcome.locator('[data-same]').click();
  await expect(page.locator('[data-step="5"]')).toBeVisible();
  await expect(page.locator('#postcode')).toHaveValue('LS1 1AA');
  await pick(page, 'day', 'Friday');
  await pick(page, 'time', 'Afternoon');
  await page.locator('[data-finish]').click();
  await expect(tag).toContainText('Friday, afternoon, with Sam');
  // Forgetting clears it for good.
  await page.locator('[data-tag-scene] [data-restart]').click();
  await expect(page.locator('[data-step="1"]')).toBeVisible();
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
  await book(page);
  await expect(page.locator('[data-tag]')).toContainText('Biscuit');
  await page.reload();
  await expect(page.locator('[data-welcome]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('works from the keyboard, and never opens the name dialog by itself', async ({
  page,
  browserName,
}) => {
  // Safari skips everything but text fields unless Option is held.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.goto(route);
  await page.locator('#dog-name').focus();
  await page.keyboard.type('Pickle');
  await page.keyboard.press(tab);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('input[name="size"]:checked')).toHaveValue('large');
  await page.keyboard.press(tab);
  await page.keyboard.press('Space');
  await expect(page.locator('input[name="visit"]:checked')).toHaveValue('new');
  await page.keyboard.press(tab);
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-step="2"]')).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

for (const width of [390, 1280])
  test(`has no accessibility violations or sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(route);
    await book(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
