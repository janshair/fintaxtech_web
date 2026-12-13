// Change these hex codes, save, and the whole template recolours.
export const THEME = {
  brand: '#1e4a38', // main colour: text, header, footer, chosen options (Hedge)
  accent: '#c0582b', // highlight colour: buttons, headline words, the card stamp (Clay)
};

// The garden plot's own colours (grass, soil, flowers) are fixed in the 3D
// scene; these two are used by the page around it and are not part of THEME.
export const fixedColours = {
  foxglove: '#d9457a', // flowers, highlights on the plot, the leaf wipe
  foxgloveInk: '#a8285a', // the same pink, dark enough for text on the dew page
  moss: '#7fae4c',
  soil: '#6b4a33',
};

type Service = { id: string; label: string; line: string; icon: string; feature?: string };

// WHAT WE DO, in two groups. Tapping one points at it on the plot; the
// "making it new" ones also build themselves for a moment.
export const tidyServices: Service[] = [
  { id: 'mowing', label: 'Mowing', line: 'Stripes optional. Edges not.', icon: 'mower' },
  {
    id: 'hedges',
    label: 'Hedges',
    line: 'Squared off, swept up, and the clippings leave with us.',
    icon: 'shears',
  },
  {
    id: 'borders',
    label: 'Borders',
    line: 'Edged, weeded and mulched, so the plants get the credit.',
    icon: 'trowel',
  },
  {
    id: 'weeding',
    label: 'Weeding',
    line: 'Paths, patios and borders. We go for the roots, not just the tops.',
    icon: 'weed',
  },
  { id: 'leaves', label: 'Leaf clear-ups', line: 'We rake. You take the credit.', icon: 'rake' },
];
export const newServices: Service[] = [
  {
    id: 'turf',
    label: 'New lawns',
    line: 'Ground levelled, turf rolled out and watered in. Then a fortnight of keeping off it.',
    icon: 'turf',
    feature: 'lawn',
  },
  {
    id: 'patios',
    label: 'Patios',
    line: 'Slabs on a proper base, not a prayer.',
    icon: 'slab',
    feature: 'patio',
  },
  {
    id: 'decking',
    label: 'Decking',
    line: 'Boards laid level, with a gap left for the rain.',
    icon: 'deck',
    feature: 'decking',
  },
  {
    id: 'fencing',
    label: 'Fencing',
    line: 'Panels, posts and gates, straight up and down.',
    icon: 'fence',
    feature: 'fencing',
  },
  {
    id: 'planting',
    label: 'Planting',
    line: 'Picked for your soil and your light, not just the label.',
    icon: 'seedling',
    feature: 'planting',
  },
  {
    id: 'paths',
    label: 'Paths',
    line: 'Stepping stones or gravel, so the lawn stops wearing a track.',
    icon: 'stones',
    feature: 'path',
  },
];

// UNDER THE PATIO: top to bottom. General, not a specification.
export const layers: [string, string][] = [
  ['Slabs', 'The bit you see. Laid with a slight fall, so rain runs off rather than sitting.'],
  ['Bedding mortar', 'A full bed under each slab, not five dabs. No hollow clunks underfoot.'],
  ['Sub-base', 'The bit nobody sees and everyone needs.'],
  ['Membrane', 'Keeps the weeds down there and the stone up here.'],
  ['Ground', 'Dug out and firmed. Everything else sits on this.'],
];

// YOUR GARDEN: the four steps.
export const helpTypes = [
  { id: 'tidy', label: 'Keep it tidy', line: 'Regular care: mowing, hedges, borders, the lot.' },
  {
    id: 'new',
    label: 'Make it new',
    line: 'Landscaping: turf, patios, decking, fencing, planting.',
  },
] as const;
export const sizes = [
  { id: 'small', label: 'Small', line: 'A courtyard, or a lawn you can mow in ten minutes.' },
  { id: 'medium', label: 'Medium', line: 'Your typical back garden.' },
  { id: 'large', label: 'Large', line: 'Takes a morning to mow. Possibly a paddock.' },
] as const;
export const tasks = [
  { id: 'mowing', label: 'Mowing' },
  { id: 'hedges', label: 'Hedges' },
  { id: 'weeding', label: 'Weeding' },
  { id: 'borders', label: 'Borders' },
  { id: 'leaves', label: 'Leaf clear-up' },
] as const;
// `months` marks visits January to December: 0 none, 1 one visit, 2 two.
// A one-off tidy goes in next month, so the page works that one out.
export const frequencies = [
  { id: 'once', label: 'One-off tidy', line: 'Get it back under control, then see.', months: [] },
  {
    id: 'fortnightly',
    label: 'Fortnightly',
    line: 'Every two weeks in the growing season, monthly over winter.',
    months: [1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1],
  },
  {
    id: 'monthly',
    label: 'Monthly',
    line: 'Once a month, all year round.',
    months: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  {
    id: 'seasonal',
    label: 'Seasonal',
    line: 'Four big visits: spring, summer, autumn and a winter tidy.',
    months: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0],
  },
] as const;

// Features for "Make it new". Each changes the 3D plot; some have a choice.
export const features = [
  { id: 'lawn', label: 'New lawn', line: 'Turf rolls out', icon: 'turf' },
  { id: 'patio', label: 'Patio', line: 'Slabs drop in', icon: 'slab' },
  { id: 'decking', label: 'Decking', line: 'Boards slide in', icon: 'deck' },
  { id: 'fencing', label: 'Fencing', line: 'Panels rise', icon: 'fence' },
  { id: 'planting', label: 'Planting beds', line: 'Plants grow', icon: 'seedling' },
  { id: 'path', label: 'A path', line: 'Stepping stones', icon: 'stones' },
  { id: 'raised', label: 'Raised beds', line: 'For veg or flowers', icon: 'bed' },
] as const;
export const MAX_FEATURES = 4;
export const patioTones = [
  { id: 'sandstone', label: 'Sandstone', colour: '#d4b487' },
  { id: 'grey', label: 'Grey', colour: '#a9a8a1' },
  { id: 'charcoal', label: 'Charcoal', colour: '#5a5b5f' },
] as const;
export const deckTones = [
  { id: 'natural', label: 'Natural', colour: '#b97c47' },
  { id: 'grey', label: 'Grey', colour: '#938d86' },
] as const;
export const fenceStyles = [
  { id: 'closeboard', label: 'Closeboard' },
  { id: 'slatted', label: 'Slatted' },
  { id: 'trellis', label: 'Trellis top' },
] as const;
export const moods = [
  { id: 'cottage', label: 'Cottage', colours: ['#9a7cc9', '#e86f9a', '#f4f0e6'] },
  { id: 'cool', label: 'Cool greens', colours: ['#2e5a2e', '#87ab8f', '#f4f1e8'] },
  { id: 'bright', label: 'Bright', colours: ['#f2a93b', '#e5482d', '#3d6fd1'] },
] as const;

// The seasons toggle by the hero plot (3D only: it changes light and colour).
export const seasons = [
  { id: 'spring', label: 'Spring' },
  { id: 'summer', label: 'Summer' },
  { id: 'autumn', label: 'Autumn' },
  { id: 'winter', label: 'Winter' },
] as const;

export type HelpId = (typeof helpTypes)[number]['id'];
export type SizeId = (typeof sizes)[number]['id'];
export type TaskId = (typeof tasks)[number]['id'];
export type FrequencyId = (typeof frequencies)[number]['id'];
export type FeatureId = (typeof features)[number]['id'];
export type PatioTone = (typeof patioTones)[number]['id'];
export type DeckTone = (typeof deckTones)[number]['id'];
export type FenceStyle = (typeof fenceStyles)[number]['id'];
export type Mood = (typeof moods)[number]['id'];

export const gardenDemo = {
  id: 'garden-18',
  route: '/templates/website/3d/garden-18/',
  name: 'Bramble & Edge',
  monogram: 'BE',
  area: 'Harrogate',
  // FinTaxTech's own number, like every 3D demo: a prospect who taps Call
  // reaches the studio that makes the website.
  phone: { display: '+44 7442 906018', tel: '+447442906018', international: '447442906018' },
  hero: {
    title: ['Bit of a jungle?', 'Give us a morning.'],
    // The business name goes before the first part, and the area from the
    // preview link (or the sample area) between the two parts.
    lead: [
      'keeps gardens round',
      'in check: mowing, hedges and borders, plus new lawns, patios and decking when it needs more than a tidy.',
    ],
  },
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  times: ['Morning', 'Afternoon'],
  hours: [
    ['Monday to Friday', '8am to 5pm'],
    ['Saturday', '8am to 1pm'],
    ['Sunday', 'Feet up'],
  ] as [string, string][],
  coverage: 'and nearby villages',
};
