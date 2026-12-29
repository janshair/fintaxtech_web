import type { TemplateBriefSchema } from './index';
import { rowValues, sampleChoice, whenOwn } from './shared';

// photography-25 (Shoot by Inse, 3D). Content mirrors
// src/content/photography-demo.ts: the eight kinds of shoot, each with a name
// and one plain line. The lens the 3D camera wears for each one stays the same.
export const photography25: TemplateBriefSchema = {
  id: 'photography-25',
  prefix: 'photography',
  files: {
    work: 'Your best photos, two to four for each kind of shoot, with permission from everyone in them',
    portrait: 'A photo of you, if you can bear it',
  },
  sections: [
    {
      title: 'The shoots you take on',
      fields: [
        sampleChoice(
          'photographyShootsSource',
          'Your eight kinds of shoot',
          'One name and one line for each, in this order: portraits, families, headshots, weddings, events, products, food, property. Please don’t add prices, turnaround times, image counts, awards or qualifications here: we check those with you first.',
        ),
        {
          id: 'photographyShoots',
          label: 'Your shoots',
          type: 'rows',
          when: whenOwn('photographyShootsSource'),
          repeat: {
            title: (n) => `Shoot ${n}`,
            add: 'Add a shoot',
            remove: (n) => `Remove shoot ${n}`,
            min: 8,
            max: 8,
            fields: [
              { key: 'name', label: 'Name, like Weddings', type: 'text', maxLength: 24 },
              {
                key: 'line',
                label: 'What you’d tell a nervous client about it, in one line',
                type: 'text',
                maxLength: 130,
              },
            ],
          },
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'photographyShootsSource', 'photographyShoots');
    return { shoots: list?.map(({ name, line }) => ({ name, line })) ?? null };
  },
};
