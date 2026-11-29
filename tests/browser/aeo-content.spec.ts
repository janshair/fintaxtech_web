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
      ['websites', 'Is website copy included?', 'approved Website Content File'],
      ['mobile-apps', 'Can my app work without an internet connection?', 'synchronisation'],
      ['ai-automation', 'Will a person still need to review the results?', 'exception handling'],
    ];
    for (const [service, question, answer] of examples) {
      await page.goto(`/services/${service}/`);
      const summary = page.locator('summary').filter({ hasText: question });
      await summary.focus();
      await page.keyboard.press('Enter');
      const details = summary.locator('..');
      await expect(details).toHaveAttribute('open', '');
      await expect(details.locator('p')).toBeVisible();
      await expect(details).toContainText(answer);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
    await page.getByRole('link', { name: 'How project scope and pricing are agreed' }).click();
    await expect(
      page.getByRole('heading', { name: 'What determines the price of AI automation?' }),
    ).toBeVisible();
    await expect(page.locator('main')).toContainText('do not commission work');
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
  const headings = main.filter((node) => node.tagName === 'h2').map((node) => text(node).trim());
  expect(headings).toEqual([
    'Project overview',
    'The challenge',
    'Our approach',
    'Business impact',
    'Technical quality',
    'Make it easier for customers to find and contact you',
  ]);
  const impact = main.find((node) => attribute(node, 'id') === 'business-impact')!;
  expect(text(impact)).toContain('Client reported');
  expect(text(impact)).toContain(work.caseStudy.impact[0].text);
  const quality = main.find((node) => attribute(node, 'id') === 'technical-quality')!;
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
      '/services/branding/',
      '/services/ai-automation/',
    ]),
  );
  const canonical = page.find((node) => attribute(node, 'rel') === 'canonical')!;
  expect(attribute(canonical, 'href')).toBe(company.url + work.route);
  const graph = page
    .filter((node) => attribute(node, 'type') === 'application/ld+json')
    .flatMap((node) => JSON.parse(text(node))['@graph']);
  const caseStudies = graph.filter((node) => node['@type'] === 'CreativeWork');
  expect(caseStudies).toHaveLength(1);
  expect(caseStudies[0]).toMatchObject({
    '@id': company.url + work.route + '#case-study',
    citation: work.caseStudy.audit.url,
    about: { name: work.name, url: work.url },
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

test('the article answer is available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/blog/does-your-app-need-to-work-offline/');
  await expect(page.locator('.article-body > p').first()).toContainText(
    'Your app needs offline support when',
  );
  await expect(page.locator('.article-meta')).toContainText('2026');
  await context.close();
});
