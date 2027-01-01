import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/templates/website/3d/optical-27/';
const key = 'optical-27-last';
const pick = (page: Page, name: string, value: string) =>
  page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
const next = (page: Page) => page.locator('[data-next]').click();
const tag = (page: Page) => page.locator('[data-tag]');
const step = (page: Page, n: number) => page.locator(`[data-step="${n}"]`);
const wearing = (page: Page) => page.locator('.frames .still img');

async function time(page: Page, when = 'morning') {
  await pick(page, 'time', when);
  await page.locator('[data-days] label').first().click();
  await page.locator('[data-slots] label').first().click();
}
async function book(page: Page, type: string, when = 'morning') {
  await pick(page, 'type', type);
  await next(page);
  await pick(page, 'been', 'new');
  await pick(page, 'whom', 'me');
  await next(page);
  await time(page, when);
  await next(page);
  await page.locator('#first').fill('Asha');
  await page.locator('#mobile').fill('07000 000000');
  await page.locator('#email').fill('asha@example.com');
  await page.locator('[data-finish]').click();
}

// The stills and the live glasses share one set of controls, so the whole flow
// is checked without waiting for WebGL.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('saves picks, books a demo visit, then the next one after a reload', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
  await page.goto(route + '?name=Test%20Optical&area=Leeds');
  await expect(page).toHaveTitle(/^Test Optical/);
  await expect(page.locator('[data-welcome]')).toBeHidden();
  await expect(page.locator('.hero')).toContainText('We’re independent opticians in Leeds');
  // The name is in the letters behind the glasses too, soft and sharp.
  for (const text of await page.locator('.hero .still.open [data-named]').allTextContents())
    expect(text.replace(/\s+/g, ' ').trim()).toBe('Test Optical');

  await page.locator('[data-save]').click();
  await pick(page, 'shape', 'pilot');
  await pick(page, 'material', 'metal');
  await pick(page, 'finish-metal', 'rose');
  await pick(page, 'lens', 'reactive');
  await expect(wearing(page)).toHaveAttribute('src', /frames\/pilot-rose\.webp/);
  await page.locator('[data-sun]').click();
  await expect(wearing(page)).toHaveAttribute('alt', /gone dark in the sun/);
  await page.locator('[data-save]').click();
  await expect(page.locator('[data-wear]')).toHaveCount(2);

  await book(page, 'styling');
  for (const text of ['Asha', 'Frame styling', 'Test Optical', 'Leeds', 'Demo: nothing is booked.'])
    await expect(tag(page)).toContainText(text);
  await expect(page.locator('[data-t-picks] svg')).toHaveCount(2);
  await expect(tag(page)).toBeFocused();
  await expect(page.locator('body')).not.toContainText(/Small Print|Ludlow/);
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)).toEqual({
    name: 'Asha',
    type: 'styling',
    time: 'morning',
    picks: [
      ['round', 'tortoise', 'clear'],
      ['pilot', 'rose', 'reactive'],
    ],
  });
  expect(
    await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })),
  ).not.toMatch(/07000|example\.com/);
  expect(sent).toEqual([]);

  // Both "Next time" buttons go straight to the Time step.
  for (const [type, name] of [
    ['adjust', 'Adjustment or repair'],
    ['exam', 'Eye examination'],
  ]) {
    await page.locator(`.next [data-again="${type}"]`).click();
    await expect(step(page, 3)).toBeVisible();
    await expect(page.locator('input[name="time"][value="morning"]')).toBeChecked();
    await expect(page.locator('[data-who]')).toHaveText(`${name} for Asha.`);
    await page.locator('[data-days] label').first().click();
    await page.locator('[data-slots] label').first().click();
    await next(page);
    await expect(page.locator('#first')).toHaveValue('Asha');
    await page.locator('[data-finish]').click();
    await expect(tag(page)).toContainText(name);
  }

  await page.reload();
  const welcome = page.locator('[data-welcome]');
  await expect(welcome).toContainText('Welcome back, Asha. Your frame picks are saved.');
  await welcome.locator('[data-see-picks]').click();
  await expect(page.locator('#frames-title')).toBeFocused();
  await expect(page.locator('[data-wear]')).toHaveCount(2);
  await page.locator('[data-wear]').nth(1).click();
  await expect(wearing(page)).toHaveAttribute('src', /frames\/pilot-rose\.webp/);
  await page.locator('[data-remove]').first().click();
  await expect(page.locator('[data-wear]')).toHaveCount(1);
  await welcome.locator('[data-again]').click();
  await expect(step(page, 3)).toBeVisible();

  // Forgetting clears it for good.
  await page.reload();
  await welcome.locator('[data-forget]').click();
  await page.reload();
  await expect(welcome).toBeHidden();
  await expect(page.locator('[data-wear]')).toHaveCount(0);
});

test('still saves picks and books when the browser blocks storage', async ({ page }) => {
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
  await page.locator('[data-save]').click();
  await book(page, 'exam');
  await expect(tag(page)).toContainText('Eye examination');
  await expect(page.locator('[data-t-picks] svg')).toHaveCount(1);
  await page.locator('.next [data-again="adjust"]').click();
  await expect(step(page, 3)).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-welcome]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('takes every appointment through to its tag', async ({ page }) => {
  await page.goto(route);
  const whens = ['morning', 'afternoon', 'saturday'];
  for (const [i, [type, name]] of [
    ['exam', 'Eye examination'],
    ['contacts', 'Contact lens appointment'],
    ['styling', 'Frame styling'],
    ['adjust', 'Adjustment or repair'],
    ['collect', 'Collection'],
  ].entries()) {
    await page.locator('.bar .button').click();
    await page.locator('[data-restart]').click();
    await book(page, type, whens[i % 3]);
    await expect(tag(page)).toContainText(name);
  }
});

test('opens the same flow from every book button, with its subject picked', async ({ page }) => {
  await page.goto(route);
  const checked = (type: string) =>
    expect(page.locator(`input[name="type"][value="${type}"]`)).toBeChecked();
  await page.locator('.hero [data-book]').click();
  await expect(step(page, 1)).toBeVisible();
  await checked('exam');
  await expect(step(page, 1)).toContainText('Call NHS 111 or go to A&E.');
  for (const [service, type] of [
    ['contacts', 'contacts'],
    ['styling', 'styling'],
    ['sun', 'styling'],
    ['adjust', 'adjust'],
    ['collect', 'collect'],
    ['exam', 'exam'],
  ]) {
    await page.locator(`[data-service="${service}"]`).click();
    await expect(page.locator('.care .still img')).toHaveAttribute(
      'src',
      new RegExp(`care-${service}\\.webp`),
    );
    await page.locator(`#care-${service} [data-book]`).click();
    await checked(type);
  }
  await next(page);
  await pick(page, 'been', 'before');
  await pick(page, 'whom', 'child');
  await next(page);
  await expect(step(page, 2).locator('.step-error')).toContainText('first name');
  await page.locator('#person').fill('Sam');
  await next(page);
  await expect(page.locator('[data-who]')).toHaveText('Eye examination for Sam.');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('works from the keyboard alone, and says what is missing', async ({ page }) => {
  await page.goto(route);
  const press = (k: string) => page.keyboard.press(k);
  // Eye care is one stop, with arrow keys between the choices.
  await page.locator('#tab-exam').focus();
  await press('ArrowRight');
  await expect(page.locator('#tab-contacts')).toBeFocused();
  await expect(page.locator('#care-contacts')).toBeVisible();
  await expect(page.locator('#care-exam')).toBeHidden();
  // Frames.
  await page.locator('input[name="shape"][value="round"]').focus();
  await press('ArrowRight');
  await expect(wearing(page)).toHaveAttribute('src', /frames\/oval-tortoise\.webp/);
  await expect(page.locator('[data-frames-status]')).toHaveText(
    'Oval, classic tortoiseshell, clear lenses.',
  );
  await page.locator('[data-save]').focus();
  await press('Enter');
  await expect(page.locator('[data-wear]')).toHaveCount(1);
  // Booking.
  await page.locator('[data-next]').focus();
  await press('Enter');
  await expect(step(page, 1).locator('.step-error')).toContainText('Pick an appointment');
  await page.locator('input[name="type"][value="exam"]').focus();
  await press('Space');
  await press('ArrowDown');
  await expect(page.locator('input[name="type"][value="contacts"]')).toBeChecked();
  await page.locator('[data-next]').focus();
  await press('Enter');
  await page.locator('input[name="been"][value="new"]').focus();
  await press('Space');
  await page.locator('input[name="whom"][value="me"]').focus();
  await press('Space');
  await page.locator('[data-next]').focus();
  await press('Enter');
  await page.locator('input[name="time"]').first().focus();
  await press('Space');
  await page.locator('[data-days] input').first().focus();
  await press('Space');
  await page.locator('[data-slots] input').first().focus();
  await press('Space');
  await page.locator('[data-next]').focus();
  await press('Enter');
  await page.locator('#first').fill('Asha');
  await press('Enter');
  await expect(tag(page)).toContainText('Contact lens appointment');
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
    for (const shape of ['round', 'pilot', 'square']) {
      await pick(page, 'shape', shape);
      await page.locator('[data-save]').click();
    }
    await pick(page, 'lens', 'reactive');
    await pick(page, 'type', 'styling');
    await check();
    await next(page);
    await pick(page, 'been', 'new');
    await pick(page, 'whom', 'me');
    await next(page);
    await time(page);
    await check();
    await next(page);
    await page.locator('#first').fill('Asha');
    await check();
    await page.locator('[data-finish]').click();
    await check();
    await page.reload();
    await expect(page.locator('[data-welcome]')).toBeVisible();
    await check();
  });

test('keeps the glasses in view while the phone controls scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  for (const [stage, control] of [
    ['.frames-stage', '[data-save]'],
    ['.book-panel', '[data-next]'],
  ]) {
    await page
      .locator(control)
      .evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - innerHeight * 0.6));
    await expect(page.locator(control)).toBeInViewport();
    await expect(page.locator(stage)).toBeInViewport({ ratio: 1 });
  }
});

test('keeps working as a flat page when WebGL is missing', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(route);
  await page.mouse.move(40, 40);
  await page.mouse.wheel(0, 200);
  await expect(page.locator('html')).toHaveAttribute('data-three', 'fallback');
  await expect(page.locator('html')).not.toHaveAttribute('data-scenes', 'pinned');
  await expect(page.locator('.pair-still')).toBeVisible();
  await pick(page, 'shape', 'square');
  await expect(wearing(page)).toHaveAttribute('src', /frames\/square-tortoise\.webp/);
  expect(errors).toEqual([]);
});
