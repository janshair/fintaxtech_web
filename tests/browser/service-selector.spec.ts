import { test, expect, type Page } from '@playwright/test';
import sharp from 'sharp';
import { services } from '../../src/content/services';
import { selectorCopy, ui } from '../../src/content/site';
import { quizCopy } from '../../src/content/questionnaire';

async function selectorMetrics(page: Page) {
  return page.locator('#choose').evaluate((section) => {
    const selectors = [
      '.container',
      '.services-intro',
      '.service-grid',
      '.service-card',
      '.service-icon',
      '.service-card h3',
      '.service-card p',
      '.service-link',
      '.unsure',
      '.unsure a',
      '.unsure .muted',
    ];
    const properties = [
      'width',
      'height',
      'padding',
      'border',
      'borderRadius',
      'textAlign',
      'fontFamily',
      'fontSize',
      'fontWeight',
      'lineHeight',
      'letterSpacing',
      'margin',
      'gap',
      'alignSelf',
      'color',
      'backgroundColor',
      'gridTemplateColumns',
    ];
    const metrics = Object.fromEntries(
      selectors.map((selector) => {
        const style = getComputedStyle(section.querySelector(selector)!);
        return [
          selector,
          Object.fromEntries(properties.map((p) => [p, style[p as keyof CSSStyleDeclaration]])),
        ];
      }),
    );
    const grid = section.querySelector('.service-grid')!.getBoundingClientRect();
    const cards = [...section.querySelectorAll('.service-card')].map((card) => {
      const rect = card.getBoundingClientRect();
      return {
        x: Math.round((rect.x - grid.x) * 100) / 100,
        y: Math.round((rect.y - grid.y) * 100) / 100,
        width: Math.round(rect.width * 100) / 100,
        height: Math.round(rect.height * 100) / 100,
      };
    });
    return {
      metrics,
      cards,
      text: section.textContent?.replace(/\s+/g, ' ').trim(),
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
}

for (const width of [1024, 1280, 1440, 320, 390]) {
  for (const theme of ['light', 'dark']) {
    test(`shared homepage services match at ${width}px in ${theme} mode`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript((theme) => {
        localStorage.setItem('ftt:theme', theme);
        localStorage.setItem('ftt:consent', 'rejected');
      }, theme);
      const captures: Buffer[] = [];
      const results: Awaited<ReturnType<typeof selectorMetrics>>[] = [];
      for (const [name, route] of [
        ['location', '/locations/dundee/'],
        ['home', '/'],
      ]) {
        await page.goto(route);
        await page.evaluate(() => document.fonts.ready);
        await page.mouse.move(0, 0);
        const selector = page.locator('#choose');
        await expect(selector.getByRole('heading', { level: 2 })).toBeVisible();
        await expect(selector.locator('.service-card')).toHaveCount(7);
        await expect(selector.getByRole('link', { name: ui.notSure, exact: true })).toBeVisible();
        await expect(selector.getByRole('button')).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        // Only the canonical homepage adds local discovery links. Everything else is shared.
        const discovery = selector.locator('[data-home-local-discovery]');
        await expect(discovery).toHaveCount(name === 'home' ? 4 : 0);
        await discovery.evaluateAll((nodes) => nodes.forEach((node) => node.remove()));
        results.push(await selectorMetrics(page));
        expect(results.at(-1)!.overflow).toBe(false);
        if (testInfo.project.name === 'chromium') {
          // Geometry above is checked in each real page. Capture the selector alone
          // at the same document origin so page offsets cannot change rasterisation.
          await selector.evaluate((section) => document.body.replaceChildren(section));
          captures.push(
            await selector.locator('.container').screenshot({
              path: testInfo.outputPath(`${name}-${width}-${theme}.png`),
            }),
          );
        }
      }
      expect(results[1]).toEqual(results[0]);
      expect(new Set(results[0].cards.map((card) => card.y)).size).toBe(width >= 1024 ? 3 : 7);
      expect(results[0].metrics['.service-card'].textAlign).toBe('left');
      if (captures.length) {
        const location = await sharp(captures[0])
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        const home = await sharp(captures[1])
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        expect(home.info.width).toBe(location.info.width);
        expect(Math.abs(home.info.height - location.info.height)).toBeLessThanOrEqual(1);
        // A fractional document Y-coordinate can add a crop row or shift rasterisation by one pixel.
        // Geometry and computed styles above must still match exactly to 0.01px.
        const height = Math.min(home.info.height, location.info.height) - 1;
        const width = location.info.width;
        const ratios = [-1, 0, 1].map((offset) => {
          let different = 0;
          for (let y = 0; y < height; y++)
            for (let x = 0; x < width; x++) {
              const a = ((y + Math.max(0, -offset)) * width + x) * 4;
              const b = ((y + Math.max(0, offset)) * width + x) * 4;
              if (
                Math.max(
                  ...[0, 1, 2].map((c) => Math.abs(location.data[a + c] - home.data[b + c])),
                ) > 40
              )
                different++;
            }
          return different / (width * height);
        });
        expect(Math.min(...ratios)).toBeLessThan(0.015);
      }
    });
  }
}

test('shared card links preserve keyboard activation and questionnaire back navigation', async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  await page.goto('/start/');
  const notice = await page.locator('#start-selection .notice').first().boundingBox();
  const grid = await page.locator('.service-selector .service-grid').boundingBox();
  expect(notice!.x).toBeCloseTo(grid!.x);
  expect(notice!.width).toBeCloseTo(grid!.width);
  // The notes follow the service choices, which come first on the page.
  expect(notice!.y).toBeGreaterThan(grid!.y + grid!.height);
  for (const [index, service] of services.entries()) {
    const card = page.locator(`.service-card[data-start-service="${service.id}"]`);
    await page.locator('#start-title').focus();
    for (let i = 0; i <= index; i++)
      await page.keyboard.press(testInfo.project.name === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(card).toBeFocused();
    await expect(card).toHaveCSS('outline-style', 'solid');
    await card.press('Enter');
    await expect(page).toHaveURL(/\/enquiry\//);
    await expect(page.locator('#questionnaire h1')).toHaveText(service.name);
    await expect(page.locator('#start-selection')).toBeHidden();
    await page.getByRole('button', { name: quizCopy.begin, exact: true }).click();
    await expect(page.locator('#questionnaire fieldset')).toBeVisible();
    await page.getByRole('button', { name: quizCopy.back, exact: true }).click();
    await page.getByRole('button', { name: quizCopy.back, exact: true }).click();
    await expect(page.locator('.service-selector')).toBeVisible();
  }
  const help = page
    .locator('.service-selector')
    .getByRole('link', { name: ui.notSure, exact: true });
  await help.focus();
  await help.press('Enter');
  await expect(page.locator('#questionnaire h1')).toHaveText(quizCopy.routingTitle);
  await page.getByRole('button', { name: quizCopy.back, exact: true }).click();
  await expect(page.locator('.service-selector h2')).toHaveText(selectorCopy.title);
  await page.goto('/locations/dundee/');
  await page.locator('#choose a[href="/services/branding/"]').press('Enter');
  await expect(page).toHaveURL(/\/services\/branding\/$/);
});
