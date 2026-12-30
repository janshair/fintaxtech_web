import { afterEach, expect, it, vi } from 'vitest';
import type { ProjectEnquiry, Receipt } from '../src/lib/enquiry-delivery';
import { closePage, directAds, ga4, openPage } from './mocks/tracking';

const enquiry: ProjectEnquiry = {
  type: 'project',
  status: 'complete',
  name: 'Private Name',
  email: 'private@example.com',
  phone: '',
  service: 'Website Design and Development',
  form: 'websites-1',
  answers: '{"websites-1-1":"private answer"}',
  message: 'One: a\nTwo: b\nThree: private answer',
};
const changed = { ...enquiry, message: enquiry.message + ' changed' };
let page: Awaited<ReturnType<typeof openPage>>;
const leads = () => page.events('generate_lead');
const receipt = (status: 'saved' | 'repeated', reference = 'FTT-1A2B3C4D5E') => ({
  status,
  reference,
});

afterEach(closePage);

async function setup(consent: boolean, options: Parameters<typeof openPage>[0] = {}) {
  page = await openPage({ canonical: '/enquiry/', ...options });
  const { createSubmitter } = await import('../src/lib/enquiry-submission');
  page.allow(consent, consent);
  let count = 0;
  const send = vi.fn(
    async (_enquiry: unknown, _id: string): Promise<Receipt<'saved' | 'repeated'>> =>
      receipt('saved', `FTT-${String(++count).padStart(10, '0')}`),
  );
  return { send, submitter: createSubmitter(send) };
}

it('shares one request between two clicks and never repeats a received enquiry', async () => {
  const { send, submitter } = await setup(true);
  const first = submitter.submit(enquiry);
  expect(submitter.busy()).toBe(true);
  expect(submitter.received(enquiry)).toBe(false);
  await Promise.all([first, submitter.submit(enquiry)]);
  await submitter.submit({ ...enquiry });
  expect(send).toHaveBeenCalledOnce();
  expect(submitter.busy()).toBe(false);
  expect(submitter.received(enquiry)).toBe(true);
  expect(leads()).toHaveLength(1);
});

it('reports a failure, retries with the same ID and records one lead only once confirmed', async () => {
  const { send, submitter } = await setup(true);
  send.mockRejectedValueOnce(new Error('lost')).mockRejectedValueOnce(new Error('lost'));
  await expect(submitter.submit(enquiry)).rejects.toThrow('lost');
  await expect(submitter.submit(enquiry)).rejects.toThrow('lost');
  expect(submitter.received(enquiry)).toBe(false);
  expect(leads()).toHaveLength(0);
  await submitter.submit(enquiry);
  expect(new Set(send.mock.calls.map(([, id]) => id)).size).toBe(1);
  expect(leads()).toHaveLength(1);
});

it('uses a new ID for changed answers, and the first ID when they are changed back', async () => {
  const { send, submitter } = await setup(true);
  send.mockRejectedValueOnce(new Error('lost'));
  await expect(submitter.submit(enquiry)).rejects.toThrow();
  await submitter.submit(changed);
  await submitter.submit(enquiry);
  const [first, second, third] = send.mock.calls.map(([, id]) => id);
  expect(second).not.toBe(first);
  expect(third).toBe(first);
  // A corrected version is still the same lead.
  expect(leads()).toHaveLength(1);
  submitter.reset();
  await submitter.submit(changed);
  expect(send.mock.calls[3][1]).not.toBe(second);
  expect(leads()).toHaveLength(2);
});

it('does not count an enquiry that was already saved before the page was reloaded', async () => {
  const { send, submitter } = await setup(true);
  send.mockResolvedValueOnce(receipt('repeated'));
  await submitter.submit(enquiry);
  expect(submitter.received(enquiry)).toBe(true);
  await submitter.submit(changed);
  expect(leads()).toHaveLength(0);
  submitter.reset();
  await submitter.submit(changed);
  expect(leads()).toHaveLength(1);
});

it('keeps requests for different enquiries apart', async () => {
  const { send, submitter } = await setup(true);
  let finish = (_result: Receipt<'saved'>) => {};
  send.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
  const first = submitter.submit(enquiry);
  await submitter.submit(changed);
  expect(send).toHaveBeenCalledTimes(2);
  expect(submitter.received(changed)).toBe(true);
  expect(submitter.received(enquiry)).toBe(false);
  // A late answer for a journey that was left does not count against the next one.
  submitter.reset();
  finish({ status: 'saved' });
  await first;
  expect(submitter.anyReceived()).toBe(false);
  await submitter.submit({ ...enquiry, message: 'Another project' });
  expect(leads()).toHaveLength(2);
});

it('delivers without tracking when analytics is rejected', async () => {
  const { send, submitter } = await setup(false);
  await submitter.submit(enquiry);
  expect(send).toHaveBeenCalledOnce();
  expect(submitter.received(enquiry)).toBe(true);
  expect(page.calls).toEqual([]);
});

it('never passes answers or contact details to analytics', async () => {
  const { submitter } = await setup(true);
  await submitter.submit(enquiry);
  expect(leads()).toHaveLength(1);
  expect(JSON.stringify(page.calls)).not.toMatch(/private/i);
});

it('reports the service and, in direct mode, one Google Ads conversion for one enquiry', async () => {
  const { send, submitter } = await setup(true, { env: { ...ga4, ...directAds } });
  send.mockRejectedValueOnce(new Error('lost'));
  await expect(submitter.submit(enquiry)).rejects.toThrow('lost');
  expect(page.events('conversion')).toEqual([]);
  await Promise.all([submitter.submit(enquiry), submitter.submit(enquiry)]);
  await submitter.submit(changed);
  expect(leads()).toEqual([
    expect.objectContaining({ lead_type: 'project_enquiry', service: 'websites' }),
  ]);
  expect(page.events('conversion')).toEqual([
    expect.objectContaining({
      send_to: 'AW-123456789/enquiry_label',
      transaction_id: 'FTT-0000000001',
    }),
  ]);
});

it('confirms an enquiry even when the Google tag throws', async () => {
  const { submitter } = await setup(true, {
    gtag: () => {
      throw new Error('Blocked');
    },
  });
  await submitter.submit(enquiry);
  expect(submitter.received(enquiry)).toBe(true);
});
