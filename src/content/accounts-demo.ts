// Change these hex codes and the whole template recolours.
export const THEME = {
  brand: '#1e2230', // main colour: text, buttons, header, footer (Ink)
  accent: '#b2431f', // highlight colour: links, focus rings, the card stamp (Tomato ink)
};

// The five sections of the binder. Each tab colour is fixed and is not part of
// THEME. `ink` is a deeper shade of the same colour that passes AA as text on
// the paper page; tab labels themselves are always set in ink on the colour.
export const tabs = [
  {
    id: 'receipts',
    label: 'Receipts',
    colour: '#ea6440',
    ink: '#b2431f',
    line: 'Paper or photographed, each one matched to what it paid for.',
  },
  {
    id: 'bank',
    label: 'Bank',
    colour: '#6a90e3',
    ink: '#3a62b8',
    line: 'Every line matched, so nothing gets missed.',
  },
  {
    id: 'sales',
    label: 'Sales',
    colour: '#f2a541',
    ink: '#86561a',
    line: 'Invoices out, money in, and a note of who still owes you.',
  },
  {
    id: 'wages',
    label: 'Wages',
    colour: '#3baa87',
    ink: '#267a60',
    line: 'Payslips worked out from the hours and pay you send us.',
  },
  {
    id: 'tax',
    label: 'Tax',
    colour: '#e07aa8',
    ink: '#a3456f',
    line: 'Returns put together from all of the above, and gone through with you before they’re sent.',
  },
] as const;
export type TabId = (typeof tabs)[number]['id'];

// WHAT WE DO, and the same list for step 2 of SORT IT. `tab` is the binder
// section it lives behind; `short` is what is printed on its divider tab.
// Switching accountant has no section of its own: it lifts the whole lot.
export const services = [
  {
    id: 'bookkeeping',
    label: 'Bookkeeping',
    short: 'Books',
    tab: 'receipts',
    line: 'Receipts, bank lines and invoices recorded every month, so there’s no pile waiting at the end of the year.',
  },
  {
    id: 'vat',
    label: 'VAT returns',
    short: 'VAT',
    tab: 'sales',
    line: 'Prepared from your records and gone through with you, line by line, before it’s sent.',
  },
  {
    id: 'payroll',
    label: 'Payroll',
    short: 'Payroll',
    tab: 'wages',
    line: 'Payslips for your team, you included, and the reports that go with them.',
  },
  {
    id: 'yearend',
    label: 'Year-end accounts',
    short: 'Year end',
    tab: 'bank',
    line: 'Your year put together into proper accounts, then explained in plain English rather than just emailed over.',
  },
  {
    id: 'selfassessment',
    label: 'Self Assessment tax returns',
    short: 'Tax return',
    tab: 'tax',
    line: 'Filled in with you. You see every figure before anything goes anywhere.',
  },
  {
    id: 'companytax',
    label: 'Company Tax Returns',
    short: 'Company tax',
    tab: 'tax',
    line: 'The Corporation Tax return for your limited company, done alongside its year-end accounts.',
  },
  {
    id: 'switching',
    label: 'Switching from another accountant',
    short: 'Handover',
    tab: '',
    line: 'We ask your old accountant for the files, so you don’t have to have that conversation.',
  },
] as const;
export type ServiceId = (typeof services)[number]['id'];

// SORT IT, step 1. Each one recolours the binder's cloth spine and is printed
// on its label under the business name.
export const people = [
  {
    id: 'sole',
    label: 'Sole trader',
    line: 'Just you, working for yourself.',
    spine: '#b2431f',
  },
  {
    id: 'limited',
    label: 'Limited company',
    line: 'You run a company, and you’re probably its director too.',
    spine: '#1e2230',
  },
  {
    id: 'landlord',
    label: 'Landlord',
    line: 'Rent coming in from one place, or a few.',
    spine: '#267a60',
  },
  {
    id: 'partnership',
    label: 'Partnership',
    line: 'Two or more of you, sharing the business.',
    spine: '#3a62b8',
  },
  {
    id: 'starting',
    label: 'Just starting out',
    line: 'Still setting things up. A good time to talk.',
    spine: '#a86d14',
  },
] as const;
export type PersonId = (typeof people)[number]['id'];

// SORT IT, step 3. `source` is what the 3D paper pile turns into before it
// sorts itself into the binder.
export const records = [
  {
    id: 'shoebox',
    label: 'A shoebox of receipts',
    source: 'box',
    line: 'Most people start here. We’ll go through it with you, one receipt at a time.',
  },
  {
    id: 'spreadsheet',
    label: 'A spreadsheet',
    source: 'stack',
    line: 'A good start. We’ll pick up where it leaves off.',
  },
  {
    id: 'software',
    label: 'Accounting software',
    source: 'tablet',
    line: 'We’ll look at what you’ve already got and carry on from there.',
  },
  {
    id: 'nothing',
    label: 'Honestly, nothing yet',
    source: 'single',
    line: 'That’s what we’re here for. Everyone starts with one receipt.',
  },
] as const;
export type RecordsId = (typeof records)[number]['id'];

export const callTypes = [
  { id: 'video', label: 'Video call', icon: 'video' },
  { id: 'phone', label: 'Phone call', icon: 'phone' },
  { id: 'person', label: 'In person', icon: 'chair' },
] as const;
export type CallType = (typeof callTypes)[number]['id'];

export const accountsDemo = {
  id: 'accounts-19',
  route: '/templates/website/3d/accounts-19/',
  name: 'Kettle & Ledger',
  monogram: 'KL',
  area: 'Ilkley',
  // A number from Ofcom's drama range: it reaches nobody.
  phone: { display: '01632 960123', tel: '01632960123', international: '441632960123' },
  email: 'hello@kettleandledger.test',
  hero: {
    title: ['You run the business.', 'We’ll run the', 'numbers.'],
    // The business name goes before the first part, and the area from the
    // preview link (or the sample area) between the two parts.
    lead: [
      'does the bookkeeping, VAT, payroll and tax returns for sole traders, landlords and small companies in',
      'and online. However you keep things now, we’ll start from there.',
    ],
  },
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  times: ['9:30am', '11:00am', '1:30pm', '3:00pm', '4:30pm'],
  hours: [
    ['Monday to Friday', '9am to 5:30pm'],
    ['Thursday', 'Open till 7pm'],
    ['Weekends', 'Kettle’s off'],
  ] as [string, string][],
  coverage: 'and online',
  about: [
    'Most people who ring us aren’t bad with money. They’re busy. There’s a business to run, and the paperwork ends up in a carrier bag, a kitchen drawer or the glovebox.',
    'That’s fine. We’d rather have a blurry photo of a receipt today than a perfect spreadsheet never. We explain things without the jargon, we answer the phone, and nobody here will tut at your shoebox.',
  ],
};
