import { expect, test } from '@playwright/test';
import { quoteLinks, services } from '../../src/content/services';
import { booking, company, ui } from '../../src/content/site';

test('every service offer a consultation and a written enquiry in the static HTML', async ({
  request,
}) => {
  for (const { id } of services) {
    const response = await request.get(`/services/${id}/`);
    expect(response.ok()).toBe(true);
    const html = await response.text();
    expect(html).toContain('Book a 30-minute Google Meet consultation.');
    const links = [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"[^>]*>\s*([^<]*?)\s*<\/a>/g)].map(
      ([, href, label]) => [label, href],
    );
    const count = ({ href, label }: { href: string; label: string }) =>
      links.filter((link) => link[0] === label && link[1] === href).length;
    // Each pair is at the top of the page and again at the end. Website pages have a form at the top
    // in place of the quote link.
    expect(count({ href: booking.route, label: booking.label })).toBe(2);
    expect(count(quoteLinks[id])).toBe(id === 'websites' ? 1 : 2);
    expect(html).toContain(company.response);
    for (const href of [
      '/contact/',
      `https://wa.me/${company.whatsapp}`,
      `tel:+${company.whatsapp}`,
    ])
      expect(links.map((link) => link[1])).toContain(href);
  }
});

for (const { id, name } of services) {
  test(`${id} consultation and enquiry links work from the keyboard`, async ({
    page,
    browserName,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/services/${id}/`);

    const section = page.locator('main .final-cta');
    const book = section.getByRole('link', { name: booking.label });
    const enquiry = section.getByRole('link', { name: quoteLinks[id].label });
    await book.focus();
    await expect(book).toBeFocused();
    // Safari only moves focus to links with Option+Tab by default.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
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
    await expect(page.getByRole('heading', { name: ui.bookAppointment })).toBeVisible();
  });
}
