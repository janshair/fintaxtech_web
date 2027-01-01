import { expect, test } from '@playwright/test';
import { booking } from '../../src/content/site';
import AxeBuilder from '@axe-core/playwright';
import { parse, type DefaultTreeAdapterMap } from 'parse5';

const overview = '/services/';
const headlines = [
  'Mobile App Development',
  'Website Development',
  'Software Automation',
  'Custom Software & Integrations',
  'Branding & Graphic Design',
  'SEO, AEO & GEO',
];
const destinationGroups = [
  ['/services/mobile-apps/', '/services/mobile-apps/wolverhampton/', '/metoni/', '/safos/'],
  [
    '/services/websites/',
    '/services/websites/dundee/',
    '/services/websites/scotland/',
    '/work/client-01/',
  ],
  [
    '/services/ai-automation/',
    '/work/client-01/#ask-appliance-automation',
    '/services/ai-automation/#ai-practice-heading',
  ],
  [
    '/services/custom-software/',
    '/services/ai-automation/#automation-capabilities',
    '/safos/',
  ],
  ['/services/branding/', '/services/branding/dundee/', '/work/client-01/#ask-appliance-brand'],
  ['/services/seo/', '/pricing/#seo', '/work/client-01/'],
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

function attr(node: DefaultTreeAdapterMap['element'], name: string) {
  return node.attrs.find((attribute) => attribute.name === name)?.value;
}

test('services overview publishes the ordered offerings, evidence and metadata in the initial HTML', async ({
  request,
}) => {
  const response = await request.get(overview);
  expect(response.ok()).toBe(true);
  const page = [...elements(parse(await response.text()))];
  const main = page.find(({ tagName }) => tagName === 'main')!;
  const content = [...elements(main)];
  const mainText = text(main).replace(/\s+/g, ' ');

  expect(content.filter(({ tagName }) => tagName === 'h1').map(text)).toEqual([
    'Technology and Design Solutions for Your Business.',
  ]);
  expect(mainText).toContain(
    'From mobile applications and custom software to websites, automation and branding, FinTaxTech helps businesses develop practical digital solutions tailored to their requirements.',
  );
  expect(content.filter(({ tagName }) => tagName === 'h2').map(text)).toEqual(headlines);
  expect(mainText).not.toMatch(/\b(?:pricing|payments?|deposits?|budgets?)\b/i);

  const cards = content.filter(({ tagName }) => tagName === 'article');
  expect(cards).toHaveLength(headlines.length);
  const links = (nodes: DefaultTreeAdapterMap['element'][]) =>
    nodes.filter(({ tagName }) => tagName === 'a').map((link) => attr(link, 'href'));
  for (const [index, card] of cards.entries()) {
    expect(links([...elements(card)])).toEqual(destinationGroups[index]);
  }
  expect(text(cards[0])).toContain('FinTaxTech products');
  expect(text(cards[1])).toContain('Client project');
  expect(text(cards[2])).toContain(
    'Enquiry routing, document processing and system integrations.',
  );
  expect(text(cards[2])).toContain('Illustrative workflows');
  expect(text(cards[3])).not.toContain('Client project');
  expect(text(cards[3])).toContain('Financial technology (fintech) in the UK');
  expect(text(cards[3])).toContain('Safos, our published invoice and receipt app');
  expect(text(cards[4])).toContain('Client project');

  const primary = content.filter(
    (node) => node.tagName === 'a' && attr(node, 'class')?.split(' ').includes('primary'),
  );
  expect(primary.map((link) => [text(link), attr(link, 'href')])).toEqual([
    [booking.label, '/book/'],
  ]);
  expect(links(content)).toContain('/contact/');

  const canonical = 'https://fintaxtech.co.uk/services/';
  expect(
    attr(
      page.find((node) => attr(node, 'rel') === 'canonical')!,
      'href',
    ),
  ).toBe(canonical);
  expect(page.some((node) => attr(node, 'name') === 'robots')).toBe(false);
  expect(text(page.find(({ tagName }) => tagName === 'title')!)).toBe(
    'Technology & Design Services in the UK | FinTaxTech',
  );
  expect(
    attr(
      page.find((node) => attr(node, 'name') === 'description')!,
      'content',
    ),
  ).toContain('custom software, integrations, branding and SEO');
  const graph = page
    .filter((node) => attr(node, 'type') === 'application/ld+json')
    .flatMap((node) => JSON.parse(text(node))['@graph']);
  expect(graph.find((node) => node['@type'] === 'WebPage')).toMatchObject({ url: canonical });
  expect(graph.some((node) => [node['@type']].flat().includes('FAQPage'))).toBe(false);

  for (const destination of [...new Set(destinationGroups.flat()), '/book/', '/contact/']) {
    const [path, fragment] = destination.split('#');
    const target = await request.get(path);
    expect(target.ok(), destination).toBe(true);
    if (fragment) {
      expect(
        [...elements(parse(await target.text()))].some((node) => attr(node, 'id') === fragment),
        destination,
      ).toBe(true);
    }
  }

  const images = cards.flatMap((card) =>
    [...elements(card)].filter(({ tagName }) => tagName === 'img'),
  );
  expect(images).toHaveLength(3);
  for (const image of images) {
    expect(attr(image, 'alt')).toBeTruthy();
    expect((await request.get(attr(image, 'src')!)).headers()['content-type']).toMatch(
      /^image\/webp/,
    );
  }
});

for (const width of [320, 768, 1440]) {
  test(`services overview fits ${width}px and supports keyboard access`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.setViewportSize({ width, height: 950 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(overview);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 2 })).toHaveText(headlines);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
      expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
    }

    const software = main.getByRole('article', { name: 'Custom Software & Integrations' });
    const integrations = software.getByRole('link', { name: 'Explore business integrations' });
    await integrations.focus();
    await expect(integrations).toBeFocused();
    await integrations.press('Enter');
    await expect(page).toHaveURL('/services/ai-automation/#automation-capabilities');

    await page.goto(overview);
    await main.getByRole('link', { name: 'Contact us' }).press('Enter');
    await expect(page).toHaveURL('/contact/');

    await page.goto(overview);
    await main.getByRole('link', { name: booking.label }).press('Enter');
    await expect(page).toHaveURL('/book/');
  });
}
