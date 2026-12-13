import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// consulting-17 (Hartley & Lane, 3D). Content mirrors src/content/consulting-demo.ts:
// the areas list, each with a label, the problem in an owner's words and one
// line on how the consultant helps. The five 3D blocks keep their shapes and
// colours; extra areas are confirmed on the call.
const voice = {
  we: '“We”: a small team',
  i: '“I”: just me',
};

export const consulting17: TemplateBriefSchema = {
  id: 'consulting-17',
  prefix: 'consulting',
  files: {
    room: 'Photos of where you meet people (up to 4)',
    team: 'Photos of you or your team',
  },
  sections: [
    {
      title: 'What you help with',
      fields: [
        sampleChoice(
          'consultingAreasSource',
          'The areas you help owners with',
          'List 3 to 5 areas, each with a problem in an owner’s own words and one line on how you help. Please don’t add prices, results, client names, qualifications or promises about tax, legal or financial outcomes.',
        ),
        {
          id: 'consultingAreas',
          label: 'Your areas',
          type: 'rows',
          when: whenOwn('consultingAreasSource'),
          repeat: {
            title: (n) => `Area ${n}`,
            add: 'Add an area',
            remove: (n) => `Remove area ${n}`,
            min: 3,
            max: 5,
            fields: [
              {
                key: 'label',
                label: 'Area name, like Cash flow',
                type: 'text',
                maxLength: 28,
              },
              {
                key: 'problem',
                label: 'What an owner might say, in their words',
                type: 'text',
                maxLength: 70,
              },
              {
                key: 'help',
                label: 'How you help, in one line',
                type: 'text',
                maxLength: 120,
              },
            ],
          },
        },
        {
          id: 'consultingVoice',
          label: 'How your website should speak',
          type: 'single',
          options: Object.values(voice),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'consultingAreasSource', 'consultingAreas');
    return {
      areas: list?.map(({ label, problem, help }) => ({ label, problem, help })) ?? null,
      voice: optionKey(voice, answers.consultingVoice),
    };
  },
};
