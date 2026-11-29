import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { booking, home, company, homepageFaqs, ui } from '../../src/content/site';
import { featuredWork } from '../../src/content/work';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
});

test('closing the appointment booking page returns home', async ({ page }) => {
  await page.route(company.bookingURL, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Google Calendar booking</h1>' }),
  );
  await page.goto('/');
  await expect(page.locator(`iframe[src="${company.bookingURL}"]`)).toHaveCount(0);
  await page.goto('/locations/dundee/');
  for (const title of [home.whyTitle, home.processTitle, home.priceTitle]) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  }
  await expect(page.locator('summary').filter({ hasText: 'How do payments work?' })).toBeVisible();
  await page.locator('.hero').getByRole('link', { name: ui.bookAppointment }).click();
  await expect(page).toHaveURL(booking.route);
  await expect(page.getByRole('heading', { name: ui.bookAppointment })).toBeVisible();
  await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText(
    'Google Calendar booking',
  );
  await expect(page.getByRole('link', { name: 'Open Google Calendar in a new tab' })).toHaveCount(
    0,
  );
  await expect(page.getByRole('link', { name: ui.backHome, exact: true })).toHaveCount(0);
  const close = page.getByRole('link', { name: booking.closeLabel });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await expect(close).toBeVisible();
  }
  await close.press('Enter');
  await expect(page).toHaveURL('/');
});

test('homepage explains all services, links to booking and presents genuine work', async ({
  page,
}) => {
  await page.route(company.bookingURL, (route) => route.fulfill({ body: '' }));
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
  const bookingLink = heroActions.getByRole('link', { name: home.contactLabel });
  await expect(bookingLink).toHaveAttribute('href', booking.route);
  for (const title of [
    'Know how your project will be delivered.',
    home.processTitle,
    home.priceTitle,
  ]) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toHaveCount(0);
  }
  const capabilities = [
    ['Mobile Apps', '/services/mobile-apps/'],
    ['Custom Software', '/services/websites/'],
    ['AI Automation', '/services/ai-automation/'],
    ['Integrations', '/services/ai-automation/'],
    ['Websites', '/services/websites/'],
    ['Branding', '/services/branding/'],
  ];
  const services = page.locator('#choose');
  await expect(services.locator('h3')).toHaveText(capabilities.map(([name]) => name));
  for (const [name, href] of capabilities) {
    const card = services.getByRole('link', { name: new RegExp(`^${name} Explore`) });
    await expect(card).toHaveAttribute('href', href);
    await expect(card.locator('svg')).toHaveCount(1);
    await expect(card.locator('.card-outcome')).not.toBeEmpty();
  }
  await expect(services.locator('a[href="/templates/website/motion/"]')).toBeVisible();
  await expect(services.getByRole('link', { name: ui.notSure, exact: true })).toHaveAttribute(
    'href',
    '/enquiry/?route=help',
  );
  await expect(
    page.locator('.final-cta').getByRole('link', { name: home.contactLabel }),
  ).toHaveAttribute('href', '/contact/');
  const work = page.locator('#choose + .home-work');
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
  await bookingLink.click();
  await expect(page).toHaveURL(booking.route);
  await expect(page.getByRole('heading', { name: ui.bookAppointment, level: 1 })).toBeVisible();
});

for (const width of [320, 390, 768, 1440]) {
  test(`homepage clarity, images and accessibility at ${width}px in both themes`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const grid = page.locator('#choose .service-grid');
    expect(
      await grid.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length),
    ).toBe(width >= 1024 ? 3 : width >= 768 ? 2 : 1);
    await expect(grid.locator('.service-card').first()).toHaveCSS('transition-duration', '0s');
    const faq = page.locator('.home-questions');
    const summaries = faq.locator('summary');
    await expect(summaries).toHaveCount(5);
    await expect(summaries).toHaveText(homepageFaqs.map(([question]) => question));
    await expect(faq).not.toContainText('How do payments work?');
    await expect(faq.locator('.answers-visual')).not.toHaveAttribute('aria-label', /payments/);
    const answer = faq.locator('details p').first();
    await expect(answer).toBeHidden();
    await summaries.first().click();
    await expect(answer).toHaveText(homepageFaqs[0][1]);
    await expect(answer).toBeVisible();
    await summaries.first().press('Enter');
    await expect(answer).toBeHidden();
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
