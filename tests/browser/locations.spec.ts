import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parse, serializeOuter, type DefaultTreeAdapterMap } from 'parse5';
import { locations, locationStartURL } from '../../src/content/locations';
import { searchMetadata } from '../../src/content/search-metadata';
import { selectorCopy, ui } from '../../src/content/site';

function* elements(
  node: DefaultTreeAdapterMap['node'],
): Generator<DefaultTreeAdapterMap['element']> {
  if ('tagName' in node) yield node;
  if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
}

const attr = (node: DefaultTreeAdapterMap['element'], name: string) =>
  node.attrs.find((attribute) => attribute.name === name)?.value;

const sharedSections = (html: string) => {
  const main = [...elements(parse(html))].find((node) => node.tagName === 'main')!;
  // Local discovery links on the canonical homepage are outside the shared service copy.
  for (const node of elements(main)) {
    node.childNodes = node.childNodes.filter(
      (child) => !('tagName' in child && attr(child, 'data-home-local-discovery') !== undefined),
    );
  }
  return main.childNodes.flatMap((node) =>
    'tagName' in node &&
    node.tagName === 'section' &&
    attr(node, 'id') !== 'location-context' &&
    !attr(node, 'class')?.split(' ').includes('hero-with-demo')
      ? [serializeOuter(node)]
      : [],
  );
};

test('all location pages share the homepage sections in the initial HTML', async ({ request }) => {
  const [homepage, llms, sitemap] = await Promise.all(
    ['/', '/llms.txt', '/sitemap.xml'].map(async (path) => {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      return response.text();
    }),
  );
  const expected = sharedSections(homepage);
  expect(expected.length).toBeGreaterThan(0);
  const about = await (await request.get('/about/')).text();
  for (const location of locations) {
    const path = `/locations/${location.slug}/`;
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html).not.toContain('http-equiv="refresh"');
    expect(sharedSections(html), path).toEqual(expected);

    const document = [...elements(parse(html))];
    const findByAttribute = (name: string, value: string) =>
      document.find((node) => attr(node, name) === value);
    const headings = document.filter((node) => node.tagName === 'h1');
    expect(headings, path).toHaveLength(1);
    expect(serializeOuter(headings[0])).toContain(location.heading);
    expect(findByAttribute('data-hero-demo', '')).toBeDefined();
    expect(attr(findByAttribute('rel', 'canonical')!, 'href')).toBe(location.canonical);
    expect(attr(findByAttribute('property', 'og:url')!, 'content')).toBe(location.canonical);
    expect(attr(findByAttribute('property', 'og:description')!, 'content')).toBe(
      searchMetadata[path]?.description ?? location.description,
    );
    const robots = findByAttribute('name', 'robots');
    if (location.indexable) expect(robots).toBeUndefined();
    else expect(attr(robots!, 'content')).toBe('noindex,follow');
    const local = findByAttribute('id', 'location-context')!;
    const content = serializeOuter(local);
    for (const copy of [
      location.sectionTitle,
      location.intro,
      location.availability,
      location.faqTitle,
      ...location.paragraphs,
      ...location.faqs.flat(),
    ])
      expect(content).toContain(copy);
    const start = [...elements(local)].find(
      (node) => node.tagName === 'a' && attr(node, 'href') === locationStartURL(location),
    );
    expect(start && serializeOuter(start)).toContain(ui.start);
    const graph = findByAttribute('type', 'application/ld+json')!.childNodes[0];
    expect(
      JSON.parse('value' in graph ? graph.value : '')['@graph'].find(
        (node: { '@type': string }) => node['@type'] === 'Service',
      ).areaServed.name,
    ).toBe(location.name);
    expect(about).toContain(`href="${path}"`);
    expect(llms.includes(`[${location.name}](${location.canonical})`)).toBe(location.indexable);
    expect(sitemap.includes(`<loc>${location.canonical}</loc>`)).toBe(location.indexable);
  }
  expect(sitemap).not.toContain('location=');
});

test('approved location personalises start without changing its canonical or accepting raw values', async ({
  page,
}) => {
  for (const location of locations) {
    await page.goto(`/start/?location=${location.slug}`);
    await expect(page.locator('h1')).toHaveText(location.welcomeHeading);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      'https://fintaxtech.co.uk/start/',
    );
    // The ordinary service selector still enters the questionnaire.
    await page.locator('#start-choose .service-card').first().click();
    await expect(page).toHaveURL(/\/enquiry\/\?service=branding/);
  }
  for (const value of ['unknown', '__proto__', '<img src=x onerror=alert(1)>']) {
    await page.goto(`/start/?location=${encodeURIComponent(value)}`);
    await expect(page.locator('h1')).toHaveText(selectorCopy.title);
    await expect(page.locator('main')).not.toContainText(value);
  }
  await page.goto('/start/');
  await expect(page.locator('h1')).toHaveText(selectorCopy.title);
});

for (const theme of ['light', 'dark']) {
  test(`location pages remain accessible and responsive in ${theme} with reduced motion`, async ({
    page,
  }, info) => {
    await page.addInitScript((theme) => {
      localStorage.setItem('ftt:theme', theme);
      localStorage.setItem('ftt:consent', 'rejected');
    }, theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const slug of ['dundee', 'london', 'scotland']) {
        await page.goto(`/locations/${slug}/`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        await expect(page.locator('.hero h1')).toHaveAccessibleName(
          locations.find((location) => location.slug === slug)!.heading,
        );
        const demo = page.locator('[data-hero-demo]');
        await expect(demo.getByRole('tab')).toHaveCount(4);
        await expect(demo.getByRole('button', { name: 'Pause demonstration' })).toHaveCount(0);
        expect(await demo.getAttribute('data-playback')).toBeNull();
        const summary = page.locator('#location-context summary').first();
        await summary.focus();
        await page.keyboard.press('Enter');
        await expect(summary.locator('..')).toHaveAttribute('open', '');
        await page.screenshot({
          path: info.outputPath(`${slug}-${width}-${theme}.png`),
          fullPage: true,
        });
      }
    }
  });
}
