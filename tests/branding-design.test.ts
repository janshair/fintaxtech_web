import { expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { brandingDesignQuestion as question } from '../src/content/branding-design';
import { questionSets } from '../src/content/questions';
import { logoStyles } from '../src/content/branding-gallery';
import { visibleQuestions, visibleSummary, pruneHiddenAnswers } from '../src/lib/rules';
import { validateQuestion } from '../src/lib/validation';
import type { Journey } from '../src/lib/types';

it('accepts several logo structures in the detailed branding enquiry', () => {
  const structure = questionSets.branding['2'].find(({ id }) => id === 'branding-2-2')!;
  const answer = (value: string[]) => validateQuestion(structure, { [structure.id]: value });
  expect(answer(['Wordmark', 'Emblem or badge'])).toBeNull();
  expect(answer(['Not sure'])).toBeNull();
  expect(answer(['Wordmark', 'Not sure'])).toBeTruthy();
  expect(answer([])).toBeTruthy();
});

it('replaces the redundant first question with the illustrated design choices and deferred guidance options in second position', async () => {
  const journey: Journey = {
    service: 'branding',
    stage: '1',
    answers: { 'branding-1-1': 'Logo only' },
    short: false,
    promo: false,
  };
  expect(visibleQuestions(journey).map((q) => q.id)).toEqual([
    'branding-1-2',
    'branding-1-design',
    'branding-1-4',
    'branding-1-7',
    'branding-1-8',
  ]);
  expect(question.options).toEqual([
    'Skeuomorphism',
    'Neomorphism',
    'Glassmorphism',
    'Claymorphism',
    'Minimalism',
    'Maximalism',
    'Brutalism',
    'Liquid Glass',
    'Spatial UI',
    'Flat design',
    'Geometric',
    'Retro / Vintage',
    'Hand-drawn / Organic',
    'Typographic',
    'Illustrative / Mascot',
    'Luxury / Elegant',
    'Abstract',
    'Not sure — help me choose',
    'Other — share a reference later',
  ]);
  expect(Object.keys(question.examples!)).toEqual(question.options!.slice(0, -2));
  expect(validateQuestion(question, journey.answers)).toBeTruthy();
  for (const option of question.options!) {
    journey.answers[question.id] = [option];
    expect(validateQuestion(question, journey.answers)).toBeNull();
    expect(pruneHiddenAnswers(journey)).toEqual({ [question.id]: [option] });
    expect(visibleSummary(journey)).toEqual([{ label: 'Choose desired design', value: option }]);
    const example = question.examples![option];
    if (!example) {
      expect(['Not sure — help me choose', 'Other — share a reference later']).toContain(option);
      continue;
    }
    expect(example.alt.length).toBeGreaterThan(15);
    expect(example.credit).toBeTruthy();
    const guide = logoStyles.find(({ style }) => style === option);
    expect(guide).toBeDefined();
    expect(example.guide).toBe(`/templates/branding/logo/${guide!.slug}/`);
    const bytes = await readFile(`public${example.image}`);
    expect(bytes.byteLength).toBeGreaterThan(1000);
    if (example.image.endsWith('.webp')) {
      expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
      expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
    }
  }
  const several = ['Minimalism', 'Maximalism', 'Other — share a reference later'];
  journey.answers[question.id] = several;
  expect(validateQuestion(question, journey.answers)).toBeNull();
  expect(visibleSummary(journey)).toEqual([
    { label: 'Choose desired design', value: several.join(', ') },
  ]);
  journey.answers[question.id] = ['Minimalism', 'Not sure — help me choose'];
  expect(validateQuestion(question, journey.answers)).toBeTruthy();
  journey.answers[question.id] = [];
  expect(validateQuestion(question, journey.answers)).toBeTruthy();
  journey.answers[question.id] = ['Unknown'];
  expect(validateQuestion(question, journey.answers)).toBeTruthy();
});
