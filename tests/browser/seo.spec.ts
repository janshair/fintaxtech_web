import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { publicProfiles } from '../../src/content/social';
import { allTemplates, motionGallery, threeDGallery } from '../../src/content/templates';
import { motionIndustryPages } from '../../src/content/motion-industries';
import { threeDIndustryPages } from '../../src/content/three-d-industries';
import { company } from '../../src/content/site';

test('all 3D and motion template URLs serve their canonical page and consolidate personalisation', async ({
  request,
}) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const sitemapURLs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const checkResponse = async (path: string, route: string) => {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()['x-robots-tag'] ?? '', path).not.toMatch(/noindex|nofollow|\bnone\b/i);
    const html = await response.text();
    expect(html.match(/<link\b[^>]*\brel="canonical"[^>]*>/gi), path).toEqual([
      `<link rel="canonical" href="${company.url + route}">`,
    ]);
    expect(html, path).not.toMatch(/<meta\b[^>]*(?:name="(?:robots|googlebot)"|http-equiv="refresh")/i);
    return html;
  };

  for (const { route } of [
    motionGallery,
    threeDGallery,
    ...allTemplates,
    ...motionIndustryPages,
    ...threeDIndustryPages,
  ]) {
    await checkResponse(route, route);
    expect(sitemapURLs.filter((url) => url === company.url + route), route).toHaveLength(1);
  }
  for (const { route } of allTemplates) {
    const variant = route + '?name=Example+Studio';
    const html = await checkResponse(variant, route);
    expect(html, route).toMatch(/\bfictional\b/i);
    expect(sitemapURLs, variant).not.toContain(company.url + variant);
  }
  for (const { demoHref, template } of motionIndustryPages) {
    if (demoHref === template.route) continue;
    await checkResponse(demoHref, template.route);
    expect(sitemapURLs, demoHref).not.toContain(company.url + demoHref);
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`social links and app policies remain accessible in ${theme} mode`, async ({
    page,
  }, testInfo) => {
    await page.addInitScript((theme) => {
      localStorage.setItem('ftt:theme', theme);
      localStorage.setItem('ftt:consent', 'rejected');
    }, theme);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of [
        '/start/',
        '/safos/privacy.html',
        '/metoni/privacy.html',
        '/metoni/terms.html',
      ]) {
        const response = await page.goto(route);
        expect([200, 304]).toContain(response?.status());
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('body > header')).toHaveCount(1);
        await expect(page.locator('body > footer')).toHaveCount(1);
        await expect(page.locator('footer')).toContainText('Monday to Friday, 09:00–18:00 UK time');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        for (const profile of publicProfiles) {
          const link = page
            .locator('footer')
            .getByRole('link', { name: profile.label, exact: true });
          await expect(link).toHaveAttribute('href', profile.url);
          await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
          await link.focus();
          await expect(link).toBeFocused();
        }
        if (testInfo.project.name === 'chromium')
          await page.screenshot({
            path: `docs/seo-audit/${route.split('/').filter(Boolean).join('-')}-${width}-${theme}.png`,
            fullPage: true,
          });
      }
    }
    await page.goto('/contact/');
    await expect(page.locator('h1')).toHaveCount(1);
    const social = page.locator('footer').getByRole('link', { name: 'GitHub', exact: true });
    // Intercept the destination to verify native Enter/new-tab behaviour without relying on a social network.
    await page
      .context()
      .route('https://github.com/Fintaxtech-Ltd', (route) =>
        route.fulfill({ body: 'Profile destination' }),
      );
    await social.focus();
    const popupPromise = page.waitForEvent('popup');
    await page.keyboard.press('Enter');
    const popup = await popupPromise;
    await popup.waitForLoadState();
    expect(popup.url()).toBe('https://github.com/Fintaxtech-Ltd');
    await popup.close();
  });
}
