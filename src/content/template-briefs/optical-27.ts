import type { TemplateBriefSchema } from './index';
import { rowValues, sampleChoice, whenOwn } from './shared';

// optical-27 (Small Print, 3D). Content mirrors src/content/optical-demo.ts: the
// six things an optician does, each with a name and one or two plain sentences.
// What the 3D glasses do for each one stays the same.
export const optical27: TemplateBriefSchema = {
  id: 'optical-27',
  prefix: 'optical',
  files: {
    shop: 'Photos of the shop: the window, the counter and the frames you’re proudest of',
  },
  sections: [
    {
      title: 'What you do',
      fields: [
        sampleChoice(
          'opticalServicesSource',
          'Your six services',
          'One name and a line or two for each, in this order: eye examinations, contact lenses, frame styling, prescription sunglasses, adjustments and repairs, collections. Please don’t add prices, offers, results, qualifications, registrations or brand names here: we check those with you first.',
        ),
        {
          id: 'opticalServices',
          label: 'Your services',
          type: 'rows',
          when: whenOwn('opticalServicesSource'),
          repeat: {
            title: (n) => `Service ${n}`,
            add: 'Add a service',
            remove: (n) => `Remove service ${n}`,
            min: 6,
            max: 6,
            fields: [
              { key: 'name', label: 'Name, like Eye examinations', type: 'text', maxLength: 28 },
              {
                key: 'line',
                label: 'How you’d explain it to a customer, in a sentence or two',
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
    const list = rowValues(answers, rows, 'opticalServicesSource', 'opticalServices');
    return { services: list?.map(({ name, line }) => ({ name, line })) ?? null };
  },
};
