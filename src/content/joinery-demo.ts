// Change these hex codes and the whole template recolours.
export const THEME = {
  brand: '#26231f', // main colour: text, header, footer (Charcoal ink)
  accent: '#8c2a21', // highlight colour: buttons, links, focus rings, pencil marks (Workshop red)
};

// The five pieces. `line` is the one thing a joiner would tell you about it.
// Sizes are centimetres: [smallest, sample, largest]. The dining table's
// second size is its width (front to back), not its height.
export const pieces = [
  {
    id: 'alcove',
    label: 'Alcove shelves',
    short: 'Alcove',
    line: 'No alcove is square. We scribe every shelf to your walls, wobbles and all.',
    width: [60, 90, 120],
    height: [150, 200, 240],
    sizes: ['Width', 'Height'],
    option: { name: 'shelves', label: 'Floating shelves', choices: [['2', 'Two'], ['3', 'Three'], ['4', 'Four']], sample: '3' },
  },
  {
    id: 'wardrobe',
    label: 'Fitted wardrobe',
    short: 'Wardrobe',
    line: 'Built up to your ceiling and scribed to it, so there’s no dusty gap on top.',
    width: [90, 120, 200],
    height: [200, 230, 260],
    sizes: ['Width', 'Height'],
    option: { name: 'drawers', label: 'Drawers under the doors', choices: [['0', 'None'], ['1', 'One row'], ['2', 'Two rows']], sample: '1' },
  },
  {
    id: 'table',
    label: 'Dining table',
    short: 'Table',
    line: 'The legs are tenoned into the rails. No brackets, no wobble, no fuss.',
    width: [120, 180, 240],
    height: [80, 90, 100],
    sizes: ['Length', 'Width'],
    option: { name: 'edge', label: 'Edge of the top', choices: [['square', 'Square'], ['chamfer', 'Chamfered'], ['round', 'Rounded']], sample: 'square' },
  },
  {
    id: 'seat',
    label: 'Window seat',
    short: 'Window seat',
    line: 'The lid closes on a soft stay, so it lands on the cushions, not your fingers.',
    width: [80, 120, 200],
    height: [38, 45, 55],
    sizes: ['Width', 'Seat height'],
    option: { name: 'cushion', label: 'Seat cushion', choices: [['yes', 'With a cushion'], ['no', 'Bare wood']], sample: 'yes' },
  },
  {
    id: 'bookcase',
    label: 'Bookcase',
    short: 'Bookcase',
    line: 'Every shelf sits in a housing cut into the sides. No pegs to lose.',
    width: [60, 90, 150],
    height: [90, 180, 220],
    sizes: ['Width', 'Height'],
    option: { name: 'shelves', label: 'Shelves', choices: [['3', 'Three'], ['4', 'Four'], ['5', 'Five']], sample: '4' },
  },
] as const;
export type PieceId = (typeof pieces)[number]['id'];

// Seats round the dining table, and the length each one sets.
export const seats = [
  { n: 4, length: 140 },
  { n: 6, length: 180 },
  { n: 8, length: 230 },
] as const;

// The parts of each piece, in the order the exploded view labels them.
export const layers: Record<PieceId, { id: string; label: string; line: string }[]> = {
  alcove: [
    { id: 'top', label: 'Top', line: 'One board, dovetailed into the sides.' },
    { id: 'sides', label: 'Sides', line: 'Cut with housings for the shelf and a rebate for the back.' },
    { id: 'shelves', label: 'Shelves', line: 'Thick floating shelves on steel bearers hidden in the wall.' },
    { id: 'back', label: 'Back', line: 'Sits in the rebates, so you never see its edge.' },
    { id: 'doors', label: 'Doors', line: 'Frame and panel. The panels float, so they can move with the seasons.' },
    { id: 'base', label: 'Kick board', line: 'Set back from the doors, so it doesn’t catch your toes.' },
  ],
  wardrobe: [
    { id: 'top', label: 'Top', line: 'Dovetailed into the sides, then scribed to your ceiling.' },
    { id: 'sides', label: 'Sides', line: 'Housings cut for every shelf, and a rebate for the back.' },
    { id: 'shelves', label: 'Shelf and rail', line: 'A hat shelf, with the hanging rail screwed up under it.' },
    { id: 'back', label: 'Back', line: 'Sits in the rebates, so you never see its edge.' },
    { id: 'doors', label: 'Doors', line: 'Tall frame and panel doors, with a middle rail to keep them flat.' },
    { id: 'drawers', label: 'Drawers', line: 'Dovetailed at the corners: the shape of the joint holds the front on.' },
    { id: 'base', label: 'Kick board', line: 'Scribed to the floor, however much it slopes.' },
  ],
  table: [
    { id: 'top', label: 'Top', line: 'Boards glued up edge to edge, with the grain matched by eye.' },
    { id: 'rails', label: 'Rails', line: 'A tenon cut on each end, glued into the legs.' },
    { id: 'legs', label: 'Legs', line: 'Square stock with two mortises each, chopped by hand.' },
  ],
  seat: [
    { id: 'lid', label: 'Lid', line: 'Hinged at the back, on a stay that lets it down slowly.' },
    { id: 'sides', label: 'Ends', line: 'Housings for the bottom and a rebate for the back.' },
    { id: 'front', label: 'Front', line: 'Frame and panel, to match the panelling under your window.' },
    { id: 'base', label: 'Bottom', line: 'Housed into the ends, so it carries a full load of boots.' },
    { id: 'back', label: 'Back', line: 'Against the wall, scribed to the skirting.' },
  ],
  bookcase: [
    { id: 'top', label: 'Top', line: 'Dovetailed into the sides, the way bookcases always were.' },
    { id: 'sides', label: 'Sides', line: 'A housing for every shelf, cut to a snug fit.' },
    { id: 'shelves', label: 'Shelves', line: 'Thick enough to carry a full run of hardbacks.' },
    { id: 'back', label: 'Back', line: 'Sits in the rebates and squares the whole case up.' },
    { id: 'base', label: 'Plinth', line: 'Lifts the bottom shelf clear of the hoover.' },
  ],
};

export const woods = [
  { id: 'oak', label: 'Oak', line: 'Pale and busy, with silver flecks on the quarter.', swatch: '#c9a477' },
  { id: 'walnut', label: 'Walnut', line: 'Dark chocolate, with the odd streak of cream.', swatch: '#6b4a35' },
  { id: 'ash', label: 'Ash', line: 'The palest, with a bold, open grain.', swatch: '#dcc6a1' },
  { id: 'cherry', label: 'Cherry', line: 'Starts pinkish and mellows to red-brown in the light.', swatch: '#b0714b' },
  { id: 'painted', label: 'Painted', line: 'Brushed in one of six colours. The grain still shows through, and tops stay oak.', swatch: '#4f6352' },
] as const;
export type WoodId = (typeof woods)[number]['id'];

// Heritage tones for the painted finish.
export const paints = [
  { id: 'green', label: 'Workshop green', colour: '#4f6352' },
  { id: 'blue', label: 'Ink blue', colour: '#34465a' },
  { id: 'oxblood', label: 'Oxblood', colour: '#6e2f29' },
  { id: 'putty', label: 'Putty', colour: '#b3a78f' },
  { id: 'chalk', label: 'Chalk', colour: '#e7e2d7' },
  { id: 'sage', label: 'Sage', colour: '#8e9a84' },
] as const;
export type PaintId = (typeof paints)[number]['id'];

export const handles = [
  { id: 'none', label: 'None', line: 'Push to open.' },
  { id: 'knob', label: 'Knob', line: 'Turned brass.' },
  { id: 'bar', label: 'Bar', line: 'A brass bar pull.' },
  { id: 'cutout', label: 'Cut-out', line: 'A finger pull cut into the wood.' },
] as const;
export type HandleId = (typeof handles)[number]['id'];

export const finishes = [
  { id: 'oiled', label: 'Oiled', line: 'Soaks in and looks like wood. Wipe a coat on now and then.' },
  { id: 'waxed', label: 'Waxed', line: 'A soft sheen you buff up with a cloth.' },
  { id: 'lacquered', label: 'Lacquered', line: 'A hard coat for tables that see homework and wine.' },
  { id: 'painted', label: 'Painted', line: 'Primed and brushed in one of six colours.' },
] as const;
export type FinishId = (typeof finishes)[number]['id'];

export const joineryDemo = {
  id: 'joinery-20',
  route: '/templates/website/3d/joinery-20/',
  name: 'Scribe & Shaving',
  monogram: 'SS',
  area: 'Hebden Bridge',
  // A number from Ofcom's drama range: it reaches nobody.
  phone: { display: '01632 960123', tel: '01632960123', international: '441632960123' },
  email: 'hello@scribeandshaving.test',
  hero: {
    title: ['Measured in your house.', 'Made in', 'ours.'],
    // The business name goes before the first part, and the area between the two.
    lead: [
      'makes shelves, wardrobes, tables, window seats and bookcases to fit the rooms they’re for, in',
      'and nearby. Solid timber, proper joints, fitted by the people who made them.',
    ],
  },
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  times: ['Morning', 'Afternoon'],
  hours: [
    ['Monday to Friday', 'In the workshop, 8am to 5pm'],
    ['Saturday', 'Measuring visits'],
    ['Sunday', 'Closed'],
  ] as [string, string][],
  coverage: 'and nearby',
  about: [
    'There are two of us, a bench each and a lot of sawdust. We measure up, we draw it, we make it and we fit it. Nobody else is in between.',
    'Most of the houses round here were built before anything was square. That’s fine. We bring a pencil, a long level and some patience, and we cut every piece to the room it’s going in.',
  ],
};
