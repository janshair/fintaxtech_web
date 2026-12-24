import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// electrical-24 (Upstairs Lights, 3D). Content mirrors
// src/content/electrical-demo.ts: the seven jobs, each with a name and one plain
// line. What the 3D board does for each one stays the same; the names and lines
// are the customer's.
const clients = {
  homes: 'Homes only',
  mixed: 'Homes, landlords and small businesses',
  business: 'Mostly businesses',
};

export const electrical24: TemplateBriefSchema = {
  id: 'electrical-24',
  prefix: 'electrical',
  files: {
    work: 'Photos of boards and jobs you’ve finished, with the owner’s permission (up to 8)',
    team: 'Photos of you, your team or the van',
  },
  sections: [
    {
      title: 'The jobs you take on',
      fields: [
        sampleChoice(
          'electricalServicesSource',
          'Your seven jobs',
          'One name and one line for each, in this order: fault finding, consumer unit upgrades, rewires, extra sockets and lighting, EV chargers, safety reports, outdoor power and lighting. Please don’t add prices, response times, registrations, insurance or grant claims here: we check those with you first.',
        ),
        {
          id: 'electricalServices',
          label: 'Your jobs',
          type: 'rows',
          when: whenOwn('electricalServicesSource'),
          repeat: {
            title: (n) => `Job ${n}`,
            add: 'Add a job',
            remove: (n) => `Remove job ${n}`,
            min: 7,
            max: 7,
            fields: [
              { key: 'label', label: 'Name, like Fault finding', type: 'text', maxLength: 34 },
              {
                key: 'line',
                label: 'What you tell customers about it, in one line',
                type: 'text',
                maxLength: 120,
              },
            ],
          },
        },
        {
          id: 'electricalClients',
          label: 'Who you really work for',
          type: 'single',
          options: Object.values(clients),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'electricalServicesSource', 'electricalServices');
    return {
      services: list?.map(({ label, line }) => ({ label, line })) ?? null,
      clients: optionKey(clients, answers.electricalClients),
    };
  },
};
