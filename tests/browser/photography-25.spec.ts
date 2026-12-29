import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/templates/website/3d/photography-25/';
const pick = (page: Page, name: string, value: string) =>
  page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
const next = (page: Page) => page.locator('[data-next]').click();
const sheet = (page: Page) => page.locator('[data-sheet]');

// Picks the first answer to every question, whichever shoot it is.
async function details(page: Page) {
  for (const question of await page.locator('[data-for]:visible fieldset').all())
    await question.locator('label:has(input)').first().click();
}
async function book(page: Page, shoot: string, look = 'moody') {
  await pick(page, 'shoot', shoot);
  await next(page);
  await pick(page, 'look', look);
  await next(page);
  await details(page);
  await next(page);
  await page.locator('label:has(input[name="flexible"])').click();
  await pick(page, 'time', 'morning');
  await page.locator('#place').fill('LS1');
  await page.locator('#client').fill('Asha');
  await page.locator('[data-finish]').click();
}

// The stills and the live camera share one set of controls, so the whole flow
// is checked without waiting for WebGL.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('books a sample shoot, then the same again after a reload', async ({ page }) => {
  await page.goto(route + '?name=Test%20Photography&area=Leeds');
  await expect(page).toHaveTitle(/^Test Photography/);
  await expect(page.locator('[data-welcome]')).toBeHidden();
  await book(page, 'wedding');
  await expect(sheet(page)).toBeFocused();
  for (const text of [
    'Test Photography',
    'TP-',
    'Weddings',
    'Moody',
    'LS1',
    'Flexible, morning',
    'Asha',
    'Demo: nothing is booked.',
  ])
    await expect(sheet(page)).toContainText(text);
  await expect(page.locator('body')).not.toContainText(/Shoot by Inse|Stirling/);

  await page.reload();
  const welcome = page.locator('[data-welcome]');
  await expect(welcome).toContainText('Welcome back. Same again, Asha?');
  await welcome.locator('[data-again]').click();
  await expect(page.locator('[data-step="4"]')).toBeVisible();
  await expect(page.locator('#place')).toHaveValue('LS1');
  await expect(page.locator('#client')).toHaveValue('Asha');
  await page.locator('label:has(input[name="flexible"])').click();
  await page.locator('[data-finish]').click();
  await expect(sheet(page)).toContainText('Weddings');

  // Something different starts from the first step; forgetting clears it for good.
  await page.reload();
  await welcome.locator('[data-different]').click();
  await expect(page.locator('[data-step="1"]')).toBeVisible();
  await expect(page.locator('input[name="shoot"]:checked')).toHaveCount(0);
  await page.reload();
  await welcome.locator('[data-forget]').click();
  await page.reload();
  await expect(welcome).toBeHidden();
});

test('still books when the browser blocks storage', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    for (const store of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, store, {
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      });
  });
  await page.goto(route);
  await book(page, 'food');
  await expect(sheet(page)).toContainText('Food');
  await page.reload();
  await expect(page.locator('[data-welcome]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('takes every kind of shoot through to its contact sheet', async ({ page }) => {
  await page.goto(route);
  for (const [shoot, name] of [
    ['portraits', 'Portraits'],
    ['family', 'Families'],
    ['headshots', 'Headshots'],
    ['wedding', 'Weddings'],
    ['event', 'Events'],
    ['product', 'Products'],
    ['food', 'Food'],
    ['property', 'Property'],
  ]) {
    await page.locator('.bar .button').click();
    if (await page.locator('[data-restart]').isVisible())
      await page.locator('[data-restart]').click();
    await book(page, shoot, 'film');
    await expect(sheet(page)).toContainText(name);
    await expect(sheet(page).locator('img')).toHaveCount(4);
  }
});

test('works from the keyboard alone, and says what is missing', async ({ page }) => {
  await page.goto(route);
  const press = (key: string) => page.keyboard.press(key);
  await page.locator('[data-next]').focus();
  await press('Enter');
  await expect(page.locator('[data-step="1"] .step-error')).toContainText('Pick a kind of shoot first.');
  await page.locator('input[name="shoot"][value="portraits"]').focus();
  await press('Space');
  await press('ArrowDown');
  await expect(page.locator('input[name="shoot"][value="family"]')).toBeChecked();
  await page.locator('[data-next]').focus();
  await press('Enter');
  await expect(page.locator('[data-step="2"]')).toBeVisible();
  await page.locator('input[name="look"]').first().focus();
  await press('Space');
  await expect(page.locator('input[name="look"]').first()).toBeChecked();
  await page.locator('[data-back]').focus();
  await press('Enter');
  await expect(page.locator('input[name="shoot"][value="family"]')).toBeChecked();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

for (const width of [390, 1280])
  test(`has no accessibility violations or sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(route);
    const check = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual(
        [],
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    };
    await check();
    await book(page, 'wedding');
    await check();
  });
