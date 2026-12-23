import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// grooming-23 (The Big Shake, 3D). Content mirrors src/content/grooming-demo.ts:
// the seven grooms, each with a name and one plain line. What the 3D dog does
// for each one stays the same; the names and lines are the customer's.
const visits = {
  dropoff: 'Owners drop the dog off and collect it later',
  wait: 'Owners can stay while we work',
  mobile: 'We go to them in a van',
};

export const grooming23: TemplateBriefSchema = {
  id: 'grooming-23',
  prefix: 'grooming',
  files: {
    work: 'Photos of dogs you’ve groomed, with their owners’ permission (up to 8)',
    team: 'Photos of you, your team or your salon',
  },
  sections: [
    {
      title: 'The grooms you do',
      fields: [
        sampleChoice(
          'groomingServicesSource',
          'Your seven grooms',
          'One name and one line for each, in this order: full groom, bath and brush, puppy’s first groom, tidy-up trim, nail trim, de-shed treatment, hand-stripping. Please don’t add prices, times, qualifications, insurance or health claims here: we check those with you first.',
        ),
        {
          id: 'groomingServices',
          label: 'Your grooms',
          type: 'rows',
          when: whenOwn('groomingServicesSource'),
          repeat: {
            title: (n) => `Groom ${n}`,
            add: 'Add a groom',
            remove: (n) => `Remove groom ${n}`,
            min: 7,
            max: 7,
            fields: [
              { key: 'label', label: 'Name, like Bath and brush', type: 'text', maxLength: 28 },
              {
                key: 'line',
                label: 'What you tell owners about it, in one line',
                type: 'text',
                maxLength: 110,
              },
            ],
          },
        },
        {
          id: 'groomingVisits',
          label: 'How a groom really works',
          type: 'single',
          options: Object.values(visits),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'groomingServicesSource', 'groomingServices');
    return {
      services: list?.map(({ label, line }) => ({ label, line })) ?? null,
      visits: optionKey(visits, answers.groomingVisits),
    };
  },
};
