import { expect, test } from '@playwright/test';

test('the faster wordmark folds into FTT and back with stable header geometry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');

  const header = page.locator('.site-header');
  const brand = header.getByRole('link', { name: 'FinTaxTech', exact: true });
  await expect(brand.locator('.wordmark-letters')).toBeVisible();
  await expect(header.getByRole('button', { name: /brand animation/i })).toHaveCount(0);

  const frames = await header.evaluate(async (node) => {
    await document.fonts.ready;
    const wordmark = node.querySelector('.wordmark')!;
    const animations = wordmark.getAnimations({ subtree: true });
    for (const animation of animations) animation.pause();
    await Promise.all(animations.map((animation) => animation.ready));
    const frame = (position: number) => {
      for (const animation of animations) {
        animation.currentTime = Number(animation.effect?.getTiming().duration) * position;
      }
      const bounds = (selector: string) => node.querySelector(selector)!.getBoundingClientRect();
      return {
        opacity: [...node.querySelectorAll('.wordmark-lower')].map(
          (letter) => getComputedStyle(letter).opacity,
        ),
        initials: [...node.querySelectorAll('.wordmark-tail')].map(
          (tail) => tail.getBoundingClientRect().left,
        ),
        link: bounds('.brand').toJSON(),
        logo: bounds('.brand-mark').toJSON(),
        menu: bounds('#menu-toggle').toJSON(),
      };
    };
    return {
      duration: animations[0]?.effect?.getTiming().duration,
      full: frame(0.1),
      folded: frame(0.5),
      restored: frame(0.9),
    };
  });
  expect(frames.duration).toBeCloseTo(16000 / 3, 1);
  expect(frames.full.opacity).toEqual(['1', '1', '1']);
  expect(frames.folded.opacity).toEqual(['0', '0', '0']);
  expect(frames.folded.initials[0]).toBeLessThan(frames.full.initials[0]);
  expect(frames.folded.initials[1]).toBeLessThan(frames.full.initials[1]);
  expect(frames.restored).toEqual(frames.full);
  for (const part of ['link', 'logo', 'menu'] as const) {
    expect(frames.folded[part]).toEqual(frames.full[part]);
  }
  await expect(brand).toHaveAccessibleName('FinTaxTech');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(brand.locator('.wordmark-name')).toBeVisible();
  expect(await brand.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
});

test('visitors can turn off the looping wordmark in site preferences', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const preferences = page.locator('footer').getByRole('button', { name: 'Manage cookies' });
  const animate = page.getByRole('checkbox', { name: 'Animate the FinTaxTech wordmark' });
  const save = page.getByRole('button', { name: 'Save preferences' });
  const wordmark = page.locator('.site-header .wordmark-name');

  await preferences.press('Enter');
  await expect(animate).toBeChecked();
  await animate.press('Space');
  await save.press('Enter');
  await expect(wordmark).toBeVisible();

  await page.goto('/about/');
  await expect(wordmark).toBeVisible();
  await preferences.press('Enter');
  await expect(animate).not.toBeChecked();
  await animate.press('Space');
  await save.press('Enter');
  await expect(wordmark).toBeHidden();
});

test('the header shows the full name when JavaScript is disabled', async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    reducedMotion: 'no-preference',
  });
  await page.goto('/');
  const header = page.locator('.site-header');
  const brand = header.getByRole('link', { name: 'FinTaxTech', exact: true });
  await expect(brand.locator('.wordmark-name')).toBeVisible();
  await expect(header.getByRole('button', { name: /brand animation/i })).toHaveCount(0);
  await page.close();
});
