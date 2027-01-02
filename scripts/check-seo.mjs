import { parse } from 'parse5';
import { readFile, readdir, stat, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { join } from 'node:path';
const origin = 'https://fintaxtech.co.uk';
const redirectDestinations = {
  '/website/motion/templates/barber-01/': '/templates/website/motion/barber-01/',
  '/templates/website/placeholder/placeholder-10/':
    '/templates/website/placeholder/placeholder-11/',
  '/privacy.html': '/privacy/',
  '/portfolio.html': '/work/',
  '/showcase/': '/work/',
  '/showcase/garage/': '/work/garage/',
  '/showcase/plumbing/': '/work/plumbing/',
  '/selected-work/': '/work/',
  '/services.html': '/services/',
  '/contact.html': '/start/',
  '/services/prompt-services/': '/services/ai-automation/',
  '/blog/ai-tool-ownership-handover-and-documentation/':
    '/blog/who-owns-an-ai-tool-after-it-is-built/',
  '/blog/making-tax-digital-receipts-and-invoices/':
    '/blog/making-tax-digital-paperwork-receipts-invoices/',
};
async function files(dir) {
  return (
    await Promise.all(
      (await readdir(dir, { withFileTypes: true })).map((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
      ),
    )
  ).flat();
}
function elements(node, tag, includeTemplates = false) {
  return [
    ...(node.tagName === tag ? [node] : []),
    ...(node.childNodes ?? []).flatMap((n) => elements(n, tag, includeTemplates)),
    ...(includeTemplates && node.content ? elements(node.content, tag, true) : []),
  ];
}
function attr(node, name) {
  return node.attrs?.find((a) => a.name === name)?.value;
}
function text(node) {
  return node.value ?? (node.childNodes ?? []).map(text).join('');
}
const rows = [];
const docs = new Map();
let imageCount = 0;
for (const file of (await files('dist')).filter((f) => f.endsWith('.html'))) {
  const path = file.slice(4).replace(/index\.html$/, '');
  const html = await readFile(file, 'utf8');
  const doc = parse(html, { scriptingEnabled: false });
  docs.set(path, doc);
  const meta = (name) =>
    elements(doc, 'meta')
      .filter((n) => attr(n, 'name') === name || attr(n, 'property') === name)
      .map((n) => attr(n, 'content'));
  const canonical = elements(doc, 'link')
    .filter((n) => attr(n, 'rel') === 'canonical')
    .map((n) => attr(n, 'href'));
  const titles = elements(doc, 'title').map(text);
  const noindex = meta('robots').some((x) => x.includes('noindex'));
  const locationAlias = elements(doc, 'a').find((n) => attr(n, 'id') === 'location-alias-redirect');
  const aliasDestination = locationAlias && attr(locationAlias, 'href');
  assert.equal(titles.length, 1, path);
  assert(titles[0].length > 10, path);
  assert.equal(meta('description').length, 1, path);
  assert(meta('description')[0].length > 20, path);
  assert.equal(elements(doc, 'h1').length, 1, path);
  assert.equal(attr(elements(doc, 'html')[0], 'lang'), 'en', path);
  assert.deepEqual(
    canonical,
    [origin + (aliasDestination ?? redirectDestinations[path] ?? path)],
    path,
  );
  if (path.startsWith('/client/')) assert.deepEqual(meta('robots'), ['noindex,nofollow'], path);
  if (redirectDestinations[path]) assert(noindex, `${path}: Redirect must remain noindex`);
  if (aliasDestination || redirectDestinations[path]) {
    const refresh = elements(doc, 'meta').filter((node) => attr(node, 'http-equiv') === 'refresh');
    assert.deepEqual(
      refresh.map((node) => attr(node, 'content')),
      [`0; url=${aliasDestination ?? redirectDestinations[path]}`],
      path,
    );
  }
  if (locationAlias) {
    assert.deepEqual(meta('robots'), ['noindex,follow'], path);
    assert.match(aliasDestination, /^\/(?:locations|services\/[^/]+)\/[^/]+\/$/, path);
    assert.equal(
      path.split('/').slice(0, -2).join('/'),
      aliasDestination.split('/').slice(0, -2).join('/'),
      path,
    );
    assert.notEqual(path, aliasDestination);
  }
  for (const name of [
    'og:title',
    'og:description',
    'og:type',
    'og:url',
    'og:image',
    'og:image:alt',
    'twitter:card',
    'twitter:title',
    'twitter:description',
    'twitter:image',
    'twitter:image:alt',
    'viewport',
  ])
    assert.equal(meta(name).length, 1, `${path}: ${name}`);
  assert.equal(meta('og:url')[0], canonical[0]);
  assert.equal(meta('og:title')[0], titles[0]);
  if (/^\/templates\/website\/motion\/[^/]+-\d+\/$/.test(path)) {
    assert.equal(noindex, false, path);
    assert(titles[0].length < 60, path);
    assert.match(titles[0], / Website Template, Animated \| FinTaxTech$/);
  }
  const socialImage = new URL(meta('og:image')[0]);
  assert.equal(socialImage.origin, origin);
  assert((await stat(join('dist', decodeURIComponent(socialImage.pathname)))).isFile());
  assert.equal(meta('twitter:image')[0], socialImage.href);
  assert(Number(meta('og:image:width')[0]) > 0 && Number(meta('og:image:height')[0]) > 0);
  const graph = elements(doc, 'script')
    .filter((n) => attr(n, 'type') === 'application/ld+json')
    .flatMap((n) => JSON.parse(text(n))['@graph']);
  const org = graph.find((n) => n['@type'] === 'Organization');
  assert.equal(org.sameAs.length, 8, path);
  assert.equal(new Set(org.sameAs).size, org.sameAs.length, path);
  assert.equal(org.identifier.value, 'SC807896', path);
  assert.equal(org.identifier.propertyID, 'Companies House', path);
  assert.equal(
    org.identifier.url,
    'https://find-and-update.company-information.service.gov.uk/company/SC807896',
    path,
  );
  assert(org.sameAs.includes(org.identifier.url), path);
  assert(org.description.includes('Dundee, Scotland'), path);
  assert(org.description.includes('engineering-led technology company'), path);
  assert(org.description.includes("We don't provide accounting, tax or payroll services."), path);
  if (/^\/templates\/website\/(3d|motion)\//.test(path)) {
    assert(!noindex, path);
    const links = elements(doc, 'a');
    const direct = links.filter((a) => attr(a, 'data-template-preview') !== undefined && attr(a, 'href'));
    const enquiry = links.filter((a) => attr(a, 'data-demo-preview'));
    const webpage = graph.find((node) => node['@id'] === canonical[0] + '#webpage');
    if (/-\d+\/$/.test(path)) {
      assert.equal(webpage.author['@id'], org['@id'], path);
      assert(links.some((a) => attr(a, 'data-brief-link') !== undefined), path);
    } else {
      assert(direct.length > 0, path);
      assert.deepEqual(enquiry.map((a) => attr(a, 'href')), direct.map((a) => attr(a, 'href')), path);
      if (/^\/templates\/website\/(3d|motion)\/$/.test(path)) {
        const list = graph.find((node) => node['@type'] === 'ItemList');
        assert.deepEqual(
          list.itemListElement.map((item) => item.url),
          direct.map((a) => origin + attr(a, 'href')),
          path,
        );
        if (path === '/templates/website/3d/') {
          const faq = graph.find((node) => node['@type'] === 'FAQPage');
          const section = elements(doc, 'section').find((node) => attr(node, 'id') === 'faq');
          const pairs = elements(section, 'div').filter((node) => elements(node, 'h3').length);
          assert(pairs.length > 0, path);
          assert.deepEqual(
            faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]),
            pairs.map((pair) => [text(elements(pair, 'h3')[0]), text(elements(pair, 'p')[0])]),
            path,
          );
        }
      } else {
        const service = graph.find((node) => node['@type'] === 'Service');
        assert.equal(service.provider['@id'], org['@id'], path);
        assert.equal(webpage.relatedLink, origin + attr(direct[0], 'href').split('?')[0], path);
        for (const question of webpage.mainEntity) {
          assert(elements(doc, 'h2').some((heading) => text(heading) === question.name), path);
          assert(elements(doc, 'p').some((answer) => text(answer) === question.acceptedAnswer.text), path);
        }
      }
    }
  }
  if (path === '/' || path === '/templates/website/motion/') {
    const faq = graph.find((n) => [n['@type']].flat().includes('FAQPage'));
    const details = elements(doc, 'main').flatMap((n) => elements(n, 'details'));
    assert.equal(faq?.mainEntity.length, path === '/' ? 5 : 10);
    assert.deepEqual(
      faq.mainEntity.map(({ name }) => name),
      details.map((n) => text(elements(n, 'summary')[0])),
    );
    assert.deepEqual(
      faq.mainEntity.map(({ acceptedAnswer }) => acceptedAnswer.text),
      details.map((n) => text(elements(n, 'p')[0])),
    );
  }
  assert(org.sameAs.includes('https://share.google/3Ogzng7jH5l6DhgV4'), path);
  assert(
    graph.some((n) => n['@type'] === 'WebSite'),
    path,
  );
  const crumbs = graph.find((n) => n['@type'] === 'BreadcrumbList');
  const posting = graph.find((n) => n['@type'] === 'JobPosting');
  if (/^\/careers\/[^/]+\/$/.test(path)) {
    assert(posting, `${path}: missing JobPosting`);
    assert(!noindex, path);
    assert.equal(posting.title, text(elements(doc, 'h1')[0]));
    assert.equal(posting.url, canonical[0]);
    assert(!Number.isNaN(Date.parse(posting.datePosted)));
    assert.equal(posting.hiringOrganization['@id'], org['@id']);
    assert.equal(crumbs.itemListElement[1].item, origin + '/careers/');
    const main = elements(doc, 'main')[0];
    const application = elements(main, 'p').find((n) => attr(n, 'class') === 'job-application');
    const subject = `CV[Fintaxtech-Web]: ${posting.title}`;
    assert.equal(
      text(application).replace(/\s+/g, ' ').trim(),
      `Send your CV to ask@fintaxtech.co.uk using the subject line below. ${subject} CVs with a different subject line will be discarded.`,
    );
    assert.equal(
      attr(elements(application, 'a')[0], 'href'),
      `mailto:ask@fintaxtech.co.uk?subject=${encodeURIComponent(subject)}`,
    );
    assert.equal(elements(main, 'form').length, 0);
    assert.equal(elements(main, 'button').length, 0);
    const body = elements(main, 'div').find((n) => attr(n, 'class') === 'article-body');
    assert.equal(
      text(parse(posting.description)).replace(/\s+/g, ' ').trim(),
      text(body).replace(/\s+/g, ' ').trim(),
      `${path}: schema must match the visible job description`,
    );
  } else {
    assert(!posting, `${path}: JobPosting belongs only on a job detail page`);
  }
  if (/^\/blog\/[^/]+\/$/.test(path) && !redirectDestinations[path]) {
    const article = graph.find((n) => n['@type'] === 'BlogPosting');
    assert(article, `${path}: missing BlogPosting`);
    assert(!noindex, path);
    assert.equal(meta('og:type')[0], 'article');
    assert.equal(article.headline, text(elements(doc, 'h1')[0]));
    assert.equal(article.url, canonical[0]);
    const whatNext = elements(doc, 'aside').find(
      (n) => attr(n, 'aria-labelledby') === 'blog-next-title',
    );
    const next = {
      'Branding and Graphic Design': '/services/branding/',
      'Website Design and Development': '/templates/website/motion/',
      'AI Automation': '/services/ai-automation/',
      'Mobile App Development': '/services/mobile-apps/',
    }[article.articleSection];
    assert(whatNext, `${path}: missing What next box`);
    if (next) assert.equal(attr(elements(whatNext, 'a')[0], 'href'), next);
    if (
      [
        '/blog/ai-business-documents-to-website-content/',
        '/blog/ai-content-services-six-examples/',
      ].includes(path)
    )
      assert.equal(article.articleSection, 'AI Automation', path);
    assert.equal(article.datePublished, meta('article:published_time')[0]);
    assert(!Number.isNaN(Date.parse(article.datePublished)));
    assert.equal(crumbs.itemListElement[1].item, origin + '/blog/');
    assert(!html.includes('[OPTIONAL IMAGE]') && !/src="(?:image-1|image)\.png"/.test(html));
  }
  if (path !== '/' && !noindex) {
    assert(crumbs, path);
    assert.equal(crumbs.itemListElement.at(-1).item, canonical[0]);
  }
  if (/^\/services\/[^/]+(?:\/[^/]+)?\/$/.test(path) && !noindex)
    assert(
      graph.some((n) => n['@type'] === 'Service'),
      path,
    );
  for (const img of elements(doc, 'img', true)) {
    imageCount++;
    const alt = attr(img, 'alt');
    const source = attr(img, 'src') ?? attr(img, 'srcset') ?? '<img>';
    assert(alt !== undefined, `${path}: missing alt on ${source}`);
    // Bing Webmaster Tools reports empty alt text as missing, so every image needs a description.
    assert(alt.trim() !== '', `${path}: empty alt on ${source}`);
  }
  // Walk document order to catch skipped levels, allowing independent footer/dialog outlines.
  let level = 0;
  function walk(n) {
    if (/^h[1-6]$/.test(n.tagName ?? '')) {
      const next = Number(n.tagName[1]);
      assert(next <= level + 1, `${path}: heading h${level} to h${next}`);
      level = next;
    }
    for (const c of n.childNodes ?? []) walk(c);
  }
  walk(doc);
  rows.push({
    path,
    title: titles[0],
    description: meta('description')[0],
    noindex,
    canonical: canonical[0],
    schema: graph.map((n) => n['@type']),
  });
}
// Preserve all policy wording while allowing corrected links and shared navigation.
for (const path of ['/safos/privacy.html']) {
  const archived = parse(await readFile(path.slice(1), 'utf8'));
  const original = elements(archived, 'main')[0];
  const migrated = elements(docs.get(path), 'div').find((n) => attr(n, 'class') === 'app-policy');
  const normalize = (n) => text(n).replace(/\s+/g, ' ').trim();
  assert.equal(normalize(migrated), normalize(original), `${path}: policy wording changed`);
}
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
assert.deepEqual(
  [...urls].sort(),
  rows
    .filter((r) => !r.noindex)
    .map((r) => r.canonical)
    .sort(),
);
assert.equal(new Set(urls).size, urls.length);
for (const value of urls) {
  const url = new URL(value);
  assert.equal(url.origin, origin);
  assert.equal(url.search, '');
  assert.equal(url.hash, '');
}
const jobURLs = rows
  .filter((row) => /^\/careers\/[^/]+\/$/.test(row.path))
  .map((row) => row.canonical)
  .sort();
const careers = docs.get('/careers/');
const listedJobs = elements(careers, 'article').filter(
  (node) => attr(node, 'class') === 'job-card',
);
assert.deepEqual(
  listedJobs
    .flatMap((node) => elements(node, 'a').map((link) => origin + attr(link, 'href')))
    .sort(),
  jobURLs,
  'Careers listing must match generated detail pages',
);
const articleURLs = rows
  .filter((row) => /^\/blog\/[^/]+\/$/.test(row.path) && !redirectDestinations[row.path])
  .map((row) => row.canonical)
  .sort();
const feed = await readFile('dist/rss.xml', 'utf8');
const feedURLs = [...feed.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map(
  (match) => match[1],
);
assert.deepEqual(
  [...feedURLs].sort(),
  articleURLs,
  'RSS must contain every published article once',
);
// The blog lists twenty articles a page: /blog/, then /blog/page/2/ onwards. Together they list
// every article once. Topic pages (/blog/category/<topic>/) follow the same rule for their topic.
const listedOn = (path) =>
  elements(docs.get(path), 'article')
    .filter((node) => attr(node, 'class') === 'article-card')
    .flatMap((node) => elements(node, 'a').map((link) => origin + attr(link, 'href')));
const listingSets = new Map();
for (const { path } of rows) {
  const match = path.match(/^(\/blog\/(?:category\/[^/]+\/)?)(?:page\/(\d+)\/)?$/);
  if (!match || redirectDestinations[path]) continue;
  const cards = listedOn(path);
  assert(cards.length > 0 && cards.length <= 20, `${path}: a blog page lists 1 to 20 articles`);
  if (match[2]) assert(Number(match[2]) > 1, `${path}: page 1 lives at ${match[1]}`);
  listingSets.set(match[1], [...(listingSets.get(match[1]) ?? []), ...cards]);
}
assert.deepEqual(
  [...listingSets.get('/blog/')].sort(),
  articleURLs,
  'Blog pages must list every article once',
);
for (const [base, cards] of listingSets) {
  assert.equal(new Set(cards).size, cards.length, `${base}: an article is listed twice`);
  for (const card of cards) assert(articleURLs.includes(card), `${base}: ${card} is not an article`);
}
assert.equal(urls.filter((url) => url === origin + '/start/').length, 1);
assert.equal(rows.find((row) => row.path === '/start/').noindex, false);
assert.equal(rows.find((row) => row.path === '/enquiry/').noindex, true);
assert.equal(rows.find((row) => row.path === '/promo/').noindex, false);
assert.equal(urls.filter((url) => url === origin + '/promo/').length, 1);
assert(!urls.some((u) => /\?|\/enquiry\/|\/contact\.html|\/client\//.test(u)));
const robots = await readFile('dist/robots.txt', 'utf8');
assert.match(robots, /User-agent: \*/);
assert(!/^Disallow:\s*\S/m.test(robots));
assert(robots.includes(`Sitemap: ${origin}/sitemap.xml`));
for (const property of ['title', 'description']) {
  const values = rows.filter((r) => !r.noindex).map((r) => r[property]);
  assert.equal(new Set(values).size, values.length, `Duplicate ${property}`);
}
const start = docs.get('/start/');
assert.equal(text(elements(start, 'h1')[0]), 'What would you like FinTaxTech to help you create?');
assert.equal(elements(start, 'a').filter((n) => attr(n, 'class') === 'service-card').length, 5);
for (const phrase of [
  'structured questions',
  'Submit Enquiry sends FinTaxTech your contact details and answers',
  'Creating or downloading it sends nothing to us',
])
  assert(text(start).includes(phrase));
const broken = [];
for (const [path, doc] of docs)
  for (const tag of ['a', 'link', 'script', 'img'])
    for (const el of elements(doc, tag)) {
      const raw = attr(el, tag === 'img' || tag === 'script' ? 'src' : 'href');
      if (!raw) continue;
      const url = new URL(raw, origin + path);
      if (url.origin !== origin) continue;
      let target = 'dist' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : '');
      let documentPath = url.pathname;
      try {
        if ((await stat(target)).isDirectory()) {
          target = join(target, 'index.html');
          documentPath += '/';
        }
        assert((await stat(target)).isFile());
        if (url.hash && docs.has(documentPath)) {
          const ids = [];
          function walk(n) {
            if (attr(n, 'id')) ids.push(attr(n, 'id'));
            for (const c of n.childNodes ?? []) walk(c);
          }
          walk(docs.get(documentPath));
          assert(ids.includes(decodeURIComponent(url.hash.slice(1))));
        }
      } catch {
        broken.push({ path, raw });
      }
    }
assert.deepEqual(broken, [], 'Broken internal links, fragments or assets');
const indexable = new Set(rows.filter((row) => !row.noindex).map((row) => row.path));
const linked = new Set();
for (const path of indexable)
  for (const link of elements(docs.get(path), 'a')) {
    const href = attr(link, 'href');
    if (!href) continue;
    const url = new URL(href, origin + path);
    if (url.origin === origin && url.pathname !== path) linked.add(url.pathname);
  }
assert.deepEqual(
  [...indexable].filter((path) => path !== '/' && !linked.has(path)),
  [],
  'Indexable pages without a link from another indexable page',
);
await mkdir('docs/seo-audit', { recursive: true });
await writeFile('docs/seo-audit/generated-after.json', JSON.stringify(rows, null, 2));
console.log(
  `SEO verified: ${rows.length} HTML pages; ${urls.length} unique canonical sitemap URLs; alt attributes on ${imageCount} images; metadata, heading hierarchy, schemas, links and crawl rules passed.`,
);
