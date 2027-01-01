import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { priceLabel, pricingGroups, startingLabel } from '../../src/content/pricing';
import { automationService } from '../../src/content/services';
import { booking, company } from '../../src/content/site';
import { featuredWork } from '../../src/content/work';

const headline = 'AI and Software Automation for UK Businesses';
const examples = [
  'Publishing repair stories from job records',
  'Get new enquiries to the right team',
  'Capture key details from documents',
  'Keep booking and customer records in sync',
];

function* elements(
  node: DefaultTreeAdapterMap['node'],
): Generator<DefaultTreeAdapterMap['element']> {
  if ('tagName' in node) yield node;
  if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
}

function text(node: DefaultTreeAdapterMap['node']): string {
  if ('value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(text).join('') : '';
}

const attr = (node: DefaultTreeAdapterMap['element'], name: string) =>
  node.attrs.find((attribute) => attribute.name === name)?.value;

test('Software automation examples, evidence and SEO are in the initial HTML', async ({ request }) => {
  const response = await request.get(automationService.route, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const document = [...elements(parse(await response.text()))];
  const byTag = (tag: string) => document.find((node) => node.tagName === tag)!;
  const description = document.find((node) => attr(node, 'name') === 'description')!;
  const canonical = document.find((node) => attr(node, 'rel') === 'canonical')!;
  const url = company.url + automationService.route;
  expect(text(byTag('title'))).toBe(automationService.seoTitle);
  expect(text(byTag('title'))).toBe('AI Agents & Automation for UK Businesses | FinTaxTech');
  expect(attr(description, 'content')).toBe(automationService.description);
  expect(attr(description, 'content')).toContain(automationService.tagline);
  expect(attr(canonical, 'href')).toBe(url);
  expect(document.some((node) => attr(node, 'name') === 'robots')).toBe(false);

  const main = byTag('main');
  const content = [...elements(main)];
  expect(content.filter((node) => node.tagName === 'h1').map(text)).toEqual([headline]);
  const group = pricingGroups.find(({ id }) => id === 'ai-automation')!;
  expect(content.filter((node) => node.tagName === 'h3').map((node) => text(node).trim())).toEqual([
    ...group.packages.map(({ name }) => name),
    ...examples,
    'Enquiry Management',
    'Document Processing',
    'Business Integrations',
    'Reporting and Administration',
  ]);
  const body = text(main).replace(/\s+/g, ' ');
  expect(text(content.find((node) => attr(node, 'class') === 'tagline')!)).toBe(
    automationService.tagline,
  );
  expect(body).toContain('AI-generated outputs can contain errors.');
  expect(body).toContain(automationService.intro);
  expect(body).not.toMatch(
    /\b(?:pricing|deposits?|budgets?|payment schedules?|full payment|detailed brief)\b/i,
  );
  // Prices come from the packages page's catalogue, so the two pages cannot disagree.
  expect(body).toContain(startingLabel(group));
  for (const pkg of group.packages) expect(body).toContain(priceLabel(pkg));

  const tablist = content.find((node) => attr(node, 'role') === 'tablist')!;
  expect(attr(tablist, 'hidden')).toBe('');
  const panels = content.filter((node) => attr(node, 'class') === 'practice-panel');
  expect(panels).toHaveLength(examples.length);
  for (const [index, panel] of panels.entries()) {
    expect(attr(panel, 'hidden')).toBeUndefined();
    expect(text(panel)).toContain(examples[index]);
    const parts = [...elements(panel)];
    const workflow = [...elements(parts.find((node) => node.tagName === 'ol')!)];
    expect(workflow.filter((node) => node.tagName === 'strong').map(text)).toEqual([
      'Input',
      'Processing',
      'Human review',
      'Output',
    ]);
  }
  expect(text(panels[0])).toContain('Delivered client project');
  expect(text(panels[0])).toContain('AI-assisted workflow');
  for (const panel of panels.slice(1)) expect(text(panel)).toContain('Illustrative workflow');
  expect(body).not.toMatch(/Internal workflow|Reusable skills|AI-assisted software development/i);
  const image = [...elements(panels[0])].find((node) => node.tagName === 'img')!;
  expect(attr(image, 'alt')).toBe(featuredWork.automation.outputAlt);
  expect((await request.get(attr(image, 'src')!)).ok()).toBe(true);

  const links = content.filter((node) => node.tagName === 'a');
  // The top of the page, the quote form and the closing section each offer a booking.
  expect(
    links
      .filter((node) => text(node).trim() === booking.label)
      .map((node) => attr(node, 'href')),
  ).toEqual([booking.route, booking.route, booking.route]);
  const hrefs = links.map((node) => attr(node, 'href'));
  const caseStudy = `${featuredWork.route}#ask-appliance-automation`;
  for (const route of [
    booking.route,
    '/contact/',
    '/ai-content-policy/',
    caseStudy,
    '/blog/how-to-review-ai-assisted-content/',
    '/blog/ai-agents-chatbots-or-automations/',
    '/blog/how-much-does-an-ai-agent-cost/',
  ]) {
    expect(hrefs).toContain(route);
    expect((await request.get(route)).ok()).toBe(true);
  }
  expect(hrefs).toContain(featuredWork.automation.articleURL);
  expect(await (await request.get(featuredWork.route)).text()).toContain(
    'id="ask-appliance-automation"',
  );

  const schema = document.find((node) => attr(node, 'type') === 'application/ld+json')!;
  const graph: { '@type': string | string[]; '@id': string }[] = JSON.parse(text(schema))['@graph'];
  expect(graph.some((node) => [node['@type']].flat().includes('FAQPage'))).toBe(false);
  expect(graph.find((node) => node['@type'] === 'Service')).toMatchObject({
    '@id': url + '#service',
    name: 'Software Automation',
    alternateName: 'AI Automation',
    description: automationService.description,
    url,
  });
});

test('practice tabs support keyboard selection and stay still with reduced motion', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(automationService.route);
  const tabs = page.getByRole('tablist', { name: 'Business automation examples' }).getByRole('tab');
  await expect(tabs).toHaveCount(4);
  await tabs.first().press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await tabs.nth(1).press('End');
  await expect(tabs.last()).toBeFocused();
  await tabs.last().press('Home');
  await expect(tabs.first()).toBeFocused();
  await tabs.first().press('ArrowLeft');
  await expect(tabs.last()).toBeFocused();
  const panel = page.getByRole('tabpanel', { name: 'System integrations' });
  await expect(page.getByRole('tabpanel')).toHaveCount(1);
  await expect(panel.getByRole('heading', { name: examples[3] })).toBeVisible();
  expect(await panel.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0);
  await tabs.last().press('Tab');
  await expect(panel).toBeFocused();
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`automation service layout and keyboard links at ${width}px`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(automationService.route);
    const tabs = page.getByRole('tablist', { name: 'Business automation examples' }).getByRole('tab');
    await expect(tabs).toHaveCount(4);
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      for (const [index, tab] of (await tabs.all()).entries()) {
        await tab.click();
        await expect(
          page.getByRole('tabpanel').getByRole('heading', { name: examples[index] }),
        ).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
        expect(
          (await new AxeBuilder({ page }).include('[data-ai-practice]').analyze()).violations,
        ).toEqual([]);
      }
    }
    const faq = page
      .locator('summary')
      .filter({ hasText: 'Can you connect the tools we already use?' });
    await faq.press('Enter');
    await expect(faq).toBeFocused();
    await expect(faq.locator('..')).toHaveAttribute('open', '');
    const cta = page.getByRole('link', { name: booking.label }).first();
    await cta.press('Enter');
    await expect(page).toHaveURL(booking.route);
  });
}
