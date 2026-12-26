import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { company } from '../../src/content/site';

const script = /^https:\/\/enquiries\.invalid\/exec/;
const slots = [
  '2026-12-28T10:00:00.000Z',
  '2026-12-28T10:30:00.000Z',
  '2026-12-29T12:00:00.000Z',
  '2027-02-01T11:30:00.000Z',
];

async function openBooking(page: Page, answers: (object | 'lost')[] = [], free = [slots]) {
  const requests: Record<string, string>[] = [];
  let loads = 0;
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  await page.route(script, (route) => {
    if (route.request().method() === 'GET') {
      expect(new URL(route.request().url()).search).toBe('?view=slots');
      return route.fulfill({ json: { slots: free[Math.min(loads++, free.length - 1)] } });
    }
    requests.push(route.request().postDataJSON());
    const answer = answers[requests.length - 1];
    return answer === 'lost' ? route.abort() : route.fulfill({ json: answer });
  });
  await page.goto('/book/');
  return requests;
}

const day = (page: Page, name: RegExp) => page.getByRole('button', { name });
const time = (page: Page, name: string) => page.getByRole('radio', { name });
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirm booking' });

test.describe('in the UK', () => {
  test.use({ timezoneId: 'Europe/London' });

  test('books a chosen time, and a retry after a lost answer reuses the same request', async ({
    page,
  }) => {
    const requests = await openBooking(page, ['lost', { saved: true, reference: 'FTT-TEST' }]);
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible();
    await expect(day(page, /^Monday 28 December, 2 times$/)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(confirm(page)).toBeHidden();
    await day(page, /^Tuesday 29 December, 1 time$/).press('Enter');
    await expect(page.getByRole('radio')).toHaveCount(1);
    await time(page, '12:00 PM').press('Space');
    await expect(page.locator('#bk-chosen')).toHaveText(
      /^Tuesday,? 29 December 2026, 12:00\sPM to 12:30\sPM UK time\.$/,
    );

    await confirm(page).press('Enter');
    const name = page.getByRole('textbox', { name: 'Your name' });
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription('Enter your name.');
    await name.fill('Test Guest');
    await page.getByRole('textbox', { name: 'Email address' }).fill('guest@example.com');
    expect(requests).toHaveLength(0);
    await confirm(page).press('Enter');
    await expect(page.getByRole('alert')).toContainText('you will not be booked twice');
    await confirm(page).press('Enter');
    const success = page.getByRole('status').filter({ hasText: 'Your meeting is booked.' });
    await expect(success).toBeFocused();
    await expect(success).toContainText('29 December 2026');
    await expect(page.locator('#booking-form')).toBeHidden();
    expect(requests).toHaveLength(2);
    expect(requests[1]).toEqual(requests[0]);
    const { submissionId, ...fields } = requests[0];
    expect(submissionId).toMatch(/^[0-9a-f-]{36}$/);
    expect(fields).toEqual({
      type: 'booking',
      service: 'Consultation',
      name: 'Test Guest',
      email: 'guest@example.com',
      phone: '',
      message: '',
      website: '',
      start: slots[2],
    });
  });

  test('keeps the details and offers fresh times when the time has gone', async ({ page }) => {
    const requests = await openBooking(
      page,
      [
        { saved: false, reason: 'taken' },
        { saved: true, reference: 'FTT-TEST' },
      ],
      [slots, slots.slice(1)],
    );
    await time(page, '10:00 AM').check();
    await page.getByRole('textbox', { name: 'Your name' }).fill('Test Guest');
    await page.getByRole('textbox', { name: 'Email address' }).fill('guest@example.com');
    await confirm(page).click();
    await expect(page.getByRole('alert')).toContainText('Someone has just taken that time.');
    await expect(time(page, '10:00 AM')).toHaveCount(0);
    await confirm(page).click();
    await expect(page.getByRole('alert')).toHaveText('Choose a time for your meeting.');
    await time(page, '10:30 AM').check();
    await confirm(page).click();
    await expect(page.locator('#bk-success')).toBeVisible();
    expect(requests.map(({ start }) => start)).toEqual(slots.slice(0, 2));
    expect(requests[1].submissionId).not.toBe(requests[0].submissionId);
  });

  test('moves between months and stays usable on every screen size and theme', async ({ page }) => {
    await openBooking(page);
    const previous = page.getByRole('button', { name: 'Previous month' });
    const next = page.getByRole('button', { name: 'Next month' });
    await expect(previous).toBeDisabled();
    await next.press('Enter');
    await expect(page.getByRole('heading', { name: 'January 2027' })).toBeVisible();
    await next.press('Enter');
    await expect(page.getByRole('heading', { name: 'February 2027' })).toBeVisible();
    await expect(next).toBeDisabled();
    await day(page, /^Monday 1 February, 1 time$/).click();
    await time(page, '11:30 AM').check();
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.evaluate((theme) => (document.documentElement.dataset.theme = theme), colorScheme);
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
        if (process.env.SHOTS)
          await page.screenshot({
            path: `${process.env.SHOTS}/book-${colorScheme}-${width}.png`,
            fullPage: true,
          });
      }
      const axe = await new AxeBuilder({ page }).include('.booking-page').analyze();
      expect(axe.violations).toEqual([]);
    }
  });

  test('offers another way to book when the times cannot load', async ({ page }) => {
    let ready = false;
    await page.route(script, (route) =>
      ready ? route.fulfill({ json: { slots } }) : route.fulfill({ json: { slots: null } }),
    );
    await page.goto('/book/');
    await expect(page.getByText('We could not load the available times.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Book on Google Calendar' })).toHaveAttribute(
      'href',
      company.bookingURL,
    );
    ready = true;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(day(page, /^Monday 28 December/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Book on Google Calendar' })).toBeHidden();
  });
});

test.describe('in New Zealand', () => {
  test.use({ timezoneId: 'Pacific/Auckland' });

  test('shows local days and times with the UK time beside them', async ({ page }) => {
    await openBooking(page, [], [['2026-12-28T11:30:00.000Z']]);
    await expect(page.getByText('Times are in your time zone (Pacific/Auckland).')).toBeVisible();
    await day(page, /^Tuesday 29 December/).click();
    await time(page, '12:30 AM').check();
    await expect(page.locator('#bk-chosen')).toHaveText(
      /29 December 2026, 12:30\sAM to 1:00\sAM your time \(11:30\sAM to 12:00\sPM UK time, Monday,? 28 December\)\.$/,
    );
  });
});
