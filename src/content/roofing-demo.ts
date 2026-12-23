// Change these hex codes and the whole template recolours.
export const THEME = {
  brand: '#1e272b', // main colour: text, top bar, footer (Wet slate)
  accent: '#c9d64a', // highlight colour: buttons, markers, the active step (Lichen)
};

// What the roof has wrong with it, in the order a visitor meets them.
// `spot` names the thing to tap; `done` is what gets said once it's mended.
export const faults = [
  {
    id: 'slip',
    spot: 'a slipped slate',
    look: 'Tap the problem.',
    done: 'Slate’s back up and the drip’s stopped.',
  },
  {
    id: 'gutter',
    spot: 'a gutter full of leaves',
    look: 'Now the gutter’s blocked, so the rain’s going down the wall. Tap it.',
    done: 'Leaves out. The rain’s going down the pipe again.',
  },
  {
    id: 'flashing',
    spot: 'split lead by the chimney',
    look: 'The lead by the chimney has split. That’s a drip nobody can find. Tap it.',
    done: 'Old lead off, new lead dressed down over the slates.',
  },
  {
    id: 'moss',
    spot: 'moss holding the wet',
    look: 'Moss. It holds the wet against the slates, then the frost gets in. Tap it.',
    done: 'Brushed off, top to bottom. That’s the lot.',
  },
] as const;
export type FaultId = (typeof faults)[number]['id'];

// What they do. `line` is the one thing a roofer would tell you about it.
export const services = [
  {
    id: 'repairs',
    label: 'Repairs and leaks',
    line: 'Most leaks aren’t where the water drips. We trace it back.',
  },
  {
    id: 'new',
    label: 'New and replacement roofs',
    line: 'We’ll tell you if yours needs replacing, or just mending. Often it’s mending.',
  },
  {
    id: 'flat',
    label: 'Flat roofs',
    line: 'They’re not actually flat. Without a slight fall, you’ve got a pond with a room under it.',
  },
  {
    id: 'gutters',
    label: 'Gutters, fascias and soffits',
    line: 'Usually it’s leaves. Now and then it’s a tennis ball.',
  },
  {
    id: 'chimneys',
    label: 'Chimneys and flashing',
    line: 'Lead seals the join where roof meets brick. Usual suspect number one.',
  },
  {
    id: 'windows',
    label: 'Roof windows',
    line: 'It’s a hole in a roof, on purpose. So the flashing round it comes first.',
  },
  {
    id: 'moss',
    label: 'Moss and roof cleaning',
    line: 'We brush it off by hand. A pressure washer takes the face of the tile with it.',
  },
] as const;
export type ServiceId = (typeof services)[number]['id'];

// The parts, in the order the pulled-apart roof labels them. `side` is which
// side of the model the label sits on.
export const layers = {
  pitched: [
    {
      id: 'slates',
      side: 'right',
      label: 'Slates',
      line: 'Two deep wherever you look, so no joint sits over another.',
    },
    {
      id: 'battens',
      side: 'left',
      label: 'Battens',
      line: 'The timber strips slates are nailed to. They keep every course straight.',
    },
    {
      id: 'membrane',
      side: 'left',
      label: 'Breathable membrane',
      line: 'The second line of defence. If a slate slips, this keeps the rain out and still lets damp air escape.',
    },
    {
      id: 'rafters',
      side: 'left',
      label: 'Rafters',
      line: 'The bones. Everything above is only as straight as these.',
    },
    {
      id: 'insulation',
      side: 'left',
      label: 'Insulation',
      line: 'Cut tight between the rafters. Gaps are where the warmth goes.',
    },
    {
      id: 'flashing',
      side: 'right',
      label: 'Lead flashing',
      line: 'Bends to fit where the roof meets the chimney, and stays where it’s put.',
    },
    {
      id: 'eaves',
      side: 'right',
      label: 'Gutter and fascia',
      line: 'The fascia holds the gutter. The gutter keeps the rain off your walls.',
    },
  ],
  flat: [
    {
      id: 'membrane',
      side: 'right',
      label: 'Top membrane',
      line: 'One skin of rubber or GRP, turned up at the wall so rain can’t get behind it.',
    },
    {
      id: 'insulation',
      side: 'left',
      label: 'Insulation',
      line: 'Sits above the deck, which keeps the timber warm and dry.',
    },
    {
      id: 'vapour',
      side: 'right',
      label: 'Vapour control layer',
      line: 'Stops damp air from the room below getting up into the insulation.',
    },
    {
      id: 'deck',
      side: 'left',
      label: 'Deck',
      line: 'Boards laid to a slight fall, so the water knows which way to go.',
    },
    {
      id: 'joists',
      side: 'left',
      label: 'Joists',
      line: 'They carry the lot, snow and roofers included.',
    },
  ],
} as const;

// Booking a look.
export const roofs = [
  { id: 'slate', label: 'Natural slate', line: 'Thin, grey, slightly uneven.' },
  { id: 'tile', label: 'Clay or concrete tiles', line: 'Thicker, often curved, red to brown.' },
  { id: 'flat', label: 'Flat', line: 'Rubber, GRP or felt.' },
  { id: 'unsure', label: 'Not sure', line: 'No problem, we’ll tell you when we see it.' },
] as const;
export type RoofId = (typeof roofs)[number]['id'];
export const properties = [
  { id: 'terraced', label: 'Terraced' },
  { id: 'semi', label: 'Semi-detached' },
  { id: 'detached', label: 'Detached' },
  { id: 'bungalow', label: 'Bungalow' },
  { id: 'extension', label: 'Extension' },
  { id: 'garage', label: 'Garage' },
] as const;
export const areas = [
  { id: 'ridge', label: 'Ridge', where: 'along the ridge' },
  { id: 'slope', label: 'Slope', where: 'on the slope' },
  { id: 'valley', label: 'Valley', where: 'in a valley' },
  { id: 'chimney', label: 'Chimney', where: 'by the chimney' },
  { id: 'gutter', label: 'Gutter', where: 'at the gutter' },
  { id: 'flat', label: 'Flat section', where: 'on the flat section' },
  { id: 'ceiling', label: 'Inside ceiling', where: 'on the ceiling inside' },
] as const;
export const noticed = [
  { id: 'drip', label: 'Drip or damp patch' },
  { id: 'missing', label: 'Missing or slipped tiles' },
  { id: 'overflow', label: 'Overflowing gutter' },
  { id: 'moss', label: 'Moss' },
  { id: 'draughts', label: 'Draughts' },
  { id: 'storm', label: 'Storm damage' },
  { id: 'check', label: 'Just want it checked' },
] as const;
export const urgency = [
  { id: 'now', label: 'Leaking now' },
  { id: 'soon', label: 'Soon' },
  { id: 'planning', label: 'Planning ahead' },
] as const;

export const roofingDemo = {
  id: 'roofing-22',
  route: '/templates/website/3d/roofing-22/',
  name: 'Tingle & Batten',
  monogram: 'TB',
  area: 'Halifax',
  // A number from Ofcom's drama range: it reaches nobody.
  phone: { display: '01632 960123', tel: '01632960123', international: '441632960123' },
  // No business name in it, so nothing is left over when the name changes.
  email: 'hello@roofer.test',
  hero: {
    title: ['Drips here.', 'Leaks up there.'],
    // The business name goes before the first part, and the area between the two.
    lead: [
      'finds where the water really gets in, and closes it. Slate, tile and flat roofs in',
      'and nearby.',
    ],
  },
  leakingNow: 'Put a bucket under it, move anything valuable, and give us a call.',
  coverage: 'and nearby',
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  times: ['Morning', 'Afternoon'],
  about: [
    'Two of us, one van and a lot of ladders. Whoever looks at your roof is who mends it, so nothing gets lost in between.',
    'We go up, take photos and show you what we found. Then we write down what needs doing now, and what can wait. If it’s one slate, we’ll say it’s one slate.',
  ],
};
