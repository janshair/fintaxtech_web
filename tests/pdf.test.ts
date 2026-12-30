import { afterEach, it, expect, vi } from 'vitest';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import type { Journey } from '../src/lib/types';
import { quizCopy } from '../src/content/questionnaire';
const state = vi.hoisted(() => ({ status: 'available' }));
vi.mock('../src/content/promo', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/content/promo')>()),
  get promoStatus() {
    return state.status;
  },
}));
const written = vi.hoisted(() => [] as string[]);
vi.mock('../src/lib/pdf-font', async (importOriginal) => {
  const original = await importOriginal<typeof import('../src/lib/pdf-font')>();
  return {
    ...original,
    preparePDFText: (...args: Parameters<typeof original.preparePDFText>) => {
      written.push(args[1]);
      return original.preparePDFText(...args);
    },
  };
});
afterEach(() => vi.unstubAllGlobals());
const journey: Journey = {
  service: 'websites',
  stage: '1',
  short: false,
  promo: true,
  answers: {
    'promo-uk': 'Yes',
    'promo-recent': 'Yes',
    'promo-website': 'No',
    'websites-1-1': 'New business website',
    'websites-1-9': 'A clear and accessible website.',
  },
};
async function create(status: string, answers = journey.answers, submitted = false) {
  state.status = status;
  vi.stubGlobal('fetch', async (path: string) => new Response(await readFile(`public${path}`)));
  const { createPDF, supportsSecurePasswordProtection } = await import('../src/lib/pdf');
  expect(supportsSecurePasswordProtection).toBe(false);
  const blob = await createPDF({
    journey: { ...journey, answers },
    customer: [
      { label: 'Company name', value: 'Example Testing Ltd' },
      { label: 'UK company number', value: 'SC123456' },
    ],
    submitted,
  });
  const buffer = Buffer.from(await blob.arrayBuffer());
  expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
  await mkdir('test-results/pdf-unit', { recursive: true });
  await writeFile(`test-results/pdf-unit/${status}.pdf`, buffer);
  return buffer;
}
it('generates a real active campaign PDF using local assets', async () => {
  expect((await create('available')).length).toBeGreaterThan(10000);
});
it('asks for the enquiry only when it has not been received', async () => {
  for (const submitted of [false, true]) {
    written.length = 0;
    await create('available', journey.answers, submitted);
    expect(written.includes(quizCopy.pdfNextText)).toBe(!submitted);
    expect(written.includes(quizCopy.pdfNextSubmitted)).toBe(submitted);
  }
});
it('final-place status still allows a PDF without guaranteeing availability', async () => {
  expect((await create('final-place')).length).toBeGreaterThan(10000);
});
it('closed status removes campaign content from a stale journey', async () => {
  const active = await create('available');
  const closed = await create('closed');
  expect(closed.length).toBeLessThan(active.length);
});
it('unsupported customer glyphs fail instead of corrupting the PDF', async () => {
  await expect(create('closed', { 'websites-1-9': 'Unsupported: 𓀀' })).rejects.toThrow(
    'Unsupported PDF glyph',
  );
});
