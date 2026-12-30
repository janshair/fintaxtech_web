import { expect, type Page } from '@playwright/test';

/**
 * The site scrolls smoothly, so on a busy machine a button can still be moving when it is clicked,
 * and the click misses. Call this before opening a page.
 */
export async function instantScroll(page: Page) {
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      document.documentElement.style.scrollBehavior = 'auto';
    }),
  );
}

// Contrast is only meaningful at rest: theme colours cross-fade for 160ms, and the logo
// wordmark fades its letters in a loop. Audit the finished colours and the full wordmark.
export async function restColours(page: Page) {
  await page.evaluate(async () => {
    const wordmark = document.querySelector('.site-header .wordmark')!;
    for (const animation of wordmark.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 0;
    }
    await Promise.allSettled(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === 'running' &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        )
        .map((animation) => animation.finished),
    );
  });
}

/**
 * Scrolls with the wheel, as a visitor does. A browser can drop a wheel event that arrives before
 * it has drawn the page, so this repeats it until the page has moved.
 */
export async function wheelDown(page: Page, distance: number) {
  await expect
    .poll(async () => {
      await page.mouse.wheel(0, distance);
      return page.evaluate(() => scrollY);
    })
    .toBeGreaterThan(0);
}
