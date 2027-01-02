import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const route = '/templates/website/3d/physio-28/';
const key = 'physio-28-last';
const pick = (page: Page, name: string, value: string) =>
  page.locator(`label:has(input[name="${name}"][value="${value}"])`).click();
const next = (page: Page) => page.locator('[data-next]').click();
const card = (page: Page) => page.locator('[data-card]');
const step = (page: Page, n: number) => page.locator(`[data-step="${n}"]`);
const standing = (page: Page) => page.locator('.help .still img');

async function time(page: Page, when = 'evening') {
  await pick(page, 'time', when);
  await page.locator('[data-days] label').first().click();
  await page.locator('[data-slots] label').first().click();
}
async function book(page: Page, type: string, place = '', when = 'evening') {
  await pick(page, 'type', type);
  if (place) await pick(page, 'place', place);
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

// The stills and the live joints share one set of controls, so the whole flow
// is checked without waiting for WebGL.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('books a demo visit, then the next one, and remembers nothing private', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()));
  await page.goto(route + '?name=Test%20Physio&area=Leeds');
  await expect(page).toHaveTitle(/^Test Physio/);
  await expect(page.locator('[data-welcome]')).toBeHidden();
  await expect(page.locator('.hero')).toContainText('Test Physio is a small physiotherapy clinic in Leeds');
  for (const text of await page.locator('.still [data-business]').allTextContents())
    expect(text.trim()).toBe('Test Physio');

  // Looking at a shoulder is nobody's business, including the booking's.
  await page.locator('[data-topic="shoulders"]').click();
  await expect(standing(page)).toHaveAttribute('src', /shoulder-rest\.webp/);
  await book(page, 'first', 'clinic');
  for (const text of ['Asha', 'First appointment', 'At the clinic', 'Test Physio', 'Leeds', 'Demo: nothing is booked.'])
    await expect(card(page)).toContainText(text);
  await expect(card(page)).not.toContainText(/shoulder/i);
  await expect(card(page)).toBeFocused();
  await expect(page.locator('body')).not.toContainText(/Give & Take|Harbourne/);
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)).toEqual({
    name: 'Asha',
    place: 'clinic',
    time: 'evening',
  });
  expect(
    await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })),
  ).not.toMatch(/07000|example\.com|shoulder|First appointment/);
  expect(sent).toEqual([]);

  await page.locator('.next [data-again]').click();
  await expect(step(page, 3)).toBeVisible();
  await expect(page.locator('input[name="time"][value="evening"]')).toBeChecked();
  await expect(page.locator('[data-what]')).toHaveText('Follow-up, at the clinic.');
  await page.locator('[data-days] label').first().click();
  await page.locator('[data-slots] label').first().click();
  await next(page);
  await expect(page.locator('#first')).toHaveValue('Asha');
  await page.locator('[data-finish]').click();
  await expect(card(page)).toContainText('Follow-up');

  await page.reload();
  const welcome = page.locator('[data-welcome]');
  await expect(welcome).toContainText('Welcome back, Asha. Book your next session?');
  await welcome.locator('[data-again]').click();
  await expect(step(page, 3)).toBeVisible();
  await page.reload();
  await welcome.locator('[data-else]').click();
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
  await book(page, 'first', 'video', 'early');
  await expect(card(page)).toContainText('By video');
  await page.locator('.next [data-again]').click();
  await expect(step(page, 3)).toBeVisible();
  await page.reload();
  await expect(page.locator('[data-welcome]')).toBeHidden();
  expect(errors).toEqual([]);
});

test('takes every kind of visit through to its card', async ({ page }) => {
  await page.goto(route);
  for (const [type, place, when, name, where] of [
    ['first', 'video', 'day', 'First appointment', 'By video'],
    ['follow', 'clinic', 'early', 'Follow-up', 'At the clinic'],
    ['massage', '', 'evening', 'Sports massage', 'At the clinic'],
    ['call', '', 'day', 'A quick call first', 'By phone'],
  ]) {
    await page.locator('.bar .button').click();
    await expect(step(page, 1)).toContainText('Not sure? Call NHS 111.');
    await book(page, type, place, when);
    await expect(card(page)).toContainText(name);
    await expect(card(page)).toContainText(where);
  }
});

test('shows the right joint for everything we help with, bent and in layers', async ({ page }) => {
  await page.goto(route);
  for (const [topic, joint] of [
    ['shoulders', 'shoulder'],
    ['ankles', 'ankle'],
    ['backs', 'spine'],
    ['sport', 'ankle'],
    ['operation', 'knee'],
    ['desk', 'spine'],
    ['knees', 'knee'],
  ]) {
    await page.locator(`[data-topic="${topic}"]`).click();
    await expect(page.locator(`#help-${topic}`)).toBeVisible();
    await expect(standing(page)).toHaveAttribute('src', new RegExp(`${joint}-rest\\.webp`));
    await expect(page.locator(`.swap input[value="${joint}"]`)).toBeChecked();
    await page.locator('#help-bend').fill('100');
    await expect(standing(page)).toHaveAttribute('src', new RegExp(`${joint}-bent\\.webp`));
    await page.locator('[data-apart]').click();
    await expect(standing(page)).toHaveAttribute('src', new RegExp(`${joint}-apart\\.webp`));
    const part = page.locator(`[data-parts="${joint}"] button`).first();
    await part.click();
    await expect(part).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-part-words]')).toContainText((await part.textContent())!.trim());
    await page.locator('[data-apart]').click();
  }
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('works from the keyboard alone, and says what is missing', async ({ page }) => {
  await page.goto(route);
  const press = (k: string) => page.keyboard.press(k);
  const slider = page.getByRole('slider', { name: 'Bend the knee' }).first();
  await slider.focus();
  await expect(slider).toHaveAttribute('aria-valuetext', 'Straight');
  await press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Bent');
  await page.locator('[data-topic="ankles"]').focus();
  await press('Enter');
  await expect(page.locator('[data-move-status]')).toHaveText('Ankles and feet. Ankle on the stand.');
  await page.locator('[data-next]').focus();
  await press('Enter');
  await expect(step(page, 1).locator('.step-error')).toContainText('Pick a visit');
  await page.locator('input[name="type"][value="first"]').focus();
  await press('Space');
  await press('ArrowDown');
  await expect(page.locator('input[name="type"][value="follow"]')).toBeChecked();
  await page.locator('input[name="place"][value="clinic"]').focus();
  await press('Space');
  await page.locator('[data-next]').focus();
  await press('Enter');
  await page.locator('input[name="been"][value="before"]').focus();
  await press('Space');
  await page.locator('input[name="whom"][value="child"]').focus();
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
  await expect(card(page)).toContainText('Your child');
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
    await page.locator('[data-part="knee-meniscus"]').click();
    await pick(page, 'type', 'first');
    await pick(page, 'place', 'clinic');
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

test('keeps the joint in view while the phone controls scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  for (const [stage, control] of [
    ['.help-stage', '[data-topic="sport"]'],
    ['.visit-stage', '[data-moment]:nth-child(3)'],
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
  await expect(page.locator('.inside .still img')).toBeVisible();
  await page.locator('[data-topic="backs"]').click();
  await expect(standing(page)).toHaveAttribute('src', /spine-rest\.webp/);
  expect(errors).toEqual([]);
});
