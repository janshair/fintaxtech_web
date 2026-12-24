import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { booking, home, company, homepageFaqs, ui } from '../../src/content/site';
import { featuredWork } from '../../src/content/work';
import { metoni } from '../../src/content/metoni';
import { safos } from '../../src/content/safos';

const caseStudies = [
  {
    tab: featuredWork.name,
    name: featuredWork.name,
    href: featuredWork.route,
    kind: 'Client project',
  },
  { tab: 'Metoni', name: metoni.name, href: metoni.route, kind: 'FinTaxTech product' },
  { tab: 'Safos', name: safos.name, href: safos.route, kind: 'FinTaxTech product' },
];

async function openHome(page: Page) {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  await page.goto('/');
}

function* elements(
  node: DefaultTreeAdapterMap['node'],
): Generator<DefaultTreeAdapterMap['element']> {
  if ('tagName' in node) yield node;
  if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
}

const attribute = (node: DefaultTreeAdapterMap['element'], name: string) =>
  node.attrs.find((attr) => attr.name === name)?.value;

test('consultation and alternative enquiry routes are connected in the initial HTML', async ({
  request,
}) => {
  const documents = await Promise.all(
    ['/', booking.route, '/contact/', '/start/'].map(async (path) => {
      const response = await request.get(path);
      expect(response.ok(), path).toBe(true);
      return [...elements(parse(await response.text()))];
    }),
  );
  const [homepage, consultation, contact, start] = documents;
  for (const page of [homepage, consultation]) {
    const headingFont = page.find((node) => attribute(node, 'as') === 'font')!;
    expect(attribute(headingFont, 'rel')).toBe('preload');
    expect(attribute(headingFont, 'href')).toMatch(/archivo-latin-600-normal.*\.woff2$/);
    expect(attribute(headingFont, 'crossorigin')).toBe('');
    expect(page.some((node) => attribute(node, 'data-assistant-fallback') !== undefined)).toBe(
      false,
    );
  }
  const ctas = homepage.filter(
    (node) =>
      node.tagName === 'a' &&
      node.childNodes.some((child) => 'value' in child && child.value.trim() === home.contactLabel),
  );
  expect(ctas.map((link) => attribute(link, 'href'))).toEqual([booking.route, booking.route]);
  const book = consultation.find((node) => attribute(node, 'aria-labelledby') === 'booking-title')!;
  const bookingContent = [...elements(book)];
  expect(bookingContent.filter((node) => node.tagName === 'form')).toHaveLength(0);
  const calendar = bookingContent.find((node) => node.tagName === 'iframe')!;
  expect(attribute(calendar, 'src')).toBe(company.bookingURL);
  expect(attribute(calendar, 'title')).toBe(ui.bookAppointment);
  expect(
    bookingContent.some((node) => node.tagName === 'a' && attribute(node, 'href') === '/contact/'),
  ).toBe(true);
  const canonical = consultation.find((node) => attribute(node, 'rel') === 'canonical')!;
  expect(attribute(canonical, 'href')).toBe(company.url + booking.route);
  expect(
    consultation.some((node) => attribute(node, 'data-assistant-invitation') !== undefined),
  ).toBe(false);
  expect(
    contact.some((node) => node.tagName === 'form' && attribute(node, 'id') === 'contact-form'),
  ).toBe(true);
  expect(
    contact.some((node) => node.tagName === 'a' && attribute(node, 'href') === '/start/'),
  ).toBe(true);
  expect(
    start.some(
      (node) => node.tagName === 'a' && attribute(node, 'href') === '/enquiry/?service=branding',
    ),
  ).toBe(true);
});

test('closing the appointment booking page returns home', async ({ page }) => {
  await page.route(company.bookingURL, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Google Calendar booking</h1>' }),
  );
  await openHome(page);
  await expect(page.locator(`iframe[src="${company.bookingURL}"]`)).toHaveCount(0);
  await page.goto('/locations/dundee/');
  await page.locator('.hero').getByRole('link', { name: home.contactLabel }).click();
  await expect(page).toHaveURL(booking.route);
  await expect(page.getByRole('heading', { name: ui.bookAppointment })).toBeVisible();
  await expect(page.locator('.booking-page')).toContainText(booking.intro);
  await expect(page.locator('.booking-page')).toContainText(booking.confirmation);
  await expect(page.frameLocator('iframe').getByRole('heading')).toHaveText(
    'Google Calendar booking',
  );
  await expect(page.getByRole('link', { name: 'Open Google Calendar in a new tab' })).toHaveCount(
    0,
  );
  await expect(page.getByRole('link', { name: ui.backHome, exact: true })).toHaveCount(0);
  const close = page.getByRole('link', { name: booking.closeLabel });
  const contact = page.getByRole('link', { name: booking.contactLabel });
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await expect(close).toBeVisible();
    await expect(contact).toBeVisible();
    const frameWidth = (await page.locator('iframe').boundingBox())!.width;
    expect(frameWidth).toBeGreaterThanOrEqual(320);
  }
  await contact.press('Enter');
  await expect(page).toHaveURL('/contact/');
  const submit = page.getByRole('button', { name: 'Send message' });
  await submit.press('Enter');
  const name = page.getByRole('textbox', { name: 'Your name' });
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription('Enter your name.');
  await page.locator('.final-cta').getByRole('link', { name: ui.start }).press('Enter');
  await expect(page).toHaveURL('/start/');
  await expect(page.locator('#start-choose a[href^="/enquiry/"]')).not.toHaveCount(0);
  await page.goto(booking.route);
  await close.press('Enter');
  await expect(page).toHaveURL('/');
});

test('mobile menu brings keyboard focus into the navigation and restores it on Escape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await openHome(page);
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  const navigation = page.getByRole('navigation', { name: ui.nav });
  await expect(navigation).toBeHidden();
  await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  const homeLink = navigation.getByRole('link', { name: ui.home, exact: true });
  await expect(homeLink).toBeFocused();
  await expect(homeLink).toHaveCSS('outline-style', 'solid');
  expect((await homeLink.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await homeLink.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(navigation).toBeHidden();
});

test('homepage explains all services, links to booking and presents genuine work', async ({
  page,
}) => {
  await page.route(company.bookingURL, (route) => route.fulfill({ body: '' }));
  await openHome(page);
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
    ['Custom Software', '/services/custom-software/'],
    ['Software Automation', '/services/ai-automation/'],
    ['Integrations', '/services/ai-automation/'],
    ['Websites', '/services/websites/'],
    ['Branding', '/services/branding/'],
    ['SEO, AEO & GEO', '/services/seo/'],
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
  await expect(services.locator('a[href="/services/websites/dundee/"]')).toBeVisible();
  await expect(services.locator('a[href="/services/websites/scotland/"]')).toBeVisible();
  await expect(services.locator('a[href="/services/branding/dundee/"]')).toBeVisible();
  await expect(services.locator('a[href="/services/#offering-custom-software"]')).toBeVisible();
  await expect(services.locator('.fintech-context')).toContainText('Safos, our published invoice and receipt app');
  await expect(services.getByRole('link', { name: ui.notSure, exact: true })).toHaveAttribute(
    'href',
    '/enquiry/?route=help',
  );
  await expect(
    page.locator('.final-cta').getByRole('link', { name: home.contactLabel }),
  ).toHaveAttribute('href', booking.route);
  const work = page.locator('#choose + #case-studies');
  await expect(work.getByRole('heading', { name: 'Case Studies', level: 2 })).toBeVisible();
  await expect(work.getByRole('tab')).toHaveCount(caseStudies.length);
  await expect(work.getByRole('tab', { selected: true })).toHaveText(featuredWork.name);
  await expect(work.locator('blockquote')).toHaveText(featuredWork.feedback.quote);
  await expect(work.locator('figcaption')).toContainText(featuredWork.feedback.attribution);
  await expect(work.locator('a[href="/work/"]')).toHaveCount(1);
  for (const { tab, name, href, kind } of caseStudies) {
    const control = work.getByRole('tab', { name: tab, exact: true });
    await control.click();
    await expect(control).toHaveAttribute('aria-selected', 'true');
    const panel = work.getByRole('tabpanel', { name: tab, exact: true });
    await expect(work.getByRole('tabpanel')).toHaveCount(1);
    await expect(panel.getByRole('heading', { name, level: 3 })).toBeVisible();
    await expect(panel.getByText(kind, { exact: true })).toBeVisible();
    await expect(panel.locator(`a[href="${href}"]`)).toBeVisible();
    for (const img of await panel.locator('img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveAttribute('alt', /\S/);
      expect(Number(await img.getAttribute('width'))).toBeGreaterThan(0);
      expect(Number(await img.getAttribute('height'))).toBeGreaterThan(0);
      await expect
        .poll(() =>
          img.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0),
        )
        .toBe(true);
    }
  }
  await bookingLink.click();
  await expect(page).toHaveURL(booking.route);
  await expect(page.getByRole('heading', { name: ui.bookAppointment, level: 1 })).toBeVisible();
});

test('case study tabs support arrow keys, Home, End and focus into the selected panel', async ({
  page,
}) => {
  await openHome(page);
  const work = page.locator('#case-studies');
  const [ask, metoniTab, safosTab] = await work.getByRole('tab').all();
  await ask.focus();
  await ask.press('ArrowRight');
  await expect(metoniTab).toBeFocused();
  await expect(work.getByRole('tabpanel', { name: 'Metoni' })).toBeVisible();
  await metoniTab.press('End');
  await expect(safosTab).toBeFocused();
  await safosTab.press('Home');
  await expect(ask).toBeFocused();
  await ask.press('ArrowLeft');
  await expect(safosTab).toBeFocused();
  await safosTab.press('Tab');
  await expect(work.getByRole('tabpanel', { name: 'Safos' })).toBeFocused();
});

test('all three case studies have readable content and links in the initial HTML', async ({
  request,
}) => {
  const response = await request.get('/');
  expect(response.ok()).toBe(true);
  const document = parse(await response.text());
  const work = [...elements(document)].find((node) => attribute(node, 'id') === 'case-studies')!;
  const projects = [...elements(work)];
  const tablist = projects.find((node) => attribute(node, 'role') === 'tablist')!;
  expect(attribute(tablist, 'hidden')).toBe('');
  const articles = projects.filter((node) => node.tagName === 'article');
  expect(articles).toHaveLength(caseStudies.length);
  const text = (node?: DefaultTreeAdapterMap['element']) =>
    node?.childNodes
      .map((child) => ('value' in child ? child.value : ''))
      .join('')
      .trim();
  for (const [index, { name, href, kind }] of caseStudies.entries()) {
    const article = articles[index];
    const content = [...elements(article)];
    expect(text(content.find((node) => node.tagName === 'h3'))).toBe(name);
    expect(content.some((node) => node.tagName === 'p' && text(node) === kind)).toBe(true);
    expect(content.some((node) => attribute(node, 'href') === href)).toBe(true);
    for (let parent = article.parentNode; parent && 'attrs' in parent; parent = parent.parentNode) {
      expect(attribute(parent, 'hidden')).toBeUndefined();
    }
  }
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`homepage clarity, images and accessibility at ${width}px in both themes`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openHome(page);
    await page.evaluate(() => document.fonts.ready);
    const grid = page.locator('#choose .service-grid');
    expect(
      await grid.evaluate((node) => getComputedStyle(node).gridTemplateColumns.split(' ').length),
    ).toBe(width >= 1024 ? 3 : width >= 768 ? 2 : 1);
    await expect(grid.locator('.service-card').first()).toHaveCSS('transition-duration', '0s');
    const faq = page.locator('.home-questions');
    const summaries = faq.locator('summary');
    expect((await summaries.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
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
      const work = page.locator('#case-studies');
      for (const { tab } of caseStudies) {
        await work.getByRole('tab', { name: tab, exact: true }).click();
        const panel = work.getByRole('tabpanel', { name: tab, exact: true });
        await expect(panel).toBeVisible();
        await expect(panel).toHaveCSS('animation-name', 'none');
        expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
      }
      await work.getByRole('tab', { name: featuredWork.name, exact: true }).click();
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
