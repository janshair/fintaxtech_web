import type { TemplateBriefSchema } from './index';
import { rowValues, sampleChoice, whenOwn } from './shared';

// dental-26 (Hushwell, 3D). Content mirrors src/content/dental-demo.ts: the
// eight treatments, each with a name and one or two plain sentences. What the 3D
// tooth does for each one stays the same.
export const dental26: TemplateBriefSchema = {
  id: 'dental-26',
  prefix: 'dental',
  files: {
    practice:
      'Photos of the practice: the front door, the waiting room and the team, with permission',
  },
  sections: [
    {
      title: 'The treatments you offer',
      fields: [
        sampleChoice(
          'dentalTreatmentsSource',
          'Your eight treatments',
          'One name and a line or two for each, in this order: check-ups, hygienist, fillings, crowns, implants, whitening, clear aligners, emergencies. Please don’t add prices, results, qualifications, registrations or brand names here: we check those with you first.',
        ),
        {
          id: 'dentalTreatments',
          label: 'Your treatments',
          type: 'rows',
          when: whenOwn('dentalTreatmentsSource'),
          repeat: {
            title: (n) => `Treatment ${n}`,
            add: 'Add a treatment',
            remove: (n) => `Remove treatment ${n}`,
            min: 8,
            max: 8,
            fields: [
              { key: 'name', label: 'Name, like Check-ups', type: 'text', maxLength: 28 },
              {
                key: 'line',
                label: 'How you’d explain it to a patient, in a sentence or two',
                type: 'text',
                maxLength: 180,
              },
            ],
          },
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'dentalTreatmentsSource', 'dentalTreatments');
    return { treatments: list?.map(({ name, line }) => ({ name, line })) ?? null };
  },
};
