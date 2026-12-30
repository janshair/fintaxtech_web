import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
});

test('headline rotates about every 1.17 seconds without moving surrounding content and can be paused', async ({
  page,
}) => {
  const rotationInterval = 1167;
  await page.setViewportSize({ width: 320, height: 900 });
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.goto('/');
  const heading = page.locator('.hero h1');
  const track = heading.locator('[data-headline-words]');
  const word = track.locator('[data-current]');
  const pause = page.getByRole('button', { name: 'Pause headline animation' });
  await expect(pause).toBeVisible();
  await expect(page.locator('.hero .actions').getByRole('button')).toHaveCount(0);
  await expect(page.getByText('Pause headline animation', { exact: true })).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  const start = await heading.boundingBox();
  const trackStart = await track.boundingBox();
  expect(trackStart!.x + trackStart!.width).toBeLessThanOrEqual(320);
  await page.clock.runFor(rotationInterval - 1);
  await expect(word).toHaveAttribute('data-word', 'Growth');
  await page.clock.runFor(1);
  for (const next of ['Productivity.', 'Efficiency.', 'Innovation.', 'Growth.']) {
    await expect(word).toHaveAttribute('data-word', next.replace('.', ''));
    expect(await track.boundingBox()).toEqual(trackStart);
    expect(await heading.boundingBox()).toEqual(start);
    if (next !== 'Growth.') await page.clock.runFor(rotationInterval);
  }
  await page.clock.runFor(rotationInterval);
  await expect(word).toHaveAttribute('data-word', 'Productivity');
  await pause.focus();
  await pause.press('Enter');
  await expect(page.getByRole('button', { name: 'Play headline animation' })).toBeFocused();
  await page.clock.runFor(2 * rotationInterval);
  await expect(word).toHaveAttribute('data-word', 'Productivity');
  await page.getByRole('button', { name: 'Play headline animation' }).press('Enter');
  await page.clock.runFor(rotationInterval);
  await expect(word).toHaveAttribute('data-word', 'Efficiency');
  await expect(heading).toHaveAccessibleName(
    'Technology That Connects Your Business and Powers Growth.',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(word).toHaveAttribute('data-word', 'Growth');
  await expect(pause).toHaveCount(0);
  await page.clock.runFor(2 * rotationInterval);
  await expect(word).toHaveAttribute('data-word', 'Growth');
});

test('location pages run the shared demonstration and pause it offscreen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/locations/dundee/');
  const demo = page.locator('[data-hero-demo]');
  await demo.scrollIntoViewIfNeeded();
  await expect(demo).toHaveAttribute('data-playback', 'running');
  const mobile = demo.getByRole('tab', { name: 'Mobile Apps' });
  await mobile.press('Enter');
  await expect(mobile).toHaveAttribute('aria-selected', 'true');
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  );
  await expect(demo).toHaveAttribute('data-playback', 'paused');
  await demo.scrollIntoViewIfNeeded();
  await expect(demo).toHaveAttribute('data-playback', 'running');
});

test('automation demo loops from intake to classification and human review with stable layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const demo = page.locator('[data-hero-demo]');
  await demo.scrollIntoViewIfNeeded();
  await expect(demo).toHaveAttribute('data-playback', 'running');
  const originalBox = await demo.boundingBox();
  const sample = async (time: number) => {
    await demo.evaluate((node, time) => {
      for (const animation of node.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = time;
      }
    }, time);
  };
  const incoming = demo.locator('.incoming');
  const classified = demo.locator('.classified');
  await expect(incoming).toHaveCount(6);
  await expect(classified).toHaveCount(6);
  await sample(25);
  await expect(incoming.first()).toHaveCSS('opacity', '0');
  await sample(212);
  await expect(incoming.first()).toHaveCSS('opacity', '1');
  await expect(incoming.nth(1)).not.toHaveCSS('opacity', '1');
  await sample(350);
  await expect(incoming.nth(1)).toHaveCSS('opacity', '1');
  await expect(incoming.last()).not.toHaveCSS('opacity', '1');
  await sample(1175);
  await expect(incoming.last()).toHaveCSS('opacity', '1');
  await expect(demo.locator('.handoff-enquiry').first()).toHaveCSS('opacity', '1');
  await expect(demo.locator('.handoff-enquiry').first()).not.toHaveCSS('transform', 'none');
  await expect(classified.first()).toHaveCSS('opacity', '0');
  await sample(1437);
  await expect(classified.first()).toHaveCSS('opacity', '1');
  await expect(classified.last()).toHaveCSS('opacity', '0');
  const review = demo.locator('.review-step .step-icon');
  const reviewHighlight = () =>
    review.evaluate((node) => getComputedStyle(node, '::before').opacity);
  expect(await reviewHighlight()).toBe('0');
  await sample(2000);
  await expect(classified.last()).toHaveCSS('opacity', '1');
  expect(await reviewHighlight()).toBe('1');
  await sample(3025);
  await expect(incoming.first()).toHaveCSS('opacity', '0');
  await expect(classified.last()).toHaveCSS('opacity', '0');
  expect(await demo.boundingBox()).toEqual(originalBox);
});

test('automation can be paused by keyboard and pauses offscreen and with reduced motion', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const demo = page.locator('[data-hero-demo]');
  await expect(demo).toHaveAttribute('data-playback', 'running');
  const play = demo.getByRole('button', { name: 'Play demonstration' });
  await demo.getByRole('button', { name: 'Pause demonstration' }).press('Space');
  await expect(demo).toHaveAttribute('data-playback', 'paused');
  await expect(play).toBeFocused();
  await expect(demo.locator('.incoming').first()).toHaveCSS('animation-play-state', 'paused');
  await play.press('Enter');
  await expect(demo).toHaveAttribute('data-playback', 'running');
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
  );
  await expect(demo).toHaveAttribute('data-playback', 'paused');
  await expect(demo.locator('.incoming').first()).toHaveCSS('animation-play-state', 'paused');
  await demo.scrollIntoViewIfNeeded();
  await expect(demo).toHaveAttribute('data-playback', 'running');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(demo.getByRole('button')).toHaveCount(0);
  await expect(demo.locator('.classified').last()).toHaveCSS('opacity', '1');
  expect(await demo.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
});

test.describe('touch interaction', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('the demonstration playback control responds to taps on a phone', async ({ page }) => {
    await page.goto('/');
    const demo = page.locator('[data-hero-demo]');
    await demo.scrollIntoViewIfNeeded();
    await expect(demo).toHaveAttribute('data-playback', 'running');
    await demo.getByRole('button', { name: 'Pause demonstration' }).tap();
    await expect(demo).toHaveAttribute('data-playback', 'paused');
    await demo.getByRole('button', { name: 'Play demonstration' }).tap();
    await expect(demo).toHaveAttribute('data-playback', 'running');
    await demo.getByRole('button', { name: 'Pause demonstration' }).tap();
    await demo.getByRole('tab', { name: 'Mobile Apps' }).tap();
    await demo.getByRole('button', { name: 'Submit sample request' }).tap();
    await expect(demo.getByRole('heading', { name: 'Request submitted' })).toBeVisible();
  });
});

for (const width of [320, 768, 1440]) {
  test(`four service tabs and their sample workflows are usable at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
    const demo = page.getByRole('figure', { name: 'Illustrative service demos' });
    const tabs = demo.getByRole('tab');
    await expect(tabs).toHaveText(['Automation', 'Mobile Apps', 'Websites', 'Integrations']);
    await demo.scrollIntoViewIfNeeded();
    const automationHeight = (await demo.boundingBox())!.height;
    let scenarioHeight = automationHeight;
    const assertStableLayout = async () => {
      // Firefox rounds the same height differently as the page scrolls, by about 0.00001px.
      expect((await demo.boundingBox())!.height).toBeCloseTo(scenarioHeight, 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      expect(await demo.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
    };
    const checkBefore = async (example: string) => {
      const before = demo.getByRole('button', { name: /^Before/ });
      const after = demo.getByRole('button', { name: /^With FinTaxTech/ });
      await before.press('Enter');
      await expect(before).toHaveAttribute('aria-pressed', 'true');
      await expect(after).toHaveAttribute('aria-pressed', 'false');
      const panel = demo.getByRole('tabpanel');
      await expect(panel.locator('[data-demo-view-panel="before"]')).toContainText(example);
      await expect(panel.locator('[data-demo-view-panel="after"]')).toHaveCSS('display', 'none');
      await after.click();
      await expect(after).toHaveAttribute('aria-pressed', 'true');
      await expect(panel.locator('[data-demo-view-panel="before"]')).toHaveCSS('display', 'none');
      await assertStableLayout();
    };

    const automation = demo.getByRole('tab', { name: 'Automation', selected: true });
    await expect(
      demo.getByRole('tabpanel', { name: 'Automation' }).locator('.category'),
    ).toHaveText(['Website', 'Sales', 'Support', 'Bookings', 'Accounts', 'Feedback']);
    await automation.press('ArrowRight');
    await expect(demo.getByRole('tab', { name: 'Mobile Apps', selected: true })).toBeFocused();
    await expect(demo.getByRole('tabpanel')).toHaveCount(1);
    await expect(demo.locator('#demo-panel-automation')).toBeHidden();
    scenarioHeight = (await demo.boundingBox())!.height;
    if (width === 320) expect(scenarioHeight).toBeLessThan(automationHeight);
    await assertStableLayout();
    await checkBefore('Phone call');
    await demo.getByRole('button', { name: 'Submit sample request' }).press('Enter');
    await expect(demo.getByRole('heading', { name: 'Request submitted' })).toBeFocused();
    await demo.getByRole('button', { name: 'Track request' }).click();
    await expect(demo.getByText('In progress', { exact: true })).toBeVisible();
    await assertStableLayout();

    await demo.getByRole('tab', { name: 'Websites' }).click();
    scenarioHeight = (await demo.boundingBox())!.height;
    await checkBefore('Page structure');
    const discoverability = demo.getByRole('region', { name: 'Help people discover your website' });
    await expect(discoverability.locator('dt')).toHaveText(['SEO', 'AEO', 'GEO']);
    await expect(discoverability).toContainText('Structured data');
    const browser = demo.locator('.demo-browser');
    const desktopWidth = (await browser.boundingBox())!.width;
    await demo.getByRole('button', { name: 'Services', exact: true }).click();
    expect((await browser.boundingBox())!.width).toBeLessThan(desktopWidth);
    await expect(demo.getByText('When can I book?', { exact: true })).toBeVisible();
    await assertStableLayout();
    await demo.getByRole('button', { name: 'Enquire' }).click();
    await demo.getByRole('button', { name: 'Send sample enquiry' }).click();
    await expect(demo.getByRole('heading', { name: 'Enquiry sent' })).toBeVisible();
    await assertStableLayout();

    await demo.getByRole('tab', { name: 'Websites' }).press('End');
    const integrations = demo.getByRole('tab', { name: 'Integrations', selected: true });
    await expect(integrations).toBeFocused();
    scenarioHeight = (await demo.boundingBox())!.height;
    await checkBefore('Staff copy the booking details.');
    await demo.getByRole('button', { name: 'Process sample' }).click();
    await expect(demo.getByRole('heading', { name: 'Validating record' })).toBeVisible();
    await demo.getByRole('button', { name: 'Update system' }).click();
    await expect(demo.getByRole('heading', { name: /Job record updated/ })).toBeVisible();
    await assertStableLayout();
    await expect(demo.getByRole('button', { name: /demonstration/ })).toHaveCount(0);
    const audit = await new AxeBuilder({ page }).include('[data-hero-demo]').analyze();
    expect(audit.violations).toEqual([]);

    await integrations.press('ArrowRight');
    await expect(automation).toBeFocused();
    await automation.press('ArrowLeft');
    await expect(integrations).toBeFocused();
    await integrations.press('Home');
    await expect(automation).toBeFocused();
    scenarioHeight = automationHeight;
    await assertStableLayout();
  });
}

test('the new service demonstrations progress automatically and respect the shared pause control', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1000));
  await page.goto('/');
  const demo = page.locator('[data-hero-demo]');
  await demo.scrollIntoViewIfNeeded();
  await expect(demo).toHaveAttribute('data-playback', 'running');

  for (const [name, heading] of [
    ['Mobile Apps', 'Request submitted'],
    ['Websites', 'Repairs & maintenance'],
    ['Integrations', 'Validating record'],
  ]) {
    await demo.getByRole('tab', { name }).click();
    await expect(demo.getByRole('heading', { name: heading })).toHaveCount(0);
    await page.clock.fastForward(900);
    await expect(demo.getByRole('heading', { name: heading })).toBeVisible();
  }
  await demo.getByRole('button', { name: 'Pause demonstration' }).click();
  await page.clock.fastForward(1200);
  await expect(demo.getByRole('heading', { name: 'Validating record' })).toBeVisible();
  await demo.getByRole('button', { name: 'Play demonstration' }).click();
  await page.clock.fastForward(700);
  await expect(demo.getByRole('heading', { name: /Job record updated/ })).toBeVisible();
});

test('reduced motion and JavaScript unavailable both show the final artwork', async ({
  page,
  browser,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const scene of await page.locator('[data-home-motion]').all()) {
    await expect(scene).toHaveAttribute('data-motion-state', 'finished');
    expect(await scene.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
  }
  const context = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await context.newPage();
  await staticPage.goto('http://localhost:4323/');
  await expect(staticPage.locator('[data-headline-words] [data-current]')).toHaveCSS(
    'opacity',
    '1',
  );
  await expect(staticPage.locator('[data-headline-words] [data-current]')).toHaveAttribute(
    'data-word',
    'Growth',
  );
  const demo = staticPage.getByRole('figure', { name: 'Illustrative service demos' });
  await expect(demo.getByRole('tablist')).toHaveCount(0);
  await expect(demo.getByRole('heading', { name: 'Manually processing enquiries' })).toBeVisible();
  await expect(
    demo.getByRole('heading', { name: 'Enquiries organised automatically' }),
  ).toBeVisible();
  await expect(demo.locator('.incoming')).toHaveText([
    'Website enquiry',
    'Product pricing',
    'Account access',
    'Booking request',
    'Invoice question',
    'Customer feedback',
  ]);
  await expect(demo.locator('.category')).toHaveText([
    'Website',
    'Sales',
    'Support',
    'Bookings',
    'Accounts',
    'Feedback',
  ]);
  await expect(demo.locator('.workflow-step')).toHaveText([
    'Capture Enquiries',
    'Categorise Automatically',
    'Ready for Human Review',
  ]);
  for (const row of await demo.locator('.enquiry').all()) {
    await expect(row).toHaveCSS('opacity', '1');
  }
  await expect(demo.getByRole('button')).toHaveCount(0);
  await expect(staticPage.locator('.answers-visual .reply').last()).toBeVisible();
  await context.close();
});

test('motion is homepage-only and keyboard card activation is unchanged', async ({ page }) => {
  for (const route of ['/start/', '/services/']) {
    await page.goto(route);
    await expect(page.locator('[data-home-motion]')).toHaveCount(0);
  }
  await page.goto('/');
  const card = page.locator('.service-card').first();
  await card.focus();
  await expect(card).toBeFocused();
  await card.press('Enter');
  await expect(page).toHaveURL(/\/services\/mobile-apps\/$/);
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`responsive motion artwork at ${width}px in both themes`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const demo = page.locator('[data-hero-demo]');
    const manual = (await demo.locator('.manual').boundingBox())!;
    const organised = (await demo.locator('.organised').boundingBox())!;
    const categoryEdges = await demo.locator('.classified').evaluateAll((rows) =>
      rows.map((row) => {
        const subject = row.firstElementChild!.getBoundingClientRect();
        const category = row.lastElementChild!.getBoundingClientRect();
        return {
          subjectRight: subject.right,
          categoryLeft: category.left,
          categoryRight: category.right,
        };
      }),
    );
    for (const { subjectRight, categoryLeft, categoryRight } of categoryEdges) {
      expect(categoryLeft).toBeGreaterThan(subjectRight);
      expect(categoryRight).toBeCloseTo(categoryEdges[0].categoryRight, 2);
    }
    if (width < 768) {
      expect(organised.y).toBeGreaterThan(manual.y + manual.height);
    } else {
      expect(organised.x).toBeGreaterThan(manual.x + manual.width);
      expect(organised.y).toBeCloseTo(manual.y);
    }
    for (const theme of ['light', 'dark']) {
      await page.evaluate((theme) => (document.documentElement.dataset.theme = theme), theme);
      for (const selector of ['[data-hero-demo]', '.service-grid', '.answers-visual']) {
        const section = page.locator(selector);
        await section.scrollIntoViewIfNeeded();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        const box = await section.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width);
        if (testInfo.project.name === 'chromium') {
          await section.screenshot({
            path: testInfo.outputPath(`${selector.slice(1)}-${width}-${theme}.png`),
          });
        }
      }
    }
  });
}
