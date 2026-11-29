import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { booking, home, company, ui } from '../../src/content/site';
import { services, serviceVisuals } from '../../src/content/services';
import { featuredWork } from '../../src/content/work';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
});

test('appointment booking stays on the website and offers a link back home', async ({ page }) => {
  await page.route(company.bookingURL, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Google Calendar booking</h1>' }),
  );
  await page.goto('/');
  await expect(page.locator(`iframe[src="${company.bookingURL}"]`)).toHaveCount(0);
  await page.goto('/locations/dundee/');
  await page.locator('.hero').getByRole('link', { name: ui.bookAppointment }).click();
  await expect(page).toHaveURL(booking.route);
  await expect(page.getByRole('heading', { name: ui.bookAppointment })).toBeVisible();
  await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText(
    'Google Calendar booking',
  );
  await expect(page.getByRole('link', { name: booking.externalLabel })).toHaveAttribute(
    'href',
    company.bookingURL,
  );
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
  await page.getByRole('link', { name: ui.backHome }).click();
  await expect(page).toHaveURL('/');
});

test('homepage explains all services, links to contact and presents genuine work', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveAccessibleName(
    'Technology That Connects Your Business and Powers Growth.',
  );
  await expect(page.locator('.hero .eyebrow')).toHaveText(company.tagline);
  await expect(page.locator('.hero .lead')).toHaveText(home.intro);
  await expect(page.locator('.hero-supporting')).toHaveText(home.supportingIntro);
  await expect(page.locator('.hero-location')).toHaveText(home.serviceArea);
  const heroActions = page.locator('.hero .actions');
  await expect(heroActions.getByRole('link')).toHaveCount(1);
  const contact = heroActions.getByRole('link', { name: 'Discuss Your Requirements' });
  await expect(contact).toHaveAttribute('href', '/contact/');
  await expect(page.locator('.steps li')).toHaveText([
    'Choose what you need',
    'Answer straightforward questions',
    'Receive a clear proposal',
  ]);
  for (const service of services) {
    const card = page.locator(`.service-card[href="/services/${service.id}/"]`);
    await expect(card.locator('p')).toHaveText(service.description);
    await expect(card.getByRole('img')).toHaveAccessibleName(serviceVisuals[service.id]);
    expect(await card.locator('svg').getAttribute('viewBox')).toBe('0 0 240 160');
  }
  const work = page.locator('.home-work');
  await expect(work.locator('.project-preview')).toHaveCount(2);
  await expect(work.locator('blockquote')).toHaveText(featuredWork.feedback.quote);
  await expect(work.locator('figcaption')).toContainText(featuredWork.feedback.attribution);
  await expect(work.locator('a[href="/metoni/"]')).toHaveCount(1);
  await expect(work.locator('a[href="/work/client-01/"]')).toHaveCount(1);
  await expect(work.locator('a[href="/work/"]')).toHaveCount(1);
  for (const img of await work.locator('img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute('alt', /\S/);
    expect(Number(await img.getAttribute('width'))).toBeGreaterThan(0);
    expect(Number(await img.getAttribute('height'))).toBeGreaterThan(0);
    await expect
      .poll(() => img.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0))
      .toBe(true);
  }
  await contact.click();
  await expect(page).toHaveURL('/contact/');
});

for (const width of [320, 390, 768, 1440]) {
  test(`homepage clarity, images and accessibility at ${width}px in both themes`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    for (const theme of ['light', 'dark']) {
      await page.evaluate((theme) => {
        document.documentElement.dataset.theme = theme;
      }, theme);
      await page.locator('.home-work').scrollIntoViewIfNeeded();
      await expect
        .poll(() =>
          page
            .locator('.home-work img')
            .evaluateAll((images) => images.every((img) => (img as HTMLImageElement).complete)),
        )
        .toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      const audit = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(audit.violations).toEqual([]);
      if (testInfo.project.name === 'chromium') {
        await page.screenshot({
          path: testInfo.outputPath(`homepage-${width}-${theme}.png`),
          fullPage: true,
        });
        await page
          .locator('.home-work')
          .screenshot({ path: testInfo.outputPath(`work-${width}-${theme}.png`) });
      }
    }
  });
}
