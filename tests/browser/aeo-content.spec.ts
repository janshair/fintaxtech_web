import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { booking, company } from '../../src/content/site';
import { featuredWork as work } from '../../src/content/work';

for (const width of [390, 1440]) {
  test(`service answers are readable, keyboard accessible and lead to relevant guidance at ${width}px`, async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.setViewportSize({ width, height: 900 });
    const examples = [
      ['branding', 'How are concepts and revisions agreed?', 'consolidated feedback list'],
      ['websites', 'Is website copy included?', 'approved copy and images'],
      ['mobile-apps', 'Can my app work offline?', 'synchronise'],
      ['ai-automation', 'Will a person still need to review the results?', 'missing or wrong'],
    ];
    for (const [service, question, answer] of examples) {
      await page.goto(`/services/${service}/`);
      const summary = page.locator('summary').filter({ hasText: question });
      await summary.focus();
      await page.keyboard.press('Enter');
      const details = summary.locator('..');
      await expect(details).toHaveAttribute('open', '');
      await expect(details.locator('p').first()).toBeVisible();
      await expect(details).toContainText(answer);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    await page.getByRole('link', { name: 'Read our AI use and content policy' }).click();
    await expect(page).toHaveURL('/ai-content-policy/');
    await expect(
      page.getByRole('heading', { name: 'AI use and content policy', level: 1 }),
    ).toBeVisible();
  });
}

test('client case study publishes outcomes, lab evidence and one case study entity in the initial HTML', async ({
  request,
}) => {
  const response = await request.get(work.route);
  expect(response.ok()).toBe(true);
  const document = parse(await response.text());
  function* elements(
    node: DefaultTreeAdapterMap['node'],
  ): Generator<DefaultTreeAdapterMap['element']> {
    if ('tagName' in node) yield node;
    if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
  }
  const attribute = (node: DefaultTreeAdapterMap['element'], name: string) =>
    node.attrs.find((attr) => attr.name === name)?.value;
  function text(node: DefaultTreeAdapterMap['node']): string {
    if ('value' in node) return node.value;
    return 'childNodes' in node ? node.childNodes.map(text).join('') : '';
  }
  const page = [...elements(document)];
  const main = [...elements(page.find((node) => node.tagName === 'main')!)];
  expect(main.filter((node) => node.tagName === 'h1').map(text)).toEqual([work.caseStudy.headline]);
  const caseStudy = main.find((node) => node.tagName === 'article')!;
  expect(text(caseStudy)).toContain(work.caseStudy.overview);
  expect(text(caseStudy)).toContain('The repair team confirms any appointment.');
  expect(text(caseStudy)).toContain('A person checks each draft before publication.');
  const headings = main.filter((node) => node.tagName === 'h2').map((node) => text(node).trim());
  expect(headings).toEqual([
    'The challenge',
    'What we built',
    'Business impact',
    'Technical quality',
    'Make it easier for customers to find and contact you',
  ]);
  const impact = main.find((node) => attribute(node, 'id') === 'business-impact')!;
  expect(text(impact)).toContain('Client reported outcomes');
  expect(text(impact)).toContain(work.caseStudy.impact[0].text);
  const ads = main.find((node) => attribute(node, 'class') === 'ad-results')!;
  expect(text(ads)).toContain('3–9 December 2026');
  const adsMetrics = [...elements(ads)].filter((node) => node.tagName === 'dd').map(text);
  expect(adsMetrics).toEqual(['680', '48', '£36.43', '£0.76', '7.06%']);
  expect(text(ads)).toContain('The reported calls have yet to be verified as conversions.');
  expect(text(ads)).toContain('The client manages its Google Ads campaigns independently.');
  expect(text(ads)).toContain('cost per lead or customer acquisition savings');
  for (const fragment of ['project-overview', 'ask-appliance-brand', 'ask-appliance-automation']) {
    expect(main.some((node) => attribute(node, 'id') === fragment)).toBe(true);
  }
  const reels = main.find((node) => attribute(node, 'class') === 'case-reels')!;
  const reelImages = [...elements(reels)].filter((node) => node.tagName === 'img');
  expect(reelImages).toHaveLength(work.caseStudy.videos.length);
  for (const image of reelImages) {
    expect(attribute(image, 'alt')).toBeTruthy();
    expect((await request.get(attribute(image, 'src')!)).ok()).toBe(true);
  }
  const quality = main.find((node) => attribute(node, 'id') === 'technical-quality')!;
  const metricsDisclosure = [...elements(quality)].find((node) => node.tagName === 'details')!;
  expect(attribute(metricsDisclosure, 'open')).toBeUndefined();
  expect(text(metricsDisclosure)).toContain('Desktop lab metrics');
  const terms = [...elements(quality)].filter((node) => node.tagName === 'dt');
  const definition = (label: string) => {
    const term = terms.find((node) => text(node).trim() === label)!;
    return text([...elements(term.parentNode!)].find((node) => node.tagName === 'dd')!).trim();
  };
  for (const { label, value, maximum } of work.caseStudy.audit.scores) {
    expect(definition(label)).toBe(`${value} / ${maximum}`);
  }
  for (const [label, value] of work.caseStudy.audit.metrics) {
    expect(definition(label)).toBe(value);
  }
  expect(text(quality)).toContain('one desktop test');
  const links = main.filter((node) => node.tagName === 'a').map((node) => attribute(node, 'href'));
  expect(links).toEqual(
    expect.arrayContaining([
      work.caseStudy.audit.url,
      ...work.caseStudy.videos.map(({ url }) => url),
      booking.route,
      '/services/websites/',
      '/services/websites/london/',
      '/services/branding/',
      '/services/ai-automation/',
    ]),
  );
  const canonical = page.find((node) => attribute(node, 'rel') === 'canonical')!;
  const url = company.url + work.route;
  expect(attribute(canonical, 'href')).toBe(url);
  const meta = (key: string) =>
    attribute(
      page.find(
        (node) =>
          node.tagName === 'meta' &&
          (attribute(node, 'name') === key || attribute(node, 'property') === key),
      )!,
      'content',
    );
  expect(meta('description')).toBe(work.description);
  expect(meta('og:url')).toBe(url);
  expect(meta('og:image:alt')).toBe(work.caseStudy.shareImageAlt);
  expect(meta('twitter:image')).toBe(meta('og:image'));
  const socialImage = await request.get(new URL(meta('og:image')!).pathname);
  expect(socialImage.ok()).toBe(true);
  expect(socialImage.headers()['content-type']).toContain('image/jpeg');
  const graph = page
    .filter((node) => attribute(node, 'type') === 'application/ld+json')
    .flatMap((node) => JSON.parse(text(node))['@graph']);
  const caseStudies = graph.filter((node) => node['@id'] === url + '#case-study');
  expect(caseStudies).toHaveLength(1);
  const organization = graph.find(
    (node) => node['@type'] === 'Organization' && node['@id'] === company.url + '/#organization',
  );
  expect(organization).toBeDefined();
  expect(caseStudies[0]).toMatchObject({
    '@type': 'Article',
    headline: work.caseStudy.headline,
    author: { '@id': organization['@id'] },
    publisher: { '@id': organization['@id'] },
    image: meta('og:image'),
    mainEntityOfPage: { '@id': url + '#webpage' },
    citation: work.caseStudy.audit.url,
    about: { '@type': 'Organization', name: work.name, url: work.url },
  });
  expect(graph.find((node) => node['@type'] === 'WebPage').mainEntity['@id']).toBe(
    caseStudies[0]['@id'],
  );
});

test('case study navigation and scorecard remain accessible across screen widths', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  await page.goto(work.route);
  const qualityLink = page
    .getByRole('navigation', { name: 'On this page' })
    .getByRole('link', { name: 'Technical quality' });
  await qualityLink.press('Enter');
  await expect(page).toHaveURL(/#technical-quality$/);
  const report = page.getByRole('link', { name: 'View the original PageSpeed Insights report' });
  await expect(report).toHaveAttribute('href', work.caseStudy.audit.url);
  await page.locator('summary').filter({ hasText: 'Desktop lab metrics' }).press('Enter');
  await expect(page.getByText('Total Blocking Time')).toBeVisible();
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(report).toBeVisible();
    expect(
      (await new AxeBuilder({ page }).include('.client-case-study').analyze()).violations,
    ).toEqual([]);
  }
});

test('case study demos work by keyboard and keep sample messages on the page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(work.route);
  const coverage = page.locator('.repair-demo');
  await coverage.getByText('Prepare an enquiry', { exact: true }).press('Enter');
  await coverage.getByText('Preview the WhatsApp message', { exact: true }).press('Enter');
  await expect(coverage.getByText(/My washing machine won’t drain/)).toBeVisible();
  await expect(coverage.locator('a, form')).toHaveCount(0);
  await coverage.getByText('Check G1', { exact: true }).press('Enter');
  await expect(coverage.getByText(/G1 is outside/)).toBeVisible();
  await expect(coverage.getByText(/My washing machine won’t drain/)).toBeHidden();
  const workflow = page.getByRole('region', { name: 'From repair job to useful content' });
  await workflow.getByRole('button', { name: 'Play workflow' }).press('Enter');
  await workflow.getByRole('button', { name: 'Pause workflow' }).press('Space');
  await expect(workflow).toHaveAttribute('data-paused', '');
  await workflow.getByRole('button', { name: 'Resume workflow' }).press('Enter');
  await expect(workflow.getByRole('button', { name: 'Replay workflow' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(workflow.getByRole('button')).toBeHidden();
  await expect(workflow.getByText('Capture the job', { exact: true })).toBeVisible();
});

test('the article answer is available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/blog/does-your-app-need-to-work-offline/');
  await expect(page.locator('.article-summary p')).toContainText(
    'Your app needs offline support when',
  );
  await expect(page.locator('.article-heading .article-meta')).toContainText('2026');
  await context.close();
});
