import type { TemplateBriefSchema } from './index';
import { devices } from '../repairs-demo';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// repairs-15 (Spudger & Co, 3D). Content mirrors src/content/repairs-demo.ts:
// the "What comes through the door" lines, each pointing at a device. The 3D
// parts and problems per device are confirmed on the call.
const booking = {
  both: 'Drop-off or wait in store',
  dropoff: 'Drop-off only',
  walkin: 'Walk in, no booking',
};

export const repairs15: TemplateBriefSchema = {
  id: 'repairs-15',
  prefix: 'repairs',
  files: {
    work: 'Bench or repair photos (up to 6)',
    premises: 'Shopfront or counter photos',
    team: 'Team photos',
  },
  sections: [
    {
      title: 'Your repairs',
      fields: [
        sampleChoice(
          'repairsFixesSource',
          'Common repairs',
          'List 4 to 8 repairs you do often, in your own words. Please don’t promise repair times, prices, warranties or success rates here.',
        ),
        {
          id: 'repairsFixes',
          label: 'Your repairs',
          type: 'rows',
          when: whenOwn('repairsFixesSource'),
          repeat: {
            title: (n) => `Repair ${n}`,
            add: 'Add a repair',
            remove: (n) => `Remove repair ${n}`,
            min: 4,
            max: 8,
            fields: [
              {
                key: 'device',
                label: 'Device',
                type: 'single',
                options: devices.map((d) => d.label),
              },
              { key: 'q', label: 'The problem, like Cracked screen?', type: 'text', maxLength: 40 },
              {
                key: 'a',
                label: 'What you tell customers, in one or two lines',
                type: 'text',
                maxLength: 100,
              },
            ],
          },
        },
        {
          id: 'repairsBooking',
          label: 'How customers bring things in',
          type: 'single',
          options: Object.values(booking),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const fixes = rowValues(answers, rows, 'repairsFixesSource', 'repairsFixes');
    return {
      fixes:
        fixes?.map(({ device, q, a }) => ({
          device: devices.find((d) => d.label === device)?.id ?? 'phone',
          q,
          a,
        })) ?? null,
      booking: optionKey(booking, answers.repairsBooking),
    };
  },
};
