import type { TemplateBriefSchema } from './index';
import { optionKey, price, rowValues, sampleChoice, whenOwn } from './shared';

// pasta-14 (Saucy Shapes, 3D). Content mirrors src/content/pasta-demo.ts: six
// signature bowls with a name and one line each. The builder's sauces, pasta
// shapes and toppings are confirmed on the call, as they drive the 3D bowl.
const ordering = {
  collection: 'Order ahead for collection',
  delivery: 'Delivery apps, like Deliveroo or Just Eat',
  both: 'Both',
  neither: 'Neither — walk in and order',
};

export const pasta14: TemplateBriefSchema = {
  id: 'pasta-14',
  prefix: 'pasta',
  files: {
    menu: 'Food photos (up to 8)',
    premises: 'Shop or counter photos',
    team: 'Team photos',
  },
  sections: [
    {
      title: 'Your bowls',
      fields: [
        sampleChoice(
          'pastaMenuSource',
          'Signature bowls',
          'List 4 to 6 bowls. Say what is in each one; please don’t add health or nutrition claims.',
        ),
        {
          id: 'pastaMenu',
          label: 'Your bowls',
          type: 'rows',
          when: whenOwn('pastaMenuSource'),
          repeat: {
            title: (n) => `Bowl ${n}`,
            add: 'Add a bowl',
            remove: (n) => `Remove bowl ${n}`,
            min: 4,
            max: 6,
            fields: [
              { key: 'name', label: 'Bowl name, like The Big Peri', type: 'text', maxLength: 24 },
              {
                key: 'line',
                label: 'What’s in it, in one line',
                type: 'text',
                maxLength: 90,
              },
              { key: 'price', label: 'Price', type: 'text', maxLength: 12, format: price },
            ],
          },
        },
        {
          id: 'pastaOrdering',
          label: 'Ordering',
          type: 'single',
          options: Object.values(ordering),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const menu = rowValues(answers, rows, 'pastaMenuSource', 'pastaMenu');
    return {
      menu: menu?.map(({ name, line, price }) => ({ name, line, price })) ?? null,
      ordering: optionKey(ordering, answers.pastaOrdering),
    };
  },
};
