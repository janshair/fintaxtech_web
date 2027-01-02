import type { TemplateBriefSchema } from './index';
import { rowValues, sampleChoice, whenOwn } from './shared';

// physio-28 (Give & Take, 3D). Content mirrors src/content/physio-demo.ts: the seven
// things people come in with, each with a name and one or two plain sentences.
// Which joint stands on the page for each one stays the same.
export const physio28: TemplateBriefSchema = {
  id: 'physio-28',
  prefix: 'physio',
  files: {
    clinic: 'Photos of the clinic: the front door, the waiting area and the rooms',
  },
  sections: [
    {
      title: 'What you help with',
      fields: [
        sampleChoice(
          'physioHelpSource',
          'The seven things you help with',
          'One name and a line or two for each, in this order: knees, shoulders, ankles and feet, backs and necks, sports injuries, after an operation, desk and work aches. Please don’t add prices, offers, results, recovery times, medical conditions, qualifications or registrations here: we check those with you first.',
        ),
        {
          id: 'physioHelp',
          label: 'What you help with',
          type: 'rows',
          when: whenOwn('physioHelpSource'),
          repeat: {
            title: (n) => `Area ${n}`,
            add: 'Add an area',
            remove: (n) => `Remove area ${n}`,
            min: 7,
            max: 7,
            fields: [
              { key: 'name', label: 'Name, like Ankles and feet', type: 'text', maxLength: 28 },
              {
                key: 'line',
                label: 'What you’d say to someone about it, in a sentence or two',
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
    const list = rowValues(answers, rows, 'physioHelpSource', 'physioHelp');
    return { help: list?.map(({ name, line }) => ({ name, line })) ?? null };
  },
};
