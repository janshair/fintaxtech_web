import { expect, test } from '@playwright/test';

test('validates and announces contact fields before sending, then confirms successful delivery', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('ftt:consent', 'rejected');
    // The preview does not need a real delivery key. Set a fixture value before modules load.
    const observer = new MutationObserver(() => {
      const form = document.querySelector<HTMLFormElement>('#contact-form');
      if (!form) return;
      form.dataset.web3formsKey = 'TEST_ONLY';
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  const submissions: unknown[] = [];
  await page.route('https://api.web3forms.com/submit', (route) => {
    submissions.push(route.request().postDataJSON());
    return route.fulfill({ json: { success: true } });
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/contact/');
  const button = page.getByRole('button', { name: 'Send message' });
  const name = page.getByRole('textbox', { name: 'Your name' });
  const email = page.getByRole('textbox', { name: 'Email address' });

  await name.fill('   ');
  await button.click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription('Enter your name.');
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await name.fill('Preview visitor');
  await expect(name).not.toHaveAttribute('aria-invalid', 'true');

  await email.fill('malformed-email');
  await page.getByLabel('Service you are interested in').selectOption('Mobile App Development');
  await page.getByRole('textbox', { name: 'Message', exact: true }).fill('Preview only');
  await button.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(
    'Enter an email address in the format name@example.com.',
  );
  expect(submissions).toHaveLength(0);

  await email.fill('visitor@example.com');
  await button.press('Enter');
  const confirmation = page
    .getByRole('status')
    .filter({ hasText: 'Your message has been delivered.' });
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toBeFocused();
  await expect(button).toBeHidden();
  expect(submissions).toEqual([
    expect.objectContaining({ access_key: 'TEST_ONLY', email: 'visitor@example.com' }),
  ]);
});
