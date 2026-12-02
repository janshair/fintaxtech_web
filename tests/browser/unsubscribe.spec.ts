import { expect, test } from '@playwright/test';
import { unsubscribePage, unsubscribeScriptURL } from '../../src/lib/unsubscribe';

const email = 'visitor@example.com';
const origin = 'http://localhost:4323';
const cors = { 'Access-Control-Allow-Origin': '*' };

test('unsubscribe initial HTML excludes navigation, tracking and the sitemap', async ({
  request,
}) => {
  const response = await request.get(unsubscribePage);
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toContain('Unsubscribe from marketing emails');
  expect(html).toContain('name="robots" content="noindex,nofollow"');
  expect(html).toContain('name="referrer" content="no-referrer"');
  expect(html).toContain('connect-src');
  expect(html).toContain('method="post"');
  expect(html).toContain('action="' + unsubscribeScriptURL + '"');
  expect(html).not.toContain('UNSUBSCRIBE_SCRIPT_SECRET');
  expect(html).toContain('mailto:ask@fintaxtech.co.uk');
  expect(html).not.toMatch(/dataLayer|googletagmanager\.com|name="consent"|main-navigation/);
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/unsub/');
  const home = await (await request.get('/')).text();
  expect(home).not.toContain('href="/unsub/"');
});

for (const theme of ['light', 'dark'] as const) {
  test(`manual unsubscribe at 320px in ${theme} mode uses keyboard and waits for persistence`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.addInitScript((theme) => {
      localStorage.setItem('ftt:theme', theme);
      localStorage.setItem('ftt:consent', 'accepted-v2');
    }, theme);
    const outgoing: string[] = [];
    await page.route('**/*', (route) => {
      const url = route.request().url();
      outgoing.push(url);
      return new URL(url).origin === origin ? route.continue() : route.abort();
    });
    let count = 0;
    let complete: () => void = () => {};
    const pending = new Promise<void>((resolve) => {
      complete = resolve;
    });
    await page.route(unsubscribeScriptURL, async (route) => {
      count++;
      expect(Object.fromEntries(new URLSearchParams(route.request().postData()!))).toEqual({
        action: 'website-submit',
        email,
        website: '',
      });
      expect(route.request().headers()).not.toHaveProperty('referer');
      await pending;
      return route.fulfill({ headers: cors, json: { ok: true } });
    });

    await page.goto(unsubscribePage);
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    const field = page.getByLabel('Email address');
    const button = page.getByRole('button', { name: 'Unsubscribe', exact: true });
    await page.keyboard.press('Tab');
    await expect(field).toBeFocused();
    await expect(field).toHaveCSS('outline-style', 'solid');
    await field.fill('invalid');
    await field.press('Enter');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(field).toHaveAccessibleDescription(/Enter a valid email address/);
    await expect(field).toBeFocused();
    expect(count).toBe(0);
    await field.fill(email);
    await field.press('Enter');
    try {
      await expect(page.getByRole('button', { name: 'Unsubscribing…' })).toBeDisabled();
      await expect(page.getByText('You have been unsubscribed.', { exact: true })).toBeHidden();
      await field.press('Enter');
    } finally {
      complete();
    }
    await expect(
      page.getByRole('status').filter({ hasText: 'You have been unsubscribed.' }),
    ).toBeFocused();
    expect(count).toBe(1);
    expect(outgoing.every((url) => new URL(url).origin === origin)).toBe(true);
    expect(await page.evaluate(() => typeof window.dataLayer)).toBe('undefined');
    await expect(button).toBeHidden();
    expect(outgoing.some((url) => url.includes('googletagmanager'))).toBe(false);
  });
}

test('personalised link only prefills and removes the token from the address bar', async ({
  page,
}) => {
  const token = 'a'.repeat(43);
  const calls: string[] = [];
  await page.route(unsubscribeScriptURL, (route) => {
    expect(route.request().method()).toBe('POST');
    const fields = new URLSearchParams(route.request().postData()!);
    calls.push(fields.get('action')!);
    expect(Object.fromEntries(fields)).toEqual({ action: 'website-prefill', token });
    expect(route.request().headers()).not.toHaveProperty('referer');
    return route.fulfill({ headers: cors, json: { ok: true, email } });
  });
  await page.goto('/unsub/?token=' + token);
  await expect(page).toHaveURL(origin + unsubscribePage);
  await expect(page.getByLabel('Email address')).toHaveValue(email);
  await expect(page.getByText('You have been unsubscribed.', { exact: true })).toBeHidden();
  expect(calls).toEqual(['website-prefill']);
});

test('an invalid link allows manual entry and persistence failure is announced with a contact link', async ({
  page,
}) => {
  await page.route(unsubscribeScriptURL, (route) =>
    route.fulfill({ headers: cors, json: { ok: false } }),
  );
  await page.goto('/unsub/#token=invalid');
  await expect(page.getByText(/We couldn’t prefill your email address/)).toBeVisible();
  const field = page.getByLabel('Email address');
  await field.fill(email);
  await field.press('Enter');
  const error = page.getByRole('alert');
  await expect(error).toBeFocused();
  await expect(error).toContainText('We couldn’t process your request.');
  await expect(error.getByRole('link', { name: 'ask@fintaxtech.co.uk' })).toHaveAttribute(
    'href',
    'mailto:ask@fintaxtech.co.uk',
  );
  await expect(page.getByRole('button', { name: 'Unsubscribe', exact: true })).toBeEnabled();
  await expect(field).toHaveValue(email);
});

test('native form submits directly without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL: origin });
  await page.route(unsubscribeScriptURL, (route) => {
    expect(route.request().isNavigationRequest()).toBe(true);
    expect(Object.fromEntries(new URLSearchParams(route.request().postData()!))).toEqual({
      action: 'website-form',
      email,
      website: '',
    });
    return route.fulfill({
      contentType: 'text/html',
      body: '<h1>You have been unsubscribed.</h1>',
    });
  });
  try {
    await page.goto(unsubscribePage);
    await page.getByLabel('Email address').fill(email);
    await page.getByRole('button', { name: 'Unsubscribe', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'You have been unsubscribed.' })).toBeVisible();
  } finally {
    await page.close();
  }
});
