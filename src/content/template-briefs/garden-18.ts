import type { BriefField } from '../../lib/client-brief/types';
import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// garden-18 (Bramble & Edge, 3D). Content mirrors src/content/garden-demo.ts:
// two lists of jobs, "Keeping it tidy" and "Making it new", each with a label
// and one line. The 3D garden keeps its own features (lawn, patio, decking,
// fencing, planting, path, raised beds); anything else is confirmed on the call.
const scope = {
  both: 'Garden care and landscaping',
  care: 'Garden care only: no patios, decking or fencing',
  build: 'Landscaping only',
};
const rows = (id: string, source: string, label: string, add: string): BriefField => ({
  id,
  label,
  type: 'rows',
  when: whenOwn(source),
  repeat: {
    title: (n: number) => `Job ${n}`,
    add,
    remove: (n: number) => `Remove job ${n}`,
    min: 2,
    max: 6,
    fields: [
      { key: 'label', label: 'Job name, like Hedge trimming', type: 'text', maxLength: 28 },
      { key: 'line', label: 'What you tell customers, in one line', type: 'text', maxLength: 110 },
    ],
  },
});

export const garden18: TemplateBriefSchema = {
  id: 'garden-18',
  prefix: 'garden',
  files: {
    work: 'Photos of gardens you’ve worked on (up to 6)',
    team: 'Photos of you or your team',
  },
  sections: [
    {
      title: 'Your garden work',
      fields: [
        {
          id: 'gardenScope',
          label: 'What you do',
          type: 'single',
          options: Object.values(scope),
        },
        sampleChoice(
          'gardenTidySource',
          'Keeping it tidy: your regular jobs',
          'List 2 to 6 jobs, in your own words. Please don’t add prices, insurance, qualifications, guarantees or claims about being green here.',
        ),
        rows('gardenTidy', 'gardenTidySource', 'Your regular jobs', 'Add a job'),
        sampleChoice(
          'gardenNewSource',
          'Making it new: your landscaping jobs',
          'List 2 to 6 jobs, in your own words. Same rule: no prices, guarantees or claims about standards.',
        ),
        rows('gardenNew', 'gardenNewSource', 'Your landscaping jobs', 'Add a job'),
      ],
    },
  ],
  toTemplateData(answers, rowState) {
    const tidy = rowValues(answers, rowState, 'gardenTidySource', 'gardenTidy');
    const made = rowValues(answers, rowState, 'gardenNewSource', 'gardenNew');
    return {
      tidyServices: tidy?.map(({ label, line }) => ({ label, line })) ?? null,
      newServices: made?.map(({ label, line }) => ({ label, line })) ?? null,
      scope: optionKey(scope, answers.gardenScope),
    };
  },
};
