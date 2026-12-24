import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { parse, serializeOuter, type DefaultTreeAdapterMap } from 'parse5';
import { locationAliases, locationFromSlug } from '../../src/content/locations';
import {
  serviceLocationAliases,
  serviceLocationFromPath,
  scotlandLinks,
  serviceLocationPages,
  servicePages,
} from '../../src/content/service-locations';
import { company } from '../../src/content/site';

const representatives = [
  '/services/websites/dundee/',
  '/services/branding/dundee/',
  '/services/mobile-apps/wolverhampton/',
  '/services/websites/london/',
  '/services/websites/perth/',
  '/services/mobile-apps/scotland/',
  '/services/ai-automation/stirling/',
  '/services/ai-automation/northern-ireland/',
  '/services/branding/edinburgh/',
  '/services/seo/london/',
  '/services/seo/leeds/',
] as const;

function* elements(
  node: DefaultTreeAdapterMap['node'],
): Generator<DefaultTreeAdapterMap['element']> {
  if ('tagName' in node) yield node;
  if ('childNodes' in node) for (const child of node.childNodes) yield* elements(child);
}
const attr = (node: DefaultTreeAdapterMap['element'], name: string) =>
  node.attrs.find((attribute) => attribute.name === name)?.value;
const hasClass = (node: DefaultTreeAdapterMap['element'], name: string) =>
  attr(node, 'class')?.split(' ').includes(name);
function text(node: DefaultTreeAdapterMap['node']): string {
  if ('value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(text).join('') : '';
}

function serviceContent(nodes: DefaultTreeAdapterMap['element'][]) {
  const main = nodes.find(({ tagName }) => tagName === 'main')!;
  return main.childNodes.flatMap((node) =>
    'tagName' in node &&
    !['header', 'script'].includes(node.tagName) &&
    !hasClass(node, 'breadcrumbs') &&
    !hasClass(node, 'service-area-links') &&
    !hasClass(node, 'service-areas') &&
    !hasClass(node, 'service-local-evidence')
      ? [serializeOuter(node)]
      : [],
  );
}

test('canonical service variants share the parent content in the initial HTML', async ({
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(
    Array.from(
      sitemap.matchAll(/<loc>(https:\/\/fintaxtech\.co\.uk\/services\/[^/]+\/[^/]+\/)<\/loc>/g),
      (match) => match[1],
    ).sort(),
  ).toEqual(serviceLocationPages.map(({ path }) => company.url + path).sort());

  for (const path of representatives) {
    const local = serviceLocationFromPath(path)!;
    const service = servicePages[local.service];
    const parent = await request.get(service.route);
    const response = await request.get(`${path}?utm_source=test`);
    expect(parent.status()).toBe(200);
    expect(response.status()).toBe(200);
    const page = [...elements(parse(await response.text()))];
    const general = [...elements(parse(await parent.text()))];
    const find = (name: string, value: string) => page.find((node) => attr(node, name) === value);
    const canonical = company.url + path;
    expect(page.filter(({ tagName }) => tagName === 'h1').map(text)).toEqual([local.heading]);
    const title = `${local.searchTitle} | FinTaxTech`;
    expect(text(page.find(({ tagName }) => tagName === 'title')!)).toBe(title);
    expect(attr(find('property', 'og:title')!, 'content')).toBe(title);
    expect(attr(find('name', 'twitter:title')!, 'content')).toBe(title);
    expect(attr(find('name', 'description')!, 'content')).toBe(local.description);
    expect(attr(find('rel', 'canonical')!, 'href')).toBe(canonical);
    expect(attr(find('property', 'og:url')!, 'content')).toBe(canonical);
    expect(find('name', 'robots')).toBeUndefined();
    expect(sitemap).toContain(`<loc>${canonical}</loc>`);
    if (local.evidence) {
      expect(text(find('id', 'service-local-evidence')!)).toBe(local.evidence.title);
    }
    expect(text(page.find((node) => hasClass(node, 'lead'))!)).toBe(
      text(general.find((node) => hasClass(node, 'lead'))!),
    );
    expect(text(page.find((node) => hasClass(node, 'service-region'))!).trim()).toBe(local.intro);
    const shared = serviceContent(general);
    expect(shared.length).toBeGreaterThan(2);
    expect(serviceContent(page), path).toEqual(shared);

    const main = page.find(({ tagName }) => tagName === 'main')!;
    const links = [...elements(main)].filter(({ tagName }) => tagName === 'a');
    expect(
      links
        .filter((node) => hasClass(node, 'primary'))
        .map((node) => [text(node), attr(node, 'href')]),
    ).toEqual([
      ['Discuss Your Requirements', '/book/'],
      ['Discuss Your Requirements', '/book/'],
    ]);
    expect(links.some((node) => attr(node, 'href') === service.route)).toBe(true);
    expect(links.some((node) => attr(node, 'href') === '/contact/')).toBe(true);
    expect(links.some((node) => attr(node, 'href') === `/locations/${local.location.slug}/`)).toBe(
      true,
    );
    const graph = JSON.parse(text(find('type', 'application/ld+json')!))['@graph'];
    expect(graph[0].address.addressLocality).toBe('Dundee');
    expect(graph.filter((node) => node['@type'] === 'Service')).toEqual([
      expect.objectContaining({
        name: service.name,
        provider: { '@id': graph[0]['@id'] },
        url: canonical,
        areaServed: { '@type': local.location.areaType, name: local.location.name },
      }),
    ]);
  }
});

test('Scotland app development has product evidence and links from both parent pages', async ({
  request,
}) => {
  const path = '/services/mobile-apps/scotland/';
  const response = await request.get(path, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  const page = [...elements(parse(await response.text()))];
  const evidence = page.find((node) => hasClass(node, 'service-local-evidence'))!;
  expect(text(evidence)).toContain('Metoni and Safos are products FinTaxTech built and published.');
  expect(
    [...elements(evidence)]
      .filter(({ tagName }) => tagName === 'a')
      .map((node) => attr(node, 'href')),
  ).toEqual([
    '/metoni/',
    '/safos/',
    '/estimate/mobile/',
    '/blog/why-mobile-app-quotes-vary/',
    '/blog/how-to-choose-an-app-development-agency/',
  ]);
  const local = serviceLocationFromPath(path)!;
  for (const { question, answer } of local.evidence!.questions!) {
    expect(text(evidence)).toContain(question);
    expect(text(evidence)).toContain(answer);
  }
  const graph = JSON.parse(
    text(page.find((node) => attr(node, 'type') === 'application/ld+json')!),
  )['@graph'];
  expect(graph.find((node) => node['@type'] === 'WebPage').mentions).toEqual([
    { '@id': company.url + '/metoni/#webpage' },
    { '@id': company.url + '/safos/#webpage' },
  ]);
  for (const parent of ['/services/mobile-apps/', '/locations/scotland/']) {
    const html = await (await request.get(parent)).text();
    const link = [...elements(parse(html))].find(
      (node) =>
        node.tagName === 'a' && text(node).trim() === 'Explore mobile app development in Scotland',
    );
    expect(attr(link!, 'href')).toBe(path);
  }
  for (const route of [
    '/metoni/',
    '/safos/',
    '/blog/why-mobile-app-quotes-vary/',
    '/blog/how-to-choose-an-app-development-agency/',
    '/blog/mobile-app-requirements-checklist/',
  ]) {
    const linked = [...elements(parse(await (await request.get(route)).text()))];
    expect(linked.some((node) => node.tagName === 'a' && attr(node, 'href') === path), route).toBe(true);
  }
});

test('the three priority local services publish useful answers and linked evidence', async ({
  request,
}) => {
  for (const [path, guide, estimate, references] of [
    ['/services/websites/dundee/', '/blog/small-business-website-quotes-vary/', '/estimate/website/', ['/work/client-01/']],
    ['/services/branding/dundee/', '/blog/how-to-write-a-logo-design-brief/', '/estimate/branding/', ['/work/client-01/']],
    ['/services/mobile-apps/wolverhampton/', '/blog/how-to-choose-an-app-development-agency/', '/estimate/mobile/', ['/metoni/', '/safos/']],
  ] as const) {
    const local = serviceLocationFromPath(path)!;
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(200);
    const page = [...elements(parse(await response.text()))];
    const evidence = page.find((node) => hasClass(node, 'service-local-evidence'))!;
    expect(text(evidence)).toContain(local.evidence!.paragraphs[0]);
    for (const { question, answer } of local.evidence!.questions!) {
      expect(text(evidence)).toContain(question);
      expect(text(evidence)).toContain(answer);
    }
    expect([...elements(evidence)].some((node) => attr(node, 'href') === estimate)).toBe(true);
    const graph = JSON.parse(
      text(page.find((node) => attr(node, 'type') === 'application/ld+json')!),
    )['@graph'];
    expect(graph.find((node) => node['@type'] === 'WebPage').mentions).toEqual(
      references.map((route) => ({ '@id': company.url + route + '#webpage' })),
    );
    for (const source of ['/services/', guide, `/locations/${local.location.slug}/`]) {
      const incoming = [...elements(parse(await (await request.get(source)).text()))];
      expect(incoming.some((node) => node.tagName === 'a' && attr(node, 'href') === path), source).toBe(true);
    }
  }
});

test('every main service page links to its Scotland page', async ({ request }) => {
  for (const { href, label } of Object.values(scotlandLinks)) {
    const parent = href.replace(/scotland\/$/, '');
    const html = await (await request.get(parent)).text();
    const link = [...elements(parse(html))].find(
      (node) => node.tagName === 'a' && text(node).trim() === label,
    );
    expect(attr(link!, 'href'), parent).toBe(href);
  }
});

test('location links and aliases use canonical paths in the initial HTML', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const slug of ['dundee', 'london', 'scotland', 'northern-ireland']) {
    const location = locationFromSlug(slug)!;
    const response = await request.get(`/locations/${slug}/`);
    expect(response.status()).toBe(200);
    const page = [...elements(parse(await response.text()))];
    const list = page.find((node) => hasClass(node, 'location-services'))!;
    expect(
      [...elements(list)]
        .filter(({ tagName }) => tagName === 'a')
        .map((node) => attr(node, 'href')),
    ).toEqual(
      serviceLocationPages.filter((page) => page.location === location).map(({ path }) => path),
    );
  }

  const aliases = [
    ...serviceLocationAliases,
    ...locationAliases.map(({ slug, location }) => ({
      path: `/locations/${slug}/`,
      destination: `/locations/${location.slug}/`,
    })),
  ];
  for (const { path, destination } of aliases) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const page = [...elements(parse(await response.text()))];
    const find = (name: string, value: string) => page.find((node) => attr(node, name) === value)!;
    expect(attr(find('name', 'robots'), 'content')).toBe('noindex,follow');
    expect(attr(find('rel', 'canonical'), 'href')).toBe(company.url + destination);
    expect(attr(find('http-equiv', 'refresh'), 'content')).toBe(`0; url=${destination}`);
    expect(attr(find('id', 'location-alias-redirect'), 'href')).toBe(destination);
    expect(sitemap).not.toContain(`<loc>${company.url}${path}</loc>`);
  }

  for (const path of [
    '/services/custom-software/dundee/',
    '/services/websites/unknown/',
    '/services/prompt-services/dundee/',
  ]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

for (const width of [320, 768, 1440]) {
  test(`service location layout, keyboard and interactions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route(company.bookingURL, (route) => route.fulfill({ body: '' }));

    for (const path of representatives) {
      const local = serviceLocationFromPath(path)!;
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(local.heading);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      expect((await new AxeBuilder({ page }).include('main').analyze()).violations).toEqual([]);
      const summary = page.locator('main summary').first();
      await summary.press('Enter');
      await expect(summary.locator('..')).toHaveAttribute('open', '');
      if (local.service === 'ai-automation') {
        const tabs = page.getByRole('tablist').getByRole('tab');
        await tabs.first().press('ArrowRight');
        await expect(tabs.nth(1)).toBeFocused();
        await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
      }
      await page.getByRole('link', { name: 'Discuss Your Requirements' }).first().press('Enter');
      await expect(page).toHaveURL('/book/');
    }
  });
}
