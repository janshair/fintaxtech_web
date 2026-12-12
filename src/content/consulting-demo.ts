// Change these hex codes, save, and the whole template recolours.
export const THEME = {
  brand: '#23201b', // main colour: text, buttons, header, footer (Ink)
  accent: '#9a3a24', // highlight colour: headline words, links, the call card stamp (Madder)
};

// The five business areas. Each is one wooden block in the 3D scene, with a
// fixed colour that is not part of the theme. `ink` is a deeper shade of the
// same colour that passes AA as text on the linen paper.
export const areas = [
  {
    id: 'sales',
    label: 'Sales & marketing',
    shape: 'drum',
    colour: '#b5452c',
    ink: '#9a3a24',
    problem: 'Lots of enquiries. Not many turn into work.',
    help: 'We look at what happens after someone gets in touch, and fix the next step first.',
  },
  {
    id: 'cash',
    label: 'Cash flow',
    shape: 'slab',
    colour: '#d0921f',
    ink: '#8a5c0c',
    problem: 'Busy all week, still not sure where the money went.',
    help: 'A simple weekly picture of what came in and what went out. Your accountant still does the sums that need one.',
  },
  {
    id: 'people',
    label: 'People & hiring',
    shape: 'arch',
    colour: '#5e7d3c',
    ink: '#4b6630',
    problem: 'Everything still comes back to me.',
    help: 'Clear roles, simple handovers, and a way of hiring that fits how you already work.',
  },
  {
    id: 'ops',
    label: 'Day-to-day operations',
    shape: 'cube',
    colour: '#2c7173',
    ink: '#245e60',
    problem: 'We do the same job three ways, depending on who’s in.',
    help: 'We write down the way that works best, then make it the easy way to do it.',
  },
  {
    id: 'direction',
    label: 'Direction & strategy',
    shape: 'cone',
    colour: '#6e3f72',
    ink: '#6e3f72',
    problem: 'I’ve stopped being sure what we’re aiming for.',
    help: 'One page: where you’re heading this year, and what you’ll say no to.',
  },
] as const;

export type AreaId = (typeof areas)[number]['id'];
// Bottom to top when the blocks settle: cash flow carries everything.
export const stackOrder: AreaId[] = ['cash', 'ops', 'people', 'sales', 'direction'];

export const stages = [
  { id: 'started', label: 'Just started', line: 'Lots of ideas, not much routine yet.' },
  { id: 'growing', label: 'Growing fast', line: 'More work than the way you work can carry.' },
  { id: 'stuck', label: 'Steady but stuck', line: 'Ticking over, but it’s felt the same for a while.' },
  {
    id: 'change',
    label: 'Getting ready for a big change',
    line: 'A move, a new partner, a big hire or stepping back.',
  },
] as const;

// `rhythm` marks the weeks with a session across a twelve-week strip.
export const ways = [
  {
    id: 'workshop',
    label: 'A one-off workshop',
    line: 'Half a day together, and a page of next steps to take away.',
    rhythm: [1],
    summary: 'One half-day session',
  },
  {
    id: 'project',
    label: 'A short project',
    line: 'A few weeks on one problem, with a clear finish.',
    rhythm: [1, 2, 3, 4, 5, 6],
    summary: 'Weekly, for about six weeks',
  },
  {
    id: 'monthly',
    label: 'Regular monthly sessions',
    line: 'An hour or two each month to keep things on track.',
    rhythm: [1, 5, 9],
    summary: 'Once a month, for as long as it helps',
  },
  {
    id: 'unsure',
    label: 'Not sure yet, let’s talk',
    line: 'We’ll work it out on the call. No pressure either way.',
    rhythm: [],
    summary: 'To be decided on the call',
  },
] as const;

export const callTypes = [
  { id: 'video', label: 'Video call' },
  { id: 'phone', label: 'Phone call' },
  { id: 'person', label: 'In person' },
] as const;

export const consultingDemo = {
  id: 'consulting-17',
  route: '/templates/website/3d/consulting-17/',
  name: 'Hartley & Lane',
  monogram: 'HL',
  area: 'Leeds',
  // Ofcom's drama range: a real-looking number that never rings anyone.
  phone: { display: '+44 7442 906018', tel: '+447442906018', international: '447442906018' },
  // A reserved .test domain: it can never reach a real inbox.
  email: 'hello@hartleyandlane.test',
  hero: {
    title: ['It’s not a mess.', 'It’s just in the', 'wrong order.'],
    // The business name goes before the first part, and the area from the
    // preview link (or the sample area) between the two parts.
    lead: [
      'is a small, independent business consultancy working with owners in',
      'and online. We sit down with you, sort what matters from what’s just noise, and put things back in an order that works.',
    ],
  },
  help: {
    title: ['Five things', 'that pile up.'],
    intro:
      'Most owners we meet have one or two of these on their mind. Pick the one that sounds like you.',
  },
  work: [
    ['Listen', 'You talk, we take notes. No forms to fill in first.'],
    ['Sort', 'We pull out what’s urgent, what matters and what can wait.'],
    ['Plan', 'A short plan in plain English, starting with the first three things to do.'],
    ['Do it together', 'We stay alongside you while the changes bed in, for as long as it helps.'],
  ] as [string, string][],
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  times: ['9:30am', '11:00am', '2:00pm', '4:30pm'],
  about: [
    'We started this because most owners we met didn’t need a thick report. They needed someone to sit with them, ask the obvious questions and help them decide what comes first.',
    'We work with all sorts: shops, trades, studios, cafés and small teams. We don’t give tax, legal or financial advice. When you need that, we’ll say so and help you brief the right person.',
  ],
  hours: [
    ['Monday to Thursday', '9am to 5.30pm'],
    ['Friday', '9am to 3pm'],
    ['Weekends', 'Closed'],
  ] as [string, string][],
  meet: 'A quiet meeting room near the centre, or we come to you.',
};
