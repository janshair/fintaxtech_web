import { expect, test } from '@playwright/test';
import { services } from '../../src/content/services';
import { servicePages } from '../../src/content/service-locations';
import { booking, company, home, ui } from '../../src/content/site';

test('all four services offer a consultation and a written enquiry in the static HTML', async ({
  request,
}) => {
  for (const { id } of services) {
    const response = await request.get(servicePages[id].route);
    expect(response.ok()).toBe(true);
    const html = await response.text();
    expect(html).toContain('Book a 30-minute Google Meet consultation.');
    expect(html).toContain(`href="/enquiry/?service=${id}"`);
    expect(html).toMatch(/<a\b[^>]*\bhref="\/book\/"[^>]*>\s*Discuss Your Requirements\s*<\/a>/);
  }
});

for (const { id, name } of services) {
  test(`${id} consultation and enquiry links work from the keyboard`, async ({ page }) => {
    await page.route(company.bookingURL, (route) => route.fulfill({ body: '' }));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(servicePages[id].route);

    const section = page.locator('main .final-cta');
    const book = section.getByRole('link', { name: home.contactLabel });
    const enquiry = section.getByRole('link', { name: /Prepare (?:a|an) .* enquiry/ });
    await book.focus();
    await expect(book).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(enquiry).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`/enquiry/?service=${id}`);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Begin', exact: true })).toBeVisible();

    await page.goBack();
    await book.press('Enter');
    await expect(page).toHaveURL(booking.route);
    await expect(
      page.getByRole('heading', { name: ui.bookAppointment, exact: true }),
    ).toBeVisible();
    await expect(page.locator(`iframe[title="${ui.bookAppointment}"]`)).toBeVisible();
  });
}
