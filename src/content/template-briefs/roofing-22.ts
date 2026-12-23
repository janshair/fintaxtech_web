import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// roofing-22 (Tingle & Batten, 3D). Content mirrors src/content/roofing-demo.ts:
// the seven services, each with a name and one plain line. The part of the 3D
// roof each one shows stays the same; the names and lines are the customer's.
const visits = {
  visit: 'We come and look, then write down what we found',
  photos: 'Customers send photos from the ground first, then we visit',
  call: 'We talk it through on the phone first, then visit',
};

export const roofing22: TemplateBriefSchema = {
  id: 'roofing-22',
  prefix: 'roofing',
  files: {
    work: 'Photos of roofs you’ve worked on (up to 8)',
    team: 'Photos of you, your team or the van',
  },
  sections: [
    {
      title: 'The roofs you work on',
      fields: [
        sampleChoice(
          'roofingServicesSource',
          'Your seven services',
          'One name and one line for each, in this order: repairs and leaks, new and replacement roofs, flat roofs, gutters, chimneys and flashing, roof windows, moss and cleaning. Please don’t add prices, guarantees, insurance or membership claims here: we check those with you first.',
        ),
        {
          id: 'roofingServices',
          label: 'Your services',
          type: 'rows',
          when: whenOwn('roofingServicesSource'),
          repeat: {
            title: (n) => `Service ${n}`,
            add: 'Add a service',
            remove: (n) => `Remove service ${n}`,
            min: 7,
            max: 7,
            fields: [
              { key: 'label', label: 'Name, like Repairs and leaks', type: 'text', maxLength: 32 },
              {
                key: 'line',
                label: 'What you tell customers about it, in one line',
                type: 'text',
                maxLength: 110,
              },
            ],
          },
        },
        {
          id: 'roofingVisits',
          label: 'How a roof check really starts',
          type: 'single',
          options: Object.values(visits),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'roofingServicesSource', 'roofingServices');
    return {
      services: list?.map(({ label, line }) => ({ label, line })) ?? null,
      visits: optionKey(visits, answers.roofingVisits),
    };
  },
};
