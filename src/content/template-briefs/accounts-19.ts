import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// accounts-19 (Kettle & Ledger, 3D). Content mirrors src/content/accounts-demo.ts:
// the services list, each with a label and one plain line. The binder keeps
// its five tabs (Receipts, Bank, Sales, Wages, Tax); extra services are
// confirmed on the call.
const meet = {
  all: 'Video, phone and in person',
  remote: 'Video and phone only',
  person: 'In person and phone only',
};

export const accounts19: TemplateBriefSchema = {
  id: 'accounts-19',
  prefix: 'accounts',
  files: {
    office: 'Photos of where you meet clients (up to 4)',
    team: 'Photos of you or your team',
  },
  sections: [
    {
      title: 'What you help with',
      fields: [
        sampleChoice(
          'accountsServicesSource',
          'The services you offer',
          'List 3 to 7 services, each with one line in plain English. Please don’t add prices, tax rates, deadlines, savings or refund promises, or professional body or software partner claims here: we check those with you first.',
        ),
        {
          id: 'accountsServices',
          label: 'Your services',
          type: 'rows',
          when: whenOwn('accountsServicesSource'),
          repeat: {
            title: (n) => `Service ${n}`,
            add: 'Add a service',
            remove: (n) => `Remove service ${n}`,
            min: 3,
            max: 7,
            fields: [
              { key: 'label', label: 'Service, like Payroll', type: 'text', maxLength: 34 },
              {
                key: 'line',
                label: 'What you tell clients, in one line',
                type: 'text',
                maxLength: 120,
              },
            ],
          },
        },
        {
          id: 'accountsMeet',
          label: 'How clients can talk to you',
          type: 'single',
          options: Object.values(meet),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const list = rowValues(answers, rows, 'accountsServicesSource', 'accountsServices');
    return {
      services: list?.map(({ label, line }) => ({ label, line })) ?? null,
      meet: optionKey(meet, answers.accountsMeet),
    };
  },
};
