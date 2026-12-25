import { test, expect } from '@playwright/test';

const summary = 'https://fintaxtech.co.uk/llms.txt';

test('public pages point to the site summary, and private or demo pages do not', async ({
  request,
}) => {
  const html = async (path: string) => (await request.get(path)).text();
  const pointsToSummary = (page: string) =>
    new RegExp(`<link rel="describedby" type="text/plain" href="${summary}"`).test(page);
  for (const path of ['/', '/services/seo/', '/about/', '/pricing/', '/blog/'])
    expect(pointsToSummary(await html(path)), path).toBe(true);
  for (const path of ['/metoni/', '/safos/', '/404.html'])
    expect(pointsToSummary(await html(path)), path).toBe(false);
});

test('the built summary lists every published article once', async ({ request }) => {
  const [text, sitemap] = await Promise.all(
    ['/llms.txt', '/sitemap.xml'].map(async (path) => (await request.get(path)).text()),
  );
  const articles = [...sitemap.matchAll(/<loc>([^<]+\/blog\/[^<]+)<\/loc>/g)].map(([, url]) => url);
  expect(articles.length).toBeGreaterThan(0);
  for (const url of articles) expect(text.split(`](${url})`), url).toHaveLength(2);
});
