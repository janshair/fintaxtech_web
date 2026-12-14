import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// joinery-20 (Scribe & Shaving, 3D). Content mirrors src/content/joinery-demo.ts:
// the five pieces, each with a name and one plain line. The 3D models stay
// the same five (alcove shelves, wardrobe, table, window seat, bookcase);
// the names and lines are the customer's.
const visits = {
  home: 'We come and measure at the customer’s home',
  photos: 'Customers send sizes and photos first, then we visit',
  workshop: 'Customers come to the workshop first',
};

export const joinery20: TemplateBriefSchema = {
  id: 'joinery-20',
  prefix: 'joinery',
  files: {
    work: 'Photos of pieces you’ve made (up to 6)',
    team: 'Photos of you, your team or the workshop',
  },
  sections: [
    {
      title: 'What you make',
      fields: [
        sampleChoice(
          'joineryPiecesSource',
          'Your five pieces',
          'One name and one line for each, in this order: alcove shelves, wardrobe, dining table, window seat, bookcase. Please don’t add prices, lead times, guarantees or claims about timber sourcing here: we check those with you first.',
        ),
        {
          id: 'joineryPieces',
          label: 'Your pieces',
          type: 'rows',
          when: whenOwn('joineryPiecesSource'),
          repeat: {
            title: (n) => `Piece ${n}`,
            add: 'Add a piece',
            remove: (n) => `Remove piece ${n}`,
            min: 5,
            max: 5,
            fields: [
              { key: 'label', label: 'Name, like Alcove shelves', type: 'text', maxLength: 28 },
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
          id: 'joineryVisits',
          label: 'How measuring visits really work',
          type: 'single',
          options: Object.values(visits),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'joineryPiecesSource', 'joineryPieces');
    return {
      pieces: list?.map(({ label, line }) => ({ label, line })) ?? null,
      visits: optionKey(visits, answers.joineryVisits),
    };
  },
};
