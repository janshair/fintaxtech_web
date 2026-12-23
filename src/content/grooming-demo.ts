import { company } from './site';

// Change these hex codes and the whole template recolours.
export const THEME = {
  brand: '#43182f', // main colour: text, top bar, dark sections (Plum)
  accent: '#c2301f', // highlight colour: buttons, the bandana, the active step (Tomato)
};

// What they do, in the order the tools hang on the rail. `line` is the one
// thing a groomer would tell you about it.
export const services = [
  {
    id: 'full',
    label: 'Full groom',
    line: 'Bath, blow-dry, trim, nails, ears, bandana. In looking like a mop, out looking like a dog.',
  },
  {
    id: 'bath',
    label: 'Bath and brush',
    line: 'Washed, dried and brushed right through. For dogs who rolled in something and regret nothing.',
  },
  {
    id: 'puppy',
    label: 'Puppy’s first groom',
    line: 'A first go at the table, the water and the dryer. Biscuits do most of the talking.',
  },
  {
    id: 'tidy',
    label: 'Tidy-up trim',
    line: 'Face, feet and bottom. The three bits that meet you at the door.',
  },
  {
    id: 'nails',
    label: 'Nail trim',
    line: 'If you can hear your dog coming across the kitchen floor, it’s time.',
  },
  {
    id: 'deshed',
    label: 'De-shed treatment',
    line: 'You’ll still find hair on the sofa. Just not a whole second dog.',
  },
  {
    id: 'strip',
    label: 'Hand-stripping',
    line: 'For wiry coats. We pluck the old hair out by hand, because clippers turn it soft.',
  },
] as const;
export type ServiceId = (typeof services)[number]['id'];
// Grooms that already do the nails, so the extras step doesn't offer them twice.
export const nailsIncluded: readonly ServiceId[] = ['full', 'nails'];

// What a full groom includes, in order. `side` is where the label sits.
export const stages = [
  {
    id: 'bath',
    side: 'left',
    label: 'Bath',
    line: 'Warm water, a lot of bubbles, and usually a leaf in the plughole.',
  },
  {
    id: 'dry',
    side: 'right',
    label: 'Dry and brush',
    line: 'We brush while we dry, because a damp coat knots itself straight back up.',
  },
  {
    id: 'trim',
    side: 'right',
    label: 'Trim and shape',
    line: 'Clippers for the long bits, scissors for the face, and you choose how short.',
  },
  {
    id: 'nails',
    side: 'left',
    label: 'Nails',
    line: 'Just the tips, one paw at a time.',
  },
  {
    id: 'ears',
    side: 'right',
    label: 'Ears',
    line: 'Brushed out and neatened round the edges, so you can see where they stop.',
  },
  {
    id: 'finish',
    side: 'left',
    label: 'Finish',
    line: 'One big shake, one bandana, one last look in the mirror.',
  },
] as const;
export type StageId = (typeof stages)[number]['id'];

// Booking a drop-off.
export const sizes = [
  { id: 'small', label: 'Small', line: 'Fits under one arm' },
  { id: 'medium', label: 'Medium', line: 'Fits in the footwell' },
  { id: 'large', label: 'Large', line: 'Gets the back seat' },
] as const;
export const visits = [
  { id: 'new', label: 'First time with us' },
  { id: 'back', label: 'Been before' },
] as const;
export const coats = [
  { id: 'smooth', label: 'Smooth', line: 'Short and flat' },
  { id: 'double', label: 'Double coat', line: 'Fluff under fluff' },
  { id: 'curly', label: 'Curly', line: 'Tight and springy' },
  { id: 'wiry', label: 'Wiry', line: 'Beard, eyebrows, opinions' },
] as const;
export const colours = [
  { id: 'oat', label: 'Oat', swatch: ['#ecd9b8', '#c08f5d'] },
  { id: 'ginger', label: 'Ginger biscuit', swatch: ['#c88f58', '#9a5a30'] },
  { id: 'cocoa', label: 'Cocoa', swatch: ['#76543d', '#4d3527'] },
  { id: 'soot', label: 'Soot', swatch: ['#4b4647', '#353137'] },
  { id: 'pewter', label: 'Pewter', swatch: ['#aaa9a8', '#73747a'] },
  { id: 'patches', label: 'Patches', swatch: ['#f4ecdf', '#a4633a'] },
] as const;
export const conditions = [
  { id: 'tidy', label: 'Tidy' },
  { id: 'tangled', label: 'A bit tangled' },
  { id: 'knotted', label: 'Very knotted' },
] as const;
export const wears = [
  { id: 'bandana', label: 'Bandana' },
  { id: 'bow', label: 'Bow' },
  { id: 'none', label: 'Neither' },
] as const;
export const ribbons = [
  { id: 'tomato', label: 'Tomato', hex: '#c2301f' },
  { id: 'plum', label: 'Plum', hex: '#6d2549' },
  { id: 'mustard', label: 'Mustard', hex: '#c98a1b' },
  { id: 'leaf', label: 'Leaf', hex: '#3f7a4a' },
  { id: 'denim', label: 'Denim', hex: '#33587f' },
  { id: 'rose', label: 'Rose', hex: '#cf6b7f' },
] as const;

export const groomingDemo = {
  id: 'grooming-23',
  route: '/templates/website/3d/grooming-23/',
  name: 'The Big Shake',
  monogram: 'BS',
  area: 'Skipton',
  // FinTaxTech's own number and email, so anyone trying the demo reaches us.
  // The call link keeps the national number, exactly as it is shown.
  phone: {
    display: '0' + company.whatsapp.slice(2, 6) + ' ' + company.whatsapp.slice(6),
    tel: '0' + company.whatsapp.slice(2),
    international: company.whatsapp,
  },
  email: company.email,
  hero: {
    title: ['Drop off a mop.', 'Pick up a dog.'],
    // The area goes between the two parts.
    lead: [
      'Bath, blow-dry, trim, bandana. We groom dogs of every shape in',
      'including the ones that found a hedge on the way.',
    ],
    note: 'Go on, turn the table',
    stillNote: 'Fresh from the hedge',
    // What the note beside the table says as the groom goes on.
    says: {
      bath: 'In you go',
      rinse: 'There’s a dog under here',
      dry: 'Hold your ears',
      trim: 'Bit off the top?',
      finish: 'Stand back',
      after: 'Oh, it’s you!',
    },
  },
  knotted:
    'Sometimes the kindest thing is a short clip and a fresh start. We’ll talk it through at drop-off.',
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  times: ['Morning', 'Afternoon'],
  coverage: 'and nearby',
  about: [
    'We’re a small place: one bath, one table and a floor that gets swept a lot. Whoever answers the phone is usually holding a towel.',
    'Tell us how you like the coat and we’ll tell you what we can do with it. If it’s too knotted to brush out, we say so before the clippers come out, not after.',
    'Then you get your dog back. Same dog, only now it’s got eyes.',
  ],
};
