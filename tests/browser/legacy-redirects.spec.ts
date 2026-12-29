import { test, expect } from '@playwright/test';
import { automationCopy } from '../../src/content/ai-automation';
import { legacyRedirects } from '../../src/content/legacy-redirects';
import { companyPaths } from '../../src/content/seo';

for (const redirect of [...legacyRedirects, automationCopy.redirect]) {
  test(`${redirect.route} forwards to the replacement and preserves suffix and history`, async ({
    page,
  }) => {
    const suffix = '?utm_source=old-link&tag=a&tag=b&encoded=%2F%26#details';
    await page.goto('/about/');
    expect((await page.goto(redirect.route + suffix))?.status()).toBe(200);
    await expect(page).toHaveURL(redirect.destination + suffix);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      'https://fintaxtech.co.uk' + redirect.destination,
    );
    await expect(page.locator('[data-static-redirect]')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/about/');
  });

  test(`${redirect.route} has a crawlable fallback and is excluded from the sitemap`, async ({
    request,
  }) => {
    const response = await request.get(redirect.route);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('name="robots" content="noindex,follow"');
    expect(html).toContain(
      `rel="canonical" href="https://fintaxtech.co.uk${redirect.destination}"`,
    );
    expect(html).toContain(`http-equiv="refresh" content="0; url=${redirect.destination}"`);
    expect(html).toContain(`href="${redirect.destination}" data-static-redirect`);
    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain(`<loc>https://fintaxtech.co.uk${redirect.route}</loc>`);
    expect(
      sitemap.split(`<loc>https://fintaxtech.co.uk${redirect.destination}</loc>`),
    ).toHaveLength(companyPaths.includes(redirect.destination) ? 1 : 2);
  });
}
