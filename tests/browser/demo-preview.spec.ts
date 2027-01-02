import { expect, test } from '@playwright/test';
import { allTemplates, motionGallery, threeDGallery } from '../../src/content/templates';
import { threeDIndustryPages } from '../../src/content/three-d-industries';
import { motionIndustryPages } from '../../src/content/motion-industries';
import { company } from '../../src/content/site';

test.use({ reducedMotion: 'reduce', viewport: { width: 375, height: 812 } });

test('every public template URL works without a redirect and has one clean sitemap entry', async ({
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const summary = await (await request.get('/llms.txt')).text();
  const pages = [
    threeDGallery,
    motionGallery,
    ...threeDIndustryPages,
    ...motionIndustryPages,
    ...allTemplates,
  ];
  for (const { route } of pages) {
    const url = company.url + route;
    const response = await request.get(route, { maxRedirects: 0 });
    expect(response.status(), route).toBe(200);
    expect(response.headers()['x-robots-tag'] ?? '', route).not.toMatch(/noindex|none/i);
    const html = await response.text();
    expect(html, route).not.toContain('noindex');
    expect(html, route).toContain(`rel="canonical" href="${url}"`);
    expect(sitemap.split(`<loc>${url}</loc>`), route).toHaveLength(2);
    expect(summary, route).toContain(`](${url})`);
  }
  for (const { route, id } of allTemplates) {
    const sample = await request.get(route + '?name=Example&type=florist');
    expect(sample.status(), route).toBe(200);
    const html = await sample.text();
    expect(html).toContain(`rel="canonical" href="${company.url}${route}"`);
    expect(html).toContain('Start my website brief');
    expect(html).toContain('/client/website-brief/templates/?template=' + id);
  }
  expect(sitemap).not.toMatch(/<loc>[^<]*\/templates\/website\/(3d|motion)\/[^<]*\?/);
});

for (const gallery of [threeDGallery, motionGallery]) {
  test(`${gallery.title} lets visitors try a sample without submitting details`, async ({
    page,
  }) => {
    const posts: string[] = [];
    await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
    await page.route('https://enquiries.invalid/exec', (route) => {
      posts.push(route.request().url());
      return route.abort();
    });
    await page.goto(gallery.route);
    await page.locator('.template-card [data-demo-preview]').first().click();
    await expect(page.locator('#demo-preview')).toBeVisible();
    await page.locator('#dp-business').fill('Private example');
    await page.locator('#dp-close').click();
    const card = page.locator('.template-card').nth(1);
    const href = await card.locator('[data-template-preview]').getAttribute('href');
    await card.locator('[data-demo-preview]').click();
    await page.locator('#dp-sample').click();
    await expect(page).toHaveURL(href!);
    await page.goto(gallery.route);
    await card.locator('[data-template-preview]').click();
    await expect(page).toHaveURL(href!);
    expect(posts).toEqual([]);
  });
}

test('the optional enquiry validates, supports retries and keeps private details out of the demo URL', async ({
  page,
}) => {
  const submissions: Record<string, string>[] = [];
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  await page.route('https://enquiries.invalid/exec', (route) => {
    submissions.push(route.request().postDataJSON());
    return submissions.length === 1 ? route.abort() : route.fulfill({ json: { saved: true } });
  });
  const guide = motionIndustryPages.find((item) => item.demoType === 'florist')!;
  await page.goto(guide.route);
  await expect(page.locator('main header a[data-template-preview]')).toHaveAttribute(
    'href',
    guide.demoHref,
  );
  await page.locator('[data-demo-preview]').click();
  await page.locator('#dp-submit').click();
  await expect(page.locator('#dp-business')).toBeFocused();
  expect(submissions).toHaveLength(0);
  await page.locator('#dp-business').fill('Example Flowers');
  await page.locator('#dp-email').fill('alex@example.com');
  await page.locator('#dp-phone').fill('07700 900123');
  await page.locator('#dp-town').fill('Dundee');
  await page.locator('#dp-submit').click();
  await expect(page.locator('#dp-error')).toBeVisible();
  await expect(page.locator('#dp-email')).toHaveValue('alex@example.com');
  await page.locator('#dp-submit').click();
  await expect(page).toHaveURL(guide.demoHref + '&name=Example+Flowers&area=Dundee');
  await expect(page.locator('html')).toHaveAttribute('data-type', 'florist');
  expect(submissions).toHaveLength(2);
  expect(submissions[1].submissionId).toBe(submissions[0].submissionId);
  expect(submissions[1].message).toContain(guide.title);
  expect(submissions[1].message).not.toMatch(/alex@|07700/);
});

for (const width of [320, 360, 390]) {
  test(`public demos fit a ${width}px phone after fonts load`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const { route } of allTemplates) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth), {
          message: route,
        })
        .toBeLessThanOrEqual(0);
    }
  });
}
