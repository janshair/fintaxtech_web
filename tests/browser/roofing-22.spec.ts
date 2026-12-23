import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/templates/website/3d/roofing-22/';
const pick = (page: Page, name: string, value: string) =>
  page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();

// The stills and the live roof share one set of controls, so the whole flow is
// checked without waiting for WebGL.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('mended problems stay mended until Start again', async ({ page }) => {
  await page.goto(route);
  const hero = page.locator('[data-anchor="hero"]');
  await hero.locator('[data-marker]').click();
  await expect(page.locator('[data-hero-say]')).toHaveText(
    'Slate’s back up and the drip’s stopped.',
  );
  await expect(hero.locator('[data-marker]')).toBeHidden();
  // The same slate is mended everywhere else too.
  await expect(page.locator('[data-anchor="services"] [data-marker]')).toBeHidden();
  await page.locator('.flow [data-restart]').click();
  await expect(hero.locator('[data-marker]')).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('books a sample look and chalks it on the slate', async ({ page }) => {
  await page.goto(route + '?name=Test%20Roofing&area=Leeds');
  await expect(page).toHaveTitle(/^Test Roofing/);
  await pick(page, 'job', 'chimneys');
  await page.locator('[data-next]').click();
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-step="2"] .step-error')).toContainText('Pick a roof');
  await pick(page, 'roof', 'unsure');
  await pick(page, 'property', 'terraced');
  await page.locator('[data-next]').click();
  // Pointing at the picture chooses the nearest part of the roof.
  await page.locator('[data-anchor="book"]').click({ position: { x: 200, y: 160 } });
  await expect(page.locator('input[name="area"]:checked')).toHaveCount(1);
  await expect(page.locator('[data-flat-cross]')).toBeVisible();
  await pick(page, 'area', 'chimney');
  await expect(page.locator('[data-spot-note]')).toHaveText('Marked: by the chimney.');
  await pick(page, 'noticed', 'drip');
  await pick(page, 'urgency', 'now');
  await expect(page.locator('[data-bucket]')).toContainText('Put a bucket under it');
  await page.locator('[data-next]').click();
  await pick(page, 'day', 'Tuesday');
  await pick(page, 'time', 'Morning');
  await page.locator('#postcode').fill('ls11aa');
  await page.locator('[data-finish]').click();
  const card = page.locator('[data-card]');
  await expect(card).toBeFocused();
  for (const text of [
    'Test Roofing',
    'Chimneys and flashing',
    'Not sure yet, terraced',
    'by the chimney',
    'Tuesday, morning',
    'Leeds, LS1 1AA',
    'Demo: nothing is booked.',
  ])
    await expect(card).toContainText(text);
  await expect(page.locator('body')).not.toContainText(/Tingle|Halifax/);
});

for (const width of [390, 1280])
  test(`has no accessibility violations or sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(route);
    await page.locator('#contact').scrollIntoViewIfNeeded();
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
