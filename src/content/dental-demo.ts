// Change these hex codes, save, and the whole template recolours.
export const THEME = {
  brand: '#171b3d', // main colour: headings and text, a blue so dark it reads as ink
  accent: '#2536a8', // highlight colour: the ultramarine panels behind the tooth, and buttons
};

// What the 3D tooth can show. Each one plays once when it is picked.
export type Show =
  'rest' | 'check' | 'hygiene' | 'filling' | 'crown' | 'implant' | 'whitening' | 'chip' | 'aligner';
export type AppointmentId =
  'checkup' | 'hygienist' | 'emergency' | 'whitening' | 'implants' | 'aligners' | 'crowns' | 'chat';
export type TimeId = 'morning' | 'afternoon' | 'evening' | 'saturday';

// Said after every treatment.
export const TALK = 'We’ll talk through options and risks at your appointment.';
export const WHITENING = 'Whitening isn’t suitable for everyone; we’ll check at your appointment.';

export const treatments: {
  id: string;
  name: string;
  show: Show;
  line: string;
  book: string;
  pick: AppointmentId;
  picture: string;
}[] = [
  {
    id: 'check-ups',
    name: 'Check-ups',
    show: 'check',
    line: 'A careful look round, tooth by tooth, and your gums too. Then we tell you what we can see, in plain English.',
    book: 'Book a check-up',
    pick: 'checkup',
    picture:
      'The tooth on its plinth, with a thin line of light passing down it and a few small points marked.',
  },
  {
    id: 'hygienist',
    name: 'Hygienist',
    show: 'hygiene',
    line: 'A careful clean to remove the build-up your toothbrush can’t reach. We’ll show you any spots that are easy to miss, without the lecture.',
    book: 'Book the hygienist',
    pick: 'hygienist',
    picture: 'The tooth being polished, with fine specks along the gum line half cleared away.',
  },
  {
    id: 'fillings',
    name: 'Fillings',
    show: 'filling',
    line: 'A filling closes a small hole in a tooth. We clean the area, fill it, then smooth it level with the rest. We’ll show you what we’ve found before we start.',
    book: 'Start with a check-up',
    pick: 'checkup',
    picture: 'The top of the tooth, with a small filling rising into a neat hole.',
  },
  {
    id: 'crowns',
    name: 'Crowns',
    show: 'crown',
    line: 'A crown is a cap that covers and protects a weak tooth. We’ll talk through whether you need one, and the options, before anything happens.',
    book: 'Chat about a crown',
    pick: 'crowns',
    picture: 'A new crown lowering onto a shaped tooth.',
  },
  {
    id: 'implants',
    name: 'Implants',
    show: 'implant',
    line: 'An implant is a small titanium post that stands in for a missing root, with a crown on top. It isn’t right for everyone, so we start with a conversation.',
    book: 'Chat about an implant',
    pick: 'implants',
    picture: 'An implant post in a slice of bone, with its connector and crown lowering on.',
  },
  {
    id: 'whitening',
    name: 'Whitening',
    show: 'whitening',
    line: 'Professional whitening can lift the shade of natural teeth a little. ' + WHITENING,
    book: 'Chat about whitening',
    pick: 'whitening',
    picture: 'The tooth beside a small strip of five shades, two of them only slightly lighter.',
  },
  {
    id: 'aligners',
    name: 'Clear aligners',
    show: 'aligner',
    line: 'Thin, clear trays that move teeth a little at a time. They suit some mouths and not others, so we look first and talk it through.',
    book: 'Chat about aligners',
    pick: 'aligners',
    picture: 'A thin, clear shell slipping down over the tooth.',
  },
  {
    id: 'emergency',
    name: 'Emergency appointments',
    show: 'chip',
    line: 'Chipped a tooth, or woken up with toothache? Tell us and we’ll look for the earliest slot. We find out what’s wrong first, then explain what can be done.',
    book: 'Book an emergency slot',
    pick: 'emergency',
    picture: 'A tooth with one chipped corner being rebuilt.',
  },
];

// The tooth, pulled apart. One plain sentence each.
export const layers: [id: string, name: string, line: string][] = [
  [
    'enamel',
    'Enamel',
    'The hardest substance in your body, but it can’t grow back, which is why we look after it.',
  ],
  [
    'dentine',
    'Dentine',
    'The layer underneath. It’s softer and warmer, and gives a tooth most of its colour.',
  ],
  ['pulp', 'Pulp', 'The living middle, where the nerve and the blood supply are.'],
  ['root', 'Root', 'The part you never see. It holds the tooth in place.'],
  ['gum', 'Gum', 'A soft seal around the neck of the tooth.'],
  [
    'bone',
    'Bone',
    'What the roots sit in. Brush, clean between your teeth, and keep your check-ups.',
  ],
];
export const implantLayers: [id: string, name: string, line: string][] = [
  ['crown', 'Crown', 'The part you see and chew with, shaped to sit with the teeth beside it.'],
  ['abutment', 'Abutment', 'A small connector between the crown and the post.'],
  ['post', 'Implant post', 'A titanium screw that stands in for the root.'],
  ['bone', 'Bone', 'It heals around the post, and that’s what holds it.'],
];

// Booking. `show` is what the tooth does when it is picked.
export const appointments: {
  id: AppointmentId;
  name: string;
  hint: string;
  show: Show;
  next: string;
}[] = [
  {
    id: 'checkup',
    name: 'Check-up',
    hint: 'A look round and a plain answer',
    show: 'check',
    next: 'check-up',
  },
  {
    id: 'hygienist',
    name: 'Hygienist',
    hint: 'A clean and a polish',
    show: 'hygiene',
    next: 'hygienist visit',
  },
  {
    id: 'emergency',
    name: 'Emergency appointment',
    hint: 'The earliest slot we have',
    show: 'chip',
    next: 'visit',
  },
  {
    id: 'chat',
    name: 'Chat first, no treatment',
    hint: 'Meet us, ask anything, go home',
    show: 'rest',
    next: 'visit',
  },
  {
    id: 'whitening',
    name: 'A chat about whitening',
    hint: WHITENING,
    show: 'whitening',
    next: 'visit',
  },
  {
    id: 'implants',
    name: 'A chat about implants',
    hint: 'What’s involved, and whether it suits you',
    show: 'implant',
    next: 'visit',
  },
  {
    id: 'aligners',
    name: 'A chat about clear aligners',
    hint: 'We look first, then talk',
    show: 'aligner',
    next: 'visit',
  },
  {
    id: 'crowns',
    name: 'A chat about crowns',
    hint: 'Whether you need one at all',
    show: 'crown',
    next: 'visit',
  },
];
export const EMERGENCY =
  'Dental pain? Book the earliest slot below or call us. If you have swelling that affects your breathing or swallowing, or bleeding that won’t stop, call 999 or go to A&E. Out of hours, call NHS 111.';

// Demo slots only. Nothing is checked or held.
export const times: { id: TimeId; name: string; slots: string[] }[] = [
  { id: 'morning', name: 'Morning', slots: ['8:40', '9:10', '9:50', '10:30', '11:20'] },
  { id: 'afternoon', name: 'Afternoon', slots: ['12:40', '13:30', '14:10', '15:00', '15:50'] },
  { id: 'evening', name: 'Early evening', slots: ['17:10', '17:40', '18:10', '18:30'] },
  { id: 'saturday', name: 'Saturday morning', slots: ['9:00', '9:40', '10:20', '11:10', '11:50'] },
];

export const dentalDemo = {
  id: 'dental-26',
  route: '/templates/website/3d/dental-26/',
  name: 'Hushwell',
  monogram: 'HW',
  area: 'Exeter',
  phone: { display: '07442 906018', tel: '07442906018', international: '447442906018' },
  email: 'ask@fintaxtech.co.uk',
  hero: {
    title: ['Been a while?', 'Come in anyway.'],
    lead: 'We go at your pace, explain things in plain English, and nobody gets told off about flossing.',
  },
  about: [
    'We’re a small team who like quiet rooms, clear answers and running on time. You’ll see the same faces when you come back, and we’ll remember how you take things: quickly, slowly, or with a full explanation first.',
    'We’ll tell you what we can see, what could be done and what could wait. Then you decide. If you’d like to go home and think about it, go home and think about it.',
  ],
  hours: [
    ['Monday to Thursday', '8:30 to 19:00'],
    ['Friday', '8:30 to 17:00'],
    ['Saturday', '9:00 to 12:30'],
    ['Sunday', 'Closed'],
  ],
};
