import { expect, test } from '@playwright/test';

test('validates and announces contact fields before sending, then confirms successful delivery', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  const submissions: Record<string, string>[] = [];
  await page.route('https://enquiries.invalid/exec', (route) => {
    submissions.push(route.request().postDataJSON());
    // The first reply is lost, so the visitor has to try again.
    return submissions.length === 1
      ? route.abort()
      : route.fulfill({ json: { saved: true, reference: 'FTT-TEST' } });
  });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/contact/');
  const button = page.getByRole('button', { name: 'Send message' });
  const name = page.getByRole('textbox', { name: 'Your name' });
  const email = page.getByRole('textbox', { name: 'Email address' });

  // The form comes first; the contact details follow the send button.
  const details = page.getByRole('heading', { name: 'Talk to FinTaxTech' });
  const [buttonBox, detailsBox] = [await button.boundingBox(), await details.boundingBox()];
  expect(detailsBox!.y).toBeGreaterThan(buttonBox!.y + buttonBox!.height);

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
  await expect(page.locator('#cf-error')).toContainText('email us directly');
  await expect(button).toBeEnabled();
  await button.press('Enter');
  const confirmation = page
    .getByRole('status')
    .filter({ hasText: 'Your message has been delivered.' });
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toBeFocused();
  await expect(button).toBeHidden();
  const [first, second] = submissions;
  expect(submissions).toHaveLength(2);
  expect(first).toEqual({
    type: 'contact',
    name: 'Preview visitor',
    email: 'visitor@example.com',
    phone: '',
    service: 'Mobile App Development',
    message: 'Preview only',
    website: '',
    submissionId: expect.stringMatching(/^[0-9a-f-]{36}$/),
  });
  // The same ID lets the script recognise a repeat instead of saving it twice.
  expect(second).toEqual(first);
});
