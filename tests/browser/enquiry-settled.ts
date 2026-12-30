import { expect, type Page } from '@playwright/test';

// Stage 2 has no motion attributes, so this is also safe for shared journey helpers.
export async function enquirySettled(page: Page) {
  await expect(page.locator('#questionnaire')).not.toHaveAttribute('data-enquiry-phase', /.+/);
  await expect(page.locator('#questionnaire')).not.toHaveAttribute('inert');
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
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
        .map((animation) => animation.finished),
    );
  });
}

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
