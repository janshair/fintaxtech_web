// Change these hex codes, save, and the whole template recolours.
export const THEME = {
  brand: '#2c1a12', // main colour: headings, text and the dark bands, an espresso brown
  accent: '#0a5a3f', // highlight colour: the display block, the eye care section and buttons
};

export type ServiceId = 'exam' | 'contacts' | 'styling' | 'sun' | 'adjust' | 'collect';
export type AppointmentId = 'exam' | 'contacts' | 'styling' | 'adjust' | 'collect';
export type TimeId = 'morning' | 'afternoon' | 'saturday';

// Eye care. What the 3D glasses do for each one lives in _runtime/controller.ts.
export const services: {
  id: ServiceId;
  name: string;
  short: string;
  line: string;
  book: string;
  pick: AppointmentId;
  picture: string;
}[] = [
  {
    id: 'exam',
    name: 'Eye examinations',
    short: 'Eye examinations',
    line: 'We’ll look at your eyes, ask you to read some letters, and tell you what we find in plain English. Nobody minds if you guess the bottom line.',
    book: 'Book an eye examination',
    pick: 'exam',
    picture: 'The glasses facing forward, bringing the letters behind them into focus.',
  },
  {
    id: 'contacts',
    name: 'Contact lens appointments',
    short: 'Contact lenses',
    line: 'Fancy giving your glasses the day off? We’ll check whether contact lenses are right for you, then show you how to put them in and, just as useful, take them out.',
    book: 'Book a contact lens appointment',
    pick: 'contacts',
    picture: 'The glasses folded up on their block, having a day off.',
  },
  {
    id: 'styling',
    name: 'Frame styling',
    short: 'Frame styling',
    line: 'Bring your picks, or bring nothing. We’ll put a few pairs in front of you and be honest about them.',
    book: 'Book frame styling',
    pick: 'styling',
    picture: 'The glasses changing from one shape and colour to another.',
  },
  {
    id: 'sun',
    name: 'Prescription sunglasses',
    short: 'Prescription sunglasses',
    line: 'Your own prescription, behind a proper tint. Grey, brown or green. Try a few on by the window and see which you keep.',
    book: 'Book frame styling',
    pick: 'styling',
    picture: 'A gold pilot pair with brown sun lenses.',
  },
  {
    id: 'adjust',
    name: 'Adjustments and repairs',
    short: 'Adjustments and repairs',
    line: 'Glasses sliding down your nose? Pop in and we’ll adjust them. It takes a few minutes.',
    book: 'Book an adjustment',
    pick: 'adjust',
    picture:
      'The glasses from the side, close to the hinge, with a temple being opened and closed.',
  },
  {
    id: 'collect',
    name: 'Collections',
    short: 'Collections',
    line: 'New glasses ready? Put them on here, not in the car. We’ll check they sit straight before you go.',
    book: 'Book a collection',
    pick: 'collect',
    picture: 'A finished pair being opened, ready to put on.',
  },
];

// The glasses, pulled apart. One plain sentence each.
export const pairParts: [id: string, name: string, line: string][] = [
  [
    'front',
    'Frame front',
    'Cut from one sheet of acetate, a plant-based plastic, so no two are patterned quite alike.',
  ],
  ['pads', 'Bridge and nose pads', 'These carry most of the weight, so we fit them first.'],
  [
    'hinge',
    'Hinges',
    'The part that works hardest: it opens and closes thousands of times, which is why a quick tighten now and then helps.',
  ],
  [
    'temple',
    'Temples',
    'The arms. A metal wire runs down the middle, and that’s how we bend them to sit behind your ears.',
  ],
  ['lens', 'Lens', 'Made to your prescription, then cut to fit this frame and no other.'],
  [
    'coats',
    'Lens coatings',
    'Thin layers on the lens: anti-reflective, scratch-resistant and, if you like, a tint.',
  ],
];

// Find your frames. The ids are the ones the 3D uses.
export const shapes = [
  { id: 'round', name: 'Round' },
  { id: 'oval', name: 'Oval' },
  { id: 'rectangle', name: 'Rectangle' },
  { id: 'square', name: 'Square' },
  { id: 'cat-eye', name: 'Soft cat-eye' },
  { id: 'pilot', name: 'Pilot' },
] as const;
// `swatch` is the button and the small drawing: a base colour and its patches.
export const finishes = {
  acetate: [
    { id: 'tortoise', name: 'Classic tortoiseshell', swatch: ['#c77b2c', '#3a170a'] },
    { id: 'honey', name: 'Honey tortoiseshell', swatch: ['#ecc076', '#b06a26'] },
    { id: 'black', name: 'Black', swatch: ['#14100f', '#14100f'] },
    { id: 'crystal', name: 'Clear', swatch: ['#e6e0d3', '#f8f5ee'] },
    { id: 'green', name: 'Bottle green', swatch: ['#3c7a58', '#12412d'] },
    { id: 'damson', name: 'Damson', swatch: ['#96425f', '#43122f'] },
  ],
  metal: [
    { id: 'gold', name: 'Gold', swatch: ['#d2a654', '#f3dca4'] },
    { id: 'silver', name: 'Silver', swatch: ['#b3b6b9', '#eceef0'] },
    { id: 'gunmetal', name: 'Gunmetal', swatch: ['#4d535c', '#8d949d'] },
    { id: 'rose', name: 'Rose gold', swatch: ['#c98a74', '#f0c8b7'] },
  ],
} as const;
export const lensChoices = [
  { id: 'clear', name: 'Clear' },
  { id: 'grey', name: 'Grey sun tint' },
  { id: 'brown', name: 'Brown sun tint' },
  { id: 'green', name: 'Green sun tint' },
  { id: 'reactive', name: 'Light-reactive' },
] as const;
export type ShapeId = (typeof shapes)[number]['id'];
export type MaterialId = keyof typeof finishes;
export type FinishId = (typeof finishes)[MaterialId][number]['id'];
export type LensId = (typeof lensChoices)[number]['id'];

// Booking.
export const appointments: { id: AppointmentId; name: string; hint: string; next: string }[] = [
  {
    id: 'exam',
    name: 'Eye examination',
    hint: 'Your eyes, looked at properly',
    next: 'eye examination',
  },
  {
    id: 'contacts',
    name: 'Contact lens appointment',
    hint: 'First try, or a look at the ones you wear',
    next: 'contact lens appointment',
  },
  {
    id: 'styling',
    name: 'Frame styling',
    hint: 'Your saved picks come along too',
    next: 'frame styling visit',
  },
  {
    id: 'adjust',
    name: 'Adjustment or repair',
    hint: 'Loose, wonky, or sat on',
    next: 'adjustment',
  },
  { id: 'collect', name: 'Collection', hint: 'Your new pair is ready', next: 'collection' },
];
export const URGENT =
  'Sudden loss of vision, a painful red eye, or new flashes and floaters? Don’t wait for a routine appointment. Call NHS 111 or go to A&E.';

// Demo slots only. Nothing is checked or held.
export const times: { id: TimeId; name: string; slots: string[] }[] = [
  { id: 'morning', name: 'Morning', slots: ['9:15', '9:50', '10:25', '11:10', '11:45'] },
  { id: 'afternoon', name: 'Afternoon', slots: ['13:30', '14:05', '14:50', '15:35', '16:20'] },
  { id: 'saturday', name: 'Saturday', slots: ['9:20', '10:00', '10:45', '11:30', '12:15'] },
];

export const opticalDemo = {
  id: 'optical-27',
  route: '/templates/website/3d/optical-27/',
  name: 'Small Print',
  monogram: 'SP',
  area: 'Ludlow',
  phone: { display: '07442 906018', tel: '07442906018', international: '447442906018' },
  email: 'ask@fintaxtech.co.uk',
  hero: {
    title: 'No, the menu didn’t get smaller.',
    lead: 'We’ll test your eyes, then help you find frames you’d happily be photographed in.',
  },
  about: [
    'We’re a small shop with a big window, a good kettle and far too many opinions about hinges. You’ll see the same faces each time, and we’ll remember which pair you nearly bought.',
    'We take our time over the fit. If a pair looks wrong on you, we’ll say so, kindly, and hand you another. If the ones you’ve got only need a tighten, we’ll do that instead.',
  ],
  hours: [
    ['Monday to Friday', '9:00 to 17:30'],
    ['Saturday', '9:00 to 13:00'],
    ['Sunday', 'Closed'],
  ],
};
