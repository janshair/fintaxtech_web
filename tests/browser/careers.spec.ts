import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync, readFileSync } from 'node:fs';
import { careersCopy, jobCategories } from '../../src/content/careers';
import { company } from '../../src/content/site';
import { activeJobs, jobURL } from '../../src/lib/job-posts';

// Read from the vacancy files, so these tests follow the roles that are open now.
const folder = 'src/content/jobs/';
const jobs = readdirSync(folder)
  .filter((file) => file.endsWith('.md'))
  .map((file) => {
    const [, frontmatter] = readFileSync(folder + file, 'utf8').split(/^---$/m);
    const field = (name: string) => frontmatter.match(new RegExp(`^${name}: (.+)$`, 'm'))?.[1];
    const id = file.replace(/\.md$/, '');
    return {
      id,
      path: jobURL({ id }),
      title: field('title')!,
      category: field('category'),
      data: {
        active: field('active') === 'true',
        publishedDate: new Date(field('publishedDate')!),
      },
    };
  });
const open = activeJobs(jobs);
const closed = jobs.filter((job) => !job.data.active);
const [vacant] = open;

test('careers navigation, static vacancy, metadata and email application', async ({
  browser,
  page,
  request,
}) => {
  await page.goto('/');
  await expect(
    page.locator('header').getByRole('link', { name: careersCopy.label, exact: true }),
  ).toHaveCount(0);
  await page.locator('footer').getByRole('link', { name: careersCopy.label, exact: true }).click();
  await expect(page).toHaveURL(/\/careers\/$/);
  // Every open role is listed, and no closed one.
  await expect(page.locator('.job-card h3')).toHaveCount(open.length);
  for (const { title, path } of open)
    await expect(page.getByRole('link', { name: title, exact: true })).toHaveAttribute(
      'href',
      path,
    );
  const vacancy = page.getByRole('link', { name: vacant.title, exact: true });
  await vacancy.focus();
  await expect(vacancy).toBeFocused();
  await vacancy.press('Enter');
  await expect(page).toHaveURL(vacant.path);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await context.newPage();
  for (const path of ['/careers/', vacant.path]) {
    expect((await staticPage.goto(path))?.status()).toBe(200);
    await expect(staticPage.locator('h1')).toHaveCount(1);
    await expect(
      staticPage.locator('.job-meta dt').getByText('Published', { exact: true }),
    ).toHaveCount(0);
    await expect(staticPage.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      `${company.url}${path}`,
    );
    // The careers page is kept out of search; live job adverts are not.
    await expect(staticPage.locator('meta[name=robots]')).toHaveCount(path === '/careers/' ? 1 : 0);
    const graph = JSON.parse(
      await staticPage.locator('script[type="application/ld+json"]').innerText(),
    )['@graph'];
    expect(
      graph.filter((node: Record<string, unknown>) => node['@type'] === 'JobPosting'),
    ).toHaveLength(path === '/careers/' ? 0 : 1);
  }
  const main = staticPage.locator('main');
  const subject = `CV[Fintaxtech-Web]: ${vacant.title}`;
  await expect(main.locator('.job-application')).toHaveText(
    `Send your CV to ${company.email} using the subject line below. ${subject} CVs with a different subject line will be discarded.`,
  );
  await expect(main.locator('.job-application br + strong:has(+ br)')).toHaveText(subject);
  await expect(main.getByRole('heading', { name: 'You will be working on' })).toBeVisible();
  const email = main.getByRole('link', { name: company.email, exact: true });
  await expect(email).toHaveAttribute(
    'href',
    `mailto:${company.email}?subject=${encodeURIComponent(subject)}`,
  );
  await expect(email).not.toHaveClass(/button/);
  await expect(main.getByRole('heading', { name: 'Useful additional familiarity' })).toHaveCount(0);
  await expect(main.locator('button, form, input[type=file]')).toHaveCount(0);
  await expect(main.locator('.article-body > :last-child')).toHaveClass('job-application');
  expect((await request.get('/careers/fixture-inactive/')).status()).toBe(404);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const { path } of open)
    expect(sitemap.split(`<loc>${company.url}${path}</loc>`), path).toHaveLength(2);
  for (const { path } of closed) {
    expect((await request.get(path)).status(), path).toBe(404);
    expect(sitemap, path).not.toContain(path);
  }
  await context.close();
});

test('careers category filters show only matching vacancies and can be reset', async ({ page }) => {
  await page.goto('/careers/');
  const filters = page.getByRole('group', { name: careersCopy.categoryFilter });
  await expect(filters.getByRole('button')).toHaveText([
    'All jobs',
    'AI Automation',
    'Branding',
    'Mobile',
    'Web',
    'Sales',
  ]);
  const all = filters.getByRole('button', { name: careersCopy.allJobs });
  const cards = page.locator('[data-job-category]');
  const status = page.locator('[data-job-status]');
  await expect(cards).toHaveCount(open.length);

  for (const slug of jobCategories) {
    const category = filters.getByRole('button', { name: careersCopy.categories[slug] });
    await category.press('Enter');
    await expect(category).toHaveAttribute('aria-pressed', 'true');
    await expect(all).toHaveAttribute('aria-pressed', 'false');
    const matches = open.filter((job) => job.category === slug);
    await expect(cards.filter({ visible: true }).getByRole('heading')).toHaveText(
      matches.map((job) => job.title),
    );
    await expect(status).toHaveText(
      matches.length
        ? `${matches.length} ${matches.length === 1 ? 'vacancy' : 'vacancies'} shown.`
        : careersCopy.emptyCategory,
    );
  }

  await all.click();
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-job-category][hidden]')).toHaveCount(0);
  await expect(cards.filter({ visible: true })).toHaveCount(open.length);
});

for (const theme of ['light', 'dark'])
  test(`careers responsive accessibility in ${theme}`, async ({ page }, info) => {
    await page.addInitScript((theme) => {
      localStorage.setItem('ftt:theme', theme);
      localStorage.setItem('ftt:consent', 'rejected');
    }, theme);
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/careers/', vacant.path]) {
        expect((await page.goto(path))?.status()).toBe(200);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        if (info.project.name === 'chromium' && width === 1280)
          await page.locator('main').screenshot({
            path: `test-results/careers-${path === '/careers/' ? 'index' : 'job'}-${theme}.png`,
          });
      }
    }
  });
