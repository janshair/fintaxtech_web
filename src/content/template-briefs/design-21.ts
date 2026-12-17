import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// design-21 (Kern & Cut, 3D). Content mirrors src/content/design-demo.ts: the
// design and video services, each with a name and one plain line. Each row
// keeps the face of the brand block (and the clip settings) of the template's
// service in the same position; the names and lines are the customer's.
const offer = {
  both: 'Design and video',
  design: 'Design only',
  video: 'Video only',
};
const serviceRows = (id: string, what: string, count: number) => ({
  id,
  label: `Your ${what} services`,
  type: 'rows' as const,
  when: whenOwn(id + 'Source'),
  repeat: {
    title: (n: number) => `${what[0].toUpperCase() + what.slice(1)} service ${n}`,
    add: 'Add a service',
    remove: (n: number) => `Remove service ${n}`,
    min: count,
    max: count,
    fields: [
      { key: 'label', label: 'Name, like Logo animations', type: 'text' as const, maxLength: 40 },
      {
        key: 'line',
        label: 'What you tell customers about it, in one line',
        type: 'text' as const,
        maxLength: 110,
      },
    ],
  },
});

export const design21: TemplateBriefSchema = {
  id: 'design-21',
  prefix: 'design',
  files: {
    work: 'Finished work you have permission to show (up to 8)',
    team: 'A photo of you or your studio',
  },
  sections: [
    {
      title: 'What you make',
      fields: [
        {
          id: 'designOffer',
          label: 'What you really offer',
          type: 'single',
          options: Object.values(offer),
        },
        sampleChoice(
          'designServicesSource',
          'Your six design services',
          'One name and one line each, in this order: identities, guidelines, social graphics, packaging, signage, digital assets. Please don’t add prices, turnaround times, revision counts or client names here: we check those with you first.',
        ),
        serviceRows('designServices', 'design', 6),
        sampleChoice(
          'designVideoServicesSource',
          'Your seven video services',
          'In this order: short vertical videos, long-form edits, promos, logo animations, captions, event highlights, grading and sound. No view counts or results, please.',
        ),
        serviceRows('designVideoServices', 'video', 7),
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const pick = (source: string, id: string) =>
      rowValues(answers, rows, source, id)?.map(({ label, line }) => ({ label, line })) ?? null;
    return {
      design: pick('designServicesSource', 'designServices'),
      video: pick('designVideoServicesSource', 'designVideoServices'),
      offer: optionKey(offer, answers.designOffer),
    };
  },
};
