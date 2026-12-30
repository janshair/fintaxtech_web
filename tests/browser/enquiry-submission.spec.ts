import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { enquirySettled, instantScroll, restColours } from './enquiry-settled';
import { quizCopy as c } from '../../src/content/questionnaire';
import { services } from '../../src/content/services';
import { promoStatus } from '../../src/content/promo';

type Fields = Record<string, string>;
const heading = (page: Page) => page.locator('#questionnaire h1');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const click = async (page: Page, name: string) => {
  await button(page, name).click();
  await enquirySettled(page);
};

/** Records every request that would reach the enquiry script. Nothing real is ever contacted. */
async function mockScript(page: Page, reply: (count: number) => object | 'lost' = () => saved) {
  const submissions: Fields[] = [];
  await page.route('https://enquiries.invalid/**', async (route) => {
    submissions.push(route.request().postDataJSON());
    const body = reply(submissions.length);
    return body === 'lost' ? route.abort() : route.fulfill({ json: body });
  });
  return submissions;
}
const saved = { saved: true, reference: 'FTT-TEST' };

async function begin(page: Page, query = 'service=websites') {
  await page.goto(`/enquiry/?${query}`);
  await click(page, 'Begin');
}
/** Answers every question in order, with the first option each time. */
async function answerAll(
  page: Page,
  contact: { email?: string; whatsapp?: string; text?: string } = {},
) {
  for (let i = 0; i < 40 && (await heading(page).textContent()) !== c.customerTitle; i++) {
    const choices = page.locator('#active-question :is(input[type=radio], input[type=checkbox])');
    if (contact.whatsapp && (await heading(page).textContent()) === 'How should we contact you?') {
      await page.getByLabel('WhatsApp', { exact: true }).check();
      await page.getByLabel(c.whatsappNumberLabel, { exact: true }).fill(contact.whatsapp);
    } else if (await choices.count()) await choices.first().check();
    const text = page.locator('#active-question textarea');
    if (await text.count()) await text.fill(contact.text ?? 'Example answer');
    const email = page.locator('#active-question input[type=email]');
    if (await email.count()) await email.fill(contact.email ?? 'client@example.com');
    await click(page, 'Continue');
  }
  await expect(heading(page)).toHaveText(c.customerTitle);
}
async function toReview(page: Page) {
  await click(page, c.contactContinue);
  await expect(heading(page)).toHaveText(c.reviewTitle);
}
async function downloadPDF(page: Page, name = c.download) {
  const downloading = page.waitForEvent('download');
  await button(page, name).click();
  expect(await (await downloading).failure()).toBeNull();
}

test.beforeEach(async ({ page }) => {
  await instantScroll(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('ftt:consent', 'rejected'));
  page.on('dialog', (dialog) => dialog.accept());
});

test('an empty questionnaire downloads a PDF and submits nothing, however often it is created', async ({
  page,
}) => {
  const submissions = await mockScript(page);
  await begin(page);
  for (let i = 0; i < 2; i++) {
    await click(page, c.later);
    await expect(heading(page)).toHaveText(c.partial);
    await expect(page.locator('#questionnaire')).toContainText('not submitted to FinTaxTech');
    await expect(button(page, c.submit)).toHaveCount(0);
    await downloadPDF(page);
    await expect(heading(page)).toHaveText(c.readyDraft);
    await expect(page.locator('#questionnaire')).toContainText('It has not been submitted');
    await expect(button(page, c.submit)).toHaveCount(0);
    await downloadPDF(page, c.downloadAgain);
    await click(page, c.reviewTitle);
    await expect(heading(page)).toHaveText(c.partial);
    await click(page, c.resume);
  }
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1');
  expect(submissions).toEqual([]);
});

test('an unfinished questionnaire with contact details stays a draft until it is finished', async ({
  page,
}) => {
  const submissions = await mockScript(page);
  await begin(page);
  await answerAll(page);
  await click(page, 'Back'); // The last question, with every required answer and an email given.
  await click(page, c.later);
  await expect(page.locator('#questionnaire')).toContainText('client@example.com');
  await expect(button(page, c.submit)).toHaveCount(0);
  // Editing part of a draft must not turn it into a finished enquiry.
  await click(page, 'Edit: How should we contact you?');
  await click(page, c.reviewTitle);
  await expect(heading(page)).toHaveText(c.partial);
  await downloadPDF(page);
  await expect(button(page, c.submit)).toHaveCount(0);
  expect(submissions).toEqual([]);
  await click(page, c.resume);
  await answerAll(page);
  await toReview(page);
  await expect(button(page, c.submit)).toBeEnabled();
});

test('a finished enquiry is sent once, by Submit Enquiry only', async ({ page }) => {
  const submissions = await mockScript(page);
  await begin(page);
  await answerAll(page);
  await page.getByLabel(c.name, { exact: true }).fill('Example Client');
  await toReview(page);
  await expect(page.getByRole('status')).toHaveText(c.submitReady);
  await downloadPDF(page);
  await expect(heading(page)).toHaveText(c.ready);
  await downloadPDF(page, c.downloadAgain);
  await click(page, c.reviewTitle);
  await downloadPDF(page);
  await click(page, c.reviewTitle);
  expect(submissions).toEqual([]);

  await button(page, c.submit).evaluate((node: HTMLButtonElement) => {
    node.click();
    node.click();
  });
  await expect(heading(page)).toHaveText(c.submitted);
  await expect(heading(page)).toBeFocused();
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toEqual({
    type: 'project',
    status: 'complete',
    name: 'Example Client',
    email: 'client@example.com',
    phone: '',
    service: 'Website Design and Development',
    form: 'websites-1',
    answers: expect.any(String),
    message: expect.stringMatching(/: New business website\n[\s\S]*Example answer$/),
    website: '',
    submissionId: expect.stringMatching(/^[0-9a-f-]{36}$/),
  });

  expect(JSON.parse(submissions[0].answers)).toEqual({
    'websites-1-1': 'New business website',
    'websites-1-2': ['Generate enquiries'],
    'websites-1-4': ['Contact links'],
    'websites-1-9': 'Example answer',
  });

  // Neither the PDF nor a return to the review offers the same enquiry again, or asks for the PDF.
  await downloadPDF(page);
  await expect(page.getByRole('status')).toHaveText(c.alreadyReceived);
  await expect(page.locator('#questionnaire')).toContainText(c.readyReceivedText);
  await expect(page.locator('#questionnaire a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator('#questionnaire a[href*="wa.me"]')).toHaveCount(0);
  await expect(button(page, c.submit)).toHaveCount(0);
  await click(page, c.reviewTitle);
  await expect(page.getByRole('status')).toHaveText(c.alreadyReceived);
  await expect(button(page, c.submit)).toHaveCount(0);
  expect(submissions).toHaveLength(1);

  // A changed enquiry can be sent, with a new ID.
  await click(page, 'Edit: Anything else we should know?');
  await page.getByRole('textbox').fill('A different answer');
  await click(page, c.reviewTitle);
  await expect(page.getByRole('status')).toHaveText(c.submitChanged);
  await button(page, c.submit).click();
  await expect(heading(page)).toHaveText(c.submitted);
  expect(submissions).toHaveLength(2);
  expect(submissions[1].submissionId).not.toBe(submissions[0].submissionId);

  // Restoring the first answers restores the enquiry that was already received.
  await click(page, c.reviewTitle);
  await click(page, 'Edit: Anything else we should know?');
  await page.getByRole('textbox').fill('Example answer ');
  await click(page, c.reviewTitle);
  await expect(page.getByRole('status')).toHaveText(c.alreadyReceived);
  await expect(button(page, c.submit)).toHaveCount(0);
  expect(submissions).toHaveLength(2);
  expect(
    await page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)]),
  ).toEqual(['ftt:consent']);
});

test('the button is locked while submitting, and a failed submission keeps the answers', async ({
  page,
}) => {
  // The first reply is lost, the second is a refusal, and the third confirms the entry.
  const submissions = await mockScript(page, (count) =>
    count === 1 ? 'lost' : count === 2 ? { saved: false, reason: 'uncertain' } : saved,
  );
  let release = () => {};
  await page.route('https://enquiries.invalid/**', async (route) => {
    await new Promise<void>((resolve) => (release = resolve));
    await route.fallback();
  });
  await begin(page);
  await answerAll(page);
  await toReview(page);
  const answers = await page.locator('.review-row').allTextContents();
  for (const name of [c.submit, c.submitRetry]) {
    const requested = page.waitForRequest('https://enquiries.invalid/**');
    await button(page, name).click();
    await requested;
    await expect(button(page, c.submitting)).toBeDisabled();
    await expect(button(page, c.download)).toBeDisabled();
    await expect(page.getByRole('status')).toHaveText(c.submittingText);
    await expect
      .poll(() => (release(), page.getByRole('alert').textContent()))
      .toBe(c.submitFailed);
    await expect(heading(page)).toHaveText(c.reviewTitle);
    await expect(button(page, c.submitRetry)).toBeFocused();
    await expect(page.getByRole('link', { name: c.email })).toHaveCount(1);
    await expect(page.getByRole('link', { name: c.whatsapp })).toHaveCount(1);
    expect(await page.locator('.review-row').allTextContents()).toEqual(answers);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  // The visitor can still take a PDF, and retry from that screen.
  await downloadPDF(page);
  await button(page, c.submit).click();
  await expect.poll(() => (release(), heading(page).textContent())).toBe(c.submitted);
  expect(submissions).toHaveLength(3);
  expect(submissions[1]).toEqual(submissions[0]);
  expect(submissions[2]).toEqual(submissions[0]);
});

test('a refused enquiry is not described as safe to retry at once', async ({ page }) => {
  const submissions = await mockScript(page, (count) =>
    count === 1 ? { saved: false, reason: 'limited' } : saved,
  );
  await begin(page);
  await answerAll(page);
  await toReview(page);
  await button(page, c.submit).click();
  await expect(page.getByRole('alert')).toHaveText(c.submitRefused);
  await expect(button(page, c.submitRetry)).toBeFocused();
  await expect(page.getByRole('link', { name: c.email })).toHaveCount(1);
  await button(page, c.submitRetry).click();
  await expect(heading(page)).toHaveText(c.submitted);
  expect(submissions[1]).toEqual(submissions[0]);
});

test('a required text answer needs words, and the message says what to enter', async ({ page }) => {
  await mockScript(page);
  await begin(page, 'service=seo');
  for (let i = 0; i < 2; i++) {
    await page.locator('#active-question input').first().check();
    await click(page, 'Continue');
  }
  for (const value of ['', '   ', '-', 'Not provided']) {
    await page.getByRole('textbox').fill(value);
    await button(page, 'Continue').click();
    await expect(page.getByRole('alert')).toHaveText(c.errorRequiredText);
    await expect(page.getByRole('alert')).toBeFocused();
  }
  await page.getByRole('textbox').fill('Not sure');
  await click(page, 'Continue');
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '4');
});

test('WhatsApp alone is enough, and a number that stops being valid blocks submission', async ({
  page,
}) => {
  const submissions = await mockScript(page);
  await begin(page, 'service=mobile-apps');
  await answerAll(page, { whatsapp: '07700 900123' });
  await toReview(page);
  await click(page, 'Edit: How should we contact you?');
  await page.getByLabel(c.whatsappNumberLabel, { exact: true }).fill('12345');
  await click(page, 'Back');
  await expect(button(page, c.submit)).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText(c.submitMissing.answers);
  await downloadPDF(page); // A PDF is still available, and says it is unfinished.
  await expect(heading(page)).toHaveText(c.readyDraft);
  await expect(button(page, c.submit)).toBeDisabled();
  await click(page, c.completeMissing.answers);
  await page.getByLabel(c.whatsappNumberLabel, { exact: true }).fill('07700 900123');
  await click(page, c.reviewTitle);
  await button(page, c.submit).click();
  await expect(heading(page)).toHaveText(c.submitted);
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toMatchObject({ email: '', phone: '07700 900123' });
});

test('the detailed questionnaire needs one valid contact method before it can be submitted', async ({
  page,
}) => {
  const submissions = await mockScript(page);
  await begin(page, 'service=branding&stage=2&brief=short');
  await answerAll(page);
  await toReview(page);
  await expect(button(page, c.submit)).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText(c.submitMissing.contact);
  await downloadPDF(page);
  await expect(heading(page)).toHaveText(c.ready);
  await click(page, c.completeMissing.contact);
  const email = page.getByLabel(c.emailLabel, { exact: true });
  const phone = page.getByLabel(c.phone, { exact: true });
  await email.fill('not-an-email');
  await click(page, c.contactContinue);
  await expect(page.getByRole('alert')).toHaveText(c.emailError);
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAccessibleDescription(c.emailError);
  await email.fill('');
  await phone.fill('12345');
  await click(page, c.contactContinue);
  await expect(page.getByRole('alert')).toHaveText(c.phoneError);
  await expect(email).not.toHaveAttribute('aria-invalid');
  await expect(phone).toHaveAttribute('aria-invalid', 'true');
  await phone.fill('+44 7700 900123');
  await toReview(page);
  await button(page, c.submit).click();
  await expect(heading(page)).toHaveText(c.submitted);
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toMatchObject({ email: '', phone: '+44 7700 900123' });
});

for (const { id, name } of services)
  test(`${id}: a finished questionnaire is submitted under its service name`, async ({ page }) => {
    const submissions = await mockScript(page);
    await begin(page, `service=${id}`);
    await answerAll(page);
    await toReview(page);
    await button(page, c.submit).click();
    await expect(heading(page)).toHaveText(c.submitted);
    expect(submissions).toHaveLength(1);
    expect(submissions[0]).toMatchObject({ service: name, email: 'client@example.com', phone: '' });
  });

test('a promotional enquiry needs its eligibility answers and company details', async ({
  page,
}) => {
  test.skip(promoStatus === 'closed', 'No applications are accepted');
  const submissions = await mockScript(page);
  await page.goto('/promo/');
  await page.locator('#promo-start').click();
  await click(page, 'Begin');
  await expect(heading(page)).toHaveText('Is the business a UK limited company?');
  // A draft does not need the company details.
  await click(page, c.later);
  await downloadPDF(page);
  await expect(heading(page)).toHaveText(c.readyDraft);
  await click(page, c.resume);
  await answerAll(page);
  await click(page, c.contactContinue);
  await expect(page.getByRole('alert')).toHaveText(c.companyError);
  await page.getByLabel(c.company, { exact: true }).fill('Example Ltd');
  await page.getByLabel(c.companyNumber, { exact: true }).fill('SC123456');
  await toReview(page);
  expect(submissions).toEqual([]);
  await button(page, c.submit).click();
  await expect(heading(page)).toHaveText(c.submitted);
  expect(submissions).toHaveLength(1);
  expect(submissions[0].message).toMatch(
    /^Company name: Example Ltd\nUK company number: SC123456\nIs the business a UK limited company\?: Yes\n/,
  );
});

test('starting another enquiry clears the answers and the submitted state', async ({ page }) => {
  const submissions = await mockScript(page);
  await begin(page, 'service=websites');
  await answerAll(page);
  await toReview(page);
  await button(page, c.submit).click();
  await expect(heading(page)).toHaveText(c.submitted);
  await button(page, c.newProject).click();
  await button(page, c.leave).click();
  await page.locator('[data-start-service="websites"]').click();
  await enquirySettled(page);
  await click(page, 'Begin');
  await expect(page.locator('#active-question input:checked')).toHaveCount(0);
  await answerAll(page);
  await toReview(page);
  await expect(page.getByRole('status')).toHaveText(c.submitReady);
  expect(submissions).toHaveLength(1);
});

for (const width of [320, 375, 390, 430, 768, 1024, 1440])
  test(`review, failure, PDF and confirmation screens fit and stay accessible at ${width}px`, async ({
    page,
  }, info) => {
    test.setTimeout(120000);
    await mockScript(page, (count) => (count === 1 ? 'lost' : saved));
    await page.setViewportSize({ width, height: 900 });
    await begin(page);
    await answerAll(page, {
      email: `${'long.address.'.repeat(4)}name@${'subdomain.'.repeat(8)}example.com`,
      text: `A long answer. ${'x'.repeat(200)}\nhttps://example.com/${'path/'.repeat(40)}`,
    });
    await page.getByLabel(c.company, { exact: true }).fill('W'.repeat(150));
    await toReview(page);
    const check = async (screen: string) => {
      for (const theme of ['light', 'dark']) {
        await page.evaluate((value) => (document.documentElement.dataset.theme = value), theme);
        await restColours(page);
        const problems = await page.locator('#questionnaire').evaluate((root) => {
          const overflow = [...root.querySelectorAll<HTMLElement>('*')].filter((node) => {
            const box = node.getBoundingClientRect();
            return box.width && (box.left < -0.5 || box.right > innerWidth + 0.5);
          });
          const targets = [...root.querySelectorAll<HTMLElement>('button, a.button')];
          const wrapped = [...root.querySelectorAll('.review-row .button')].filter(
            (node) => node.getBoundingClientRect().height > 60,
          );
          const small = targets.filter((node) => {
            const box = node.getBoundingClientRect();
            return box.width < 44 || box.height < 44;
          });
          return {
            page: document.documentElement.scrollWidth > innerWidth,
            overflow: overflow.map((node) => node.outerHTML.slice(0, 80)),
            small: small.map((node) => node.textContent),
            wrapped: wrapped.length,
          };
        });
        expect(problems, `${screen}, ${theme}`).toEqual({
          page: false,
          overflow: [],
          small: [],
          wrapped: 0,
        });
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
        await page.screenshot({
          path: info.outputPath(`${screen}-${width}-${theme}.png`),
          fullPage: true,
        });
      }
    };
    // Submit Enquiry is the one filled button; the PDF is the secondary choice.
    const onePrimary = async (name: string) => {
      await expect(page.locator('#questionnaire .button.primary')).toHaveText([name]);
      await expect(
        page.locator('#questionnaire .quiz-actions').first().locator('.button').first(),
      ).toHaveText(name);
    };
    await onePrimary(c.submit);
    await check('review');
    await button(page, c.submit).click();
    await expect(page.getByRole('alert')).toHaveText(c.submitFailed);
    await onePrimary(c.submitRetry);
    await check('failed');
    await downloadPDF(page);
    await onePrimary(c.submit);
    await check('ready');
    await button(page, c.submit).click();
    await expect(heading(page)).toHaveText(c.submitted);
    await check('submitted');
  });
