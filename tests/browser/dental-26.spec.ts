import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/templates/website/3d/dental-26/';
const key = 'dental-26-last';
const pick = (page: Page, name: string, value: string) =>
  page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
const next = (page: Page) => page.locator('[data-next]').click();
const card = (page: Page) => page.locator('[data-card]');
const step = (page: Page, n: number) => page.locator(`[data-step="${n}"]`);

async function time(page: Page, when = 'morning') {
  await pick(page, 'time', when);
  await page.locator('[data-days] label').first().click();
  await page.locator('[data-slots] label').first().click();
}
async function book(page: Page, type: string, when = 'morning') {
  await pick(page, 'been', 'new');
  await pick(page, 'whom', 'me');
  await next(page);
  await pick(page, 'type', type);
  await next(page);
  await time(page, when);
  await next(page);
  await page.locator('#first').fill('Asha');
  await page.locator('#mobile').fill('07000 000000');
  await page.locator('#email').fill('asha@example.com');
  await page.locator('[data-finish]').click();
}

// The stills and the live tooth share one set of controls, so the whole flow
// is checked without waiting for WebGL.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('books a demo visit, then the next one from the Time step after a reload', async ({
  page,
}) => {
  const sent: string[] = [];
  page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
  await page.goto(route + '?name=Test%20Dental&area=Leeds');
  await expect(page).toHaveTitle(/^Test Dental/);
  await expect(page.locator('[data-welcome]')).toBeHidden();
  await expect(page.locator('.hero')).toContainText(
    'Test Dental is a small private practice in Leeds',
  );
  await book(page, 'checkup');
  for (const text of ['Test Dental', 'Asha', 'Check-up', 'Leeds', 'Demo: nothing is booked.'])
    await expect(card(page)).toContainText(text);
  await expect(page.locator('section[data-done]')).toBeVisible();
  expect(
    await page.evaluate(() => document.activeElement?.closest('section[data-done]') !== null),
  ).toBe(true);
  await expect(page.locator('body')).not.toContainText(/Hushwell|Exeter/);
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)).toEqual({
    name: 'Asha',
    type: 'checkup',
    time: 'morning',
  });
  expect(
    await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })),
  ).not.toMatch(/07000|example\.com/);
  expect(sent).toEqual([]);

  // The "Next time" card takes one tap to reach the Time step.
  await page.locator('.next [data-again]').click();
  await expect(step(page, 3)).toBeVisible();
  await expect(page.locator('input[name="time"][value="morning"]')).toBeChecked();

  await page.reload();
  const welcome = page.locator('[data-welcome]');
  await expect(welcome).toContainText('Welcome back, Asha. Ready for your next check-up?');
  await welcome.locator('[data-again]').click();
  await expect(step(page, 3)).toBeVisible();
  await page.locator('[data-days] label').first().click();
  await page.locator('[data-slots] label').first().click();
  await next(page);
  await expect(page.locator('#first')).toHaveValue('Asha');
  await page.locator('[data-finish]').click();
  await expect(card(page)).toContainText('Check-up');

  // Something else starts from the first step; forgetting clears it for good.
  await page.reload();
  await welcome.locator('[data-different]').click();
  await expect(step(page, 1)).toBeVisible();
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
  await book(page, 'hygienist');
  await expect(card(page)).toContainText('Hygienist');
  await page.reload();
  await expect(page.locator('[data-welcome]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('takes every appointment through to its card', async ({ page }) => {
  await page.goto(route);
  const whens = ['morning', 'afternoon', 'evening', 'saturday'];
  for (const [i, [type, name]] of [
    ['checkup', 'Check-up'],
    ['hygienist', 'Hygienist'],
    ['emergency', 'Emergency appointment'],
    ['chat', 'Chat first, no treatment'],
    ['whitening', 'A chat about whitening'],
    ['implants', 'A chat about implants'],
    ['aligners', 'A chat about clear aligners'],
    ['crowns', 'A chat about crowns'],
  ].entries()) {
    await page.locator('.bar .button').click();
    await page.locator('[data-restart]').click();
    await book(page, type, whens[i % 4]);
    await expect(card(page)).toContainText(name);
  }
});

test('opens the right flow from every book button', async ({ page }) => {
  await page.goto(route);
  await page.locator('.hero [data-nervous]').click();
  await expect(step(page, 1)).toBeVisible();
  await expect(page.locator('input[name="nervous"]')).toBeChecked();
  await expect(page.locator('[data-calm]')).toBeVisible();
  await page.locator('[data-restart]').click();
  await page.locator('.nervous [data-book]').click();
  await expect(page.locator('input[name="type"][value="chat"]')).toBeChecked();
  await page.locator('[data-treatment="emergency"] button').click();
  await page.locator('#treatments [data-book][data-pick="emergency"]').click();
  await expect(page.locator('input[name="type"][value="emergency"]')).toBeChecked();
  await pick(page, 'been', 'before');
  await pick(page, 'whom', 'child');
  await next(page);
  await expect(step(page, 1).locator('.step-error')).toContainText('first name');
  await page.locator('#patient').fill('Sam');
  await next(page);
  await expect(step(page, 2).locator('[data-urgent]')).toContainText('call 999 or go to A&E');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('works from the keyboard alone, and says what is missing', async ({ page }) => {
  await page.goto(route);
  const press = (k: string) => page.keyboard.press(k);
  await page.locator('[data-next]').focus();
  await press('Enter');
  await expect(step(page, 1).locator('.step-error')).toContainText('been before');
  await page.locator('input[name="been"][value="new"]').focus();
  await press('Space');
  await page.locator('input[name="whom"][value="me"]').focus();
  await press('Space');
  await page.locator('[data-next]').focus();
  await press('Enter');
  await expect(step(page, 2)).toBeVisible();
  await page.locator('input[name="type"][value="checkup"]').focus();
  await press('Space');
  await press('ArrowDown');
  await expect(page.locator('input[name="type"][value="hygienist"]')).toBeChecked();
  await page.locator('[data-next]').focus();
  await press('Enter');
  await page.locator('input[name="time"]').first().focus();
  await press('Space');
  await page.locator('[data-days] input').first().focus();
  await press('Space');
  await page.locator('[data-slots] input').first().focus();
  await press('Space');
  await page.locator('[data-back]').focus();
  await press('Enter');
  await expect(page.locator('input[name="type"][value="hygienist"]')).toBeChecked();
  await page.locator('[data-next]').focus();
  await press('Enter');
  await page.locator('[data-next]').focus();
  await press('Enter');
  await page.locator('#first').fill('Asha');
  await press('Enter');
  await expect(card(page)).toContainText('Hygienist');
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
    await pick(page, 'been', 'new');
    await pick(page, 'whom', 'me');
    await next(page);
    await pick(page, 'type', 'emergency');
    await check();
    await next(page);
    await time(page);
    await check();
    await next(page);
    await page.locator('#first').fill('Asha');
    await check();
    await page.locator('[data-finish]').click();
    await check();
  });

test.describe('scrolling through the treatments', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });
  for (const [width, height] of [
    [390, 844],
    [1280, 800],
  ])
    test(`steps through all eight, both ways, at ${width}px`, async ({ page, browserName }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      // The steps don't need 3D, and a test browser without a graphics card can
      // stall for seconds starting it.
      await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
      });
      await page.setViewportSize({ width, height });
      await page.goto(route);
      const open = page.locator('.treatment button[aria-expanded="true"]');
      const tooth = page.locator('.treatments [data-still]');
      const names = [
        'Check-ups',
        'Hygienist',
        'Fillings',
        'Crowns',
        'Implants',
        'Whitening',
        'Clear aligners',
        'Emergency appointments',
      ];
      // To the middle of a treatment's own stretch of the held part.
      const scroll = (index: number) =>
        page.evaluate((i) => {
          const track = document.querySelector<HTMLElement>('.treatments-track')!;
          const list = document.querySelector<HTMLElement>('.treatments-list')!;
          const panel = document.querySelector<HTMLElement>('.treatments-panel')!;
          const intro = parseFloat(list.style.getPropertyValue('--intro'));
          const held = innerWidth <= 900 ? panel.offsetHeight - intro : 0;
          const room = track.offsetHeight - list.offsetHeight;
          const start = track.getBoundingClientRect().top + scrollY - held;
          scrollTo({ top: start + (room * (i + 0.5)) / 8, behavior: 'instant' });
        }, index);
      const pictures = new Set<string>();
      const link = page.locator('.treatment-body[data-open] .text-link');
      for (const index of [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0]) {
        await scroll(index);
        await expect(open).toHaveText(names[index]);
        await expect(link).toBeInViewport({ ratio: 1 });
        pictures.add((await tooth.getAttribute('alt'))!);
      }
      expect(pictures.size).toBe(8);
      // A tap wins, a little more scrolling doesn't take it away, and scrolling
      // on carries on from there.
      await scroll(1);
      await expect(open).toHaveText('Hygienist');
      await page.locator('[data-treatment="crowns"] button').click();
      await expect(open).toHaveText('Crowns');
      for (const top of [60, -60]) {
        await page.evaluate((y) => scrollBy({ top: y, behavior: 'instant' }), top);
        await page.waitForTimeout(100);
      }
      await expect(open).toHaveText('Crowns');
      await page.evaluate(() => scrollBy({ top: innerHeight * 0.45, behavior: 'instant' }));
      await expect(open).toHaveText('Implants');
      // The keyboard opens each one it reaches, in full view. Safari only tabs to
      // links and buttons with Option held.
      const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
      for (const name of names.slice(4)) {
        // Past the open one's link first, except from Crowns, which has closed.
        for (let i = name === 'Implants' ? 1 : 0; i < 2; i++) {
          await page.keyboard.press(tab);
          await page.waitForTimeout(100);
        }
        await expect(open).toHaveText(name);
        await expect(open).toBeFocused();
        await expect(link).toBeInViewport({ ratio: 1 });
      }
      expect(errors).toEqual([]);
    });
});
test('leaves the treatments alone under reduced motion', async ({ page }) => {
  await page.goto(route);
  const open = page.locator('.treatment button[aria-expanded="true"]');
  await page
    .locator('#treatments')
    .evaluate((s) => scrollTo(0, s.getBoundingClientRect().bottom + scrollY - 400));
  await page.waitForTimeout(200);
  await expect(open).toHaveText('Check-ups');
});
