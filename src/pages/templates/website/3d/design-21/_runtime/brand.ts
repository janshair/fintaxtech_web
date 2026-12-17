// Kern & Cut: everything a generated brand is made from. Pure data and maths,
// no DOM, so the page, the 3D block, the flat fallback and the brief card all
// read the same answers.

export type Biz = 'cafe' | 'trades' | 'salon' | 'shop' | 'consultancy' | 'other';
export type TypeId = 'rounded' | 'modern' | 'serif' | 'hand';
export type VideoKind = 'reel' | 'youtube' | 'promo' | 'logo' | 'event';
export type Ratio = '9:16' | '1:1' | '16:9';
export type Mood = 'chilled' | 'upbeat' | 'cinematic';

export type Swatch = { name: string; hex: string };
export type Palette = {
  id: string;
  name: string;
  // bg: the block's paper · ink: text · main: the brand colour · second and pop: support
  bg: Swatch;
  ink: Swatch;
  main: Swatch;
  second: Swatch;
  pop: Swatch;
};

export type Brand = {
  name: string;
  biz: Biz;
  // 0 = playful · bold · classic, 1 = serious · calm · modern
  serious: number;
  calm: number;
  modern: number;
  palette: number;
  type: TypeId;
  video: {
    kind: VideoKind;
    ratio: Ratio;
    pace: number; // 0 calm, 1 punchy
    captions: boolean;
    mood: Mood;
  };
};

export const defaultBrand = (): Brand => ({
  name: 'Your Business',
  biz: 'cafe',
  serious: 0.3,
  calm: 0.35,
  modern: 0.6,
  palette: 0,
  type: 'rounded',
  video: { kind: 'reel', ratio: '9:16', pace: 0.55, captions: true, mood: 'upbeat' },
});

const sw = (name: string, hex: string): Swatch => ({ name, hex });
// Six curated palettes. Every text pair the faces draw is checked for AA
// contrast (4.5:1) in tests/design-21.test.ts.
export const palettes: Palette[] = [
  {
    id: 'greengrocer',
    name: 'Greengrocer',
    bg: sw('Oat', '#f5f0e4'),
    ink: sw('Forest', '#18291f'),
    main: sw('Basil', '#2d6a43'),
    second: sw('Marigold', '#f3ae3d'),
    pop: sw('Radish', '#c43c22'),
  },
  {
    id: 'harbour',
    name: 'Harbour',
    bg: sw('Sea mist', '#eaf1f4'),
    ink: sw('Deep water', '#0e2233'),
    main: sw('Harbour blue', '#1b5c8a'),
    second: sw('Shallows', '#a6d6e4'),
    pop: sw('Buoy', '#f5c24c'),
  },
  {
    id: 'rhubarb',
    name: 'Rhubarb',
    bg: sw('Custard', '#fbf1df'),
    ink: sw('Bramble', '#2a1119'),
    main: sw('Rhubarb', '#b8284a'),
    second: sw('Blush', '#f5b6c2'),
    pop: sw('Stalk', '#3f7631'),
  },
  {
    id: 'night-shift',
    name: 'Night shift',
    bg: sw('Midnight', '#15171d'),
    ink: sw('Chalk', '#f3eee4'),
    main: sw('Sodium', '#ffc531'),
    second: sw('Brick', '#e2583e'),
    pop: sw('Signal', '#4fc3a1'),
  },
  {
    id: 'clay-court',
    name: 'Clay court',
    bg: sw('Linen', '#f6ebe0'),
    ink: sw('Espresso', '#2b1a12'),
    main: sw('Terracotta', '#a5481f'),
    second: sw('Slate', '#2f4858'),
    pop: sw('Straw', '#ebc664'),
  },
  {
    id: 'mint-condition',
    name: 'Mint condition',
    bg: sw('Peppermint', '#ecf6f0'),
    ink: sw('Pine', '#0f2a24'),
    main: sw('Jade', '#08745f'),
    second: sw('Apricot', '#ffcf9e'),
    pop: sw('Coral', '#f76c5e'),
  },
];

export type TypeStyle = {
  id: TypeId;
  label: string;
  family: string; // CSS family name
  file: string; // in fonts/
  // Optical tweaks so four very different faces sit at the same visual size.
  scale: number;
  track: number; // extra tracking for caps, in em
  caps: boolean; // set the wordmark in capitals when serious
};
export const typeStyles: Record<TypeId, TypeStyle> = {
  rounded: {
    id: 'rounded',
    label: 'Friendly rounded',
    family: 'KC Fredoka',
    file: 'fredoka-600.woff2',
    scale: 1,
    track: 0.02,
    caps: true,
  },
  modern: {
    id: 'modern',
    label: 'Sharp modern',
    family: 'KC Space Grotesk',
    file: 'space-grotesk-700.woff2',
    scale: 0.98,
    track: 0.04,
    caps: true,
  },
  serif: {
    id: 'serif',
    label: 'Classic serif',
    family: 'KC DM Serif Display',
    file: 'dm-serif-display-400.woff2',
    scale: 1.08,
    track: 0.06,
    caps: true,
  },
  hand: {
    id: 'hand',
    label: 'Hand-drawn',
    family: 'KC Caveat',
    file: 'caveat-700.woff2',
    scale: 1.3,
    track: 0,
    caps: false,
  },
};
export const BODY = 'KC Geist';

// What each business type puts on the block, and the words its clip uses.
export type BizInfo = {
  label: string;
  sign: 'fascia' | 'van' | 'window' | 'plaque';
  pack: 'cup' | 'cards' | 'bottle' | 'bag' | 'letter';
  signLabel: string;
  packLabel: string;
  headline: string; // type specimen and the clip's hook
  body: string;
  cta: string;
  words: string[]; // kinetic type
  captions: string[];
  phone: string;
};
export const bizInfo: Record<Biz, BizInfo> = {
  cafe: {
    label: 'Café',
    sign: 'fascia',
    pack: 'cup',
    signLabel: 'Shop fascia',
    packLabel: 'Cup sleeve',
    headline: 'Fresh bread by seven.',
    body: 'Flat whites, proper toast and a window seat with your name on it.',
    cta: 'Come in for a coffee',
    words: ['Oven on.', 'Doors open.', 'Kettle’s', 'always on.'],
    captions: ['First batch is out at seven', 'grab a window seat', 'see you in the morning'],
    phone: 'Open 7 till 4',
  },
  trades: {
    label: 'Trades',
    sign: 'van',
    pack: 'cards',
    signLabel: 'Van side',
    packLabel: 'Business cards',
    headline: 'Booked in. Done properly.',
    body: 'Turns up when we say, tidies up after, explains the job in plain English.',
    cta: 'Ask for a visit',
    words: ['On time.', 'Tidy.', 'Done', 'properly.'],
    captions: ['We turn up when we say', 'and leave it tidier', 'than we found it'],
    phone: 'Call for a visit',
  },
  salon: {
    label: 'Salon',
    sign: 'window',
    pack: 'bottle',
    signLabel: 'Window vinyl',
    packLabel: 'Product label',
    headline: 'Fresh cut, Friday feeling.',
    body: 'Cuts, colour and a chair that’s worth sitting in. Walk-ins when we can.',
    cta: 'Book a chair',
    words: ['Sit back.', 'Fresh', 'cut.', 'Friday.'],
    captions: ['Book your chair for Friday', 'colour, cut and a coffee', 'walk out feeling new'],
    phone: 'Walk-ins welcome',
  },
  shop: {
    label: 'Shop',
    sign: 'window',
    pack: 'bag',
    signLabel: 'Window sign',
    packLabel: 'Carrier bag',
    headline: 'New in this week.',
    body: 'Small batches, picked by hand, wrapped while you wait.',
    cta: 'Come in this week',
    words: ['New in.', 'Small', 'batches.', 'Go on.'],
    captions: ['New stock lands on Thursday', 'small batches only', 'wrapped while you wait'],
    phone: 'Open every day',
  },
  consultancy: {
    label: 'Consultancy',
    sign: 'plaque',
    pack: 'letter',
    signLabel: 'Door plaque',
    packLabel: 'Letterhead',
    headline: 'Clear advice, plainly put.',
    body: 'We read the fine detail so you can get back to running things.',
    cta: 'Book a first chat',
    words: ['Less', 'jargon.', 'More', 'answers.'],
    captions: ['Plain answers to messy questions', 'one page, not fifty', 'book a first chat'],
    phone: 'Book a first chat',
  },
  other: {
    label: 'Something else',
    sign: 'fascia',
    pack: 'letter',
    signLabel: 'Fascia sign',
    packLabel: 'Stationery',
    headline: 'Made for round here.',
    body: 'Whatever you do, it should look like you meant it.',
    cta: 'Say hello',
    words: ['Made', 'round', 'here.', 'Say hi.'],
    captions: ['Made for people round here', 'say hello this week', 'we’d love to meet you'],
    phone: 'Say hello',
  },
};

// ---------------------------------------------------------------- colour maths
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
// Text colour for a fill: the palette's ink or paper, whichever reads better.
export const onColour = (fill: string, p: Palette) =>
  contrast(fill, p.ink.hex) >= contrast(fill, p.bg.hex) ? p.ink.hex : p.bg.hex;
export const swatches = (p: Palette) => [p.main, p.second, p.pop, p.ink, p.bg];

// ---------------------------------------------------------------- the mark
// A mark is two or three basic shapes on a 12-unit grid, chosen and spaced by
// the personality sliders. Constructions are hand-designed; the sliders only
// pick between them and tune them, so every result stays a credible logo.
export type Prim = 'circle' | 'arch' | 'square' | 'triangle' | 'bar' | 'dot' | 'quarter' | 'ring';
export type Part = {
  prim: Prim;
  x: number; // centre, grid units (-6 to 6)
  y: number;
  w: number;
  h: number;
  rot: number; // degrees
  fill: 'main' | 'second' | 'pop' | 'ink' | 'ground'; // ground: knocked out of the shape behind
  outline: boolean;
  delay: number; // 0 to 1, for the build animation
};
export type Mark = {
  construction: string;
  parts: Part[];
  radius: number; // corner rounding for squares, share of size
  stroke: number; // outline width in grid units
  tilt: number; // degrees; playful marks lean a little
  lockup: 'stacked' | 'side';
  caps: boolean;
  track: number; // extra wordmark tracking, em
  badge: 'none' | 'circle' | 'square';
};

// Small deterministic hash so the same name always gets the same mark.
export function hash(text: string) {
  let h = 2166136261;
  for (const ch of text.toLowerCase()) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619);
  return (h >>> 0) / 4294967296;
}

type Construction = {
  id: string;
  // where it feels at home: [serious, calm, modern]
  home: [number, number, number];
  build: (k: Knobs) => Part[];
};
type Knobs = {
  round: boolean; // playful: round shapes
  gap: number; // grid units between shapes
  lean: number; // playful bounce, degrees
  solid: boolean; // bold: filled shapes
};
const P = (
  prim: Prim,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: Part['fill'],
  extra: Partial<Part> = {},
): Part => ({ prim, x, y, w, h, rot: 0, fill, outline: false, delay: 0, ...extra });

const constructions: Construction[] = [
  {
    // A rising sun over a horizon bar.
    id: 'sunrise',
    home: [0.25, 0.7, 0.35],
    build: (k) => [
      P('arch', 0, -0.6 - k.gap / 2, 8.6, 4.3, 'main'),
      P('bar', 0, 2.2 + k.gap / 2, 8.6, 1.6, 'ink', { delay: 0.35 }),
      P('dot', 3.4, -4.6, 1.6, 1.6, 'pop', { delay: 0.7 }),
    ],
  },
  {
    // Two overlapping forms of different sizes, set on a diagonal; the shared
    // area takes the ink. (Never two equal circles side by side: that reads
    // as a well-known card brand.)
    id: 'overlap',
    home: [0.35, 0.3, 0.85],
    build: (k) =>
      k.round
        ? [
            P('circle', -1.3, -1.3, 7.4, 7.4, 'main'),
            P('square', 2.4, 2.4, 4.8, 4.8, 'second', { delay: 0.3 }),
          ]
        : [
            P('square', -1.6, 1.6, 6.4, 6.4, 'main'),
            P('square', 1.6, -1.6, 6.4, 6.4, 'second', { delay: 0.3 }),
          ],
  },
  {
    // Four quarters on a 2×2 grid, one turned.
    id: 'quarters',
    home: [0.6, 0.45, 0.9],
    build: (k) => {
      const s = 4.6,
        o = s / 2 + k.gap / 2;
      return [
        P('quarter', -o, -o, s, s, 'main', { rot: 0 }),
        P(k.round ? 'quarter' : 'square', o, -o, s, s, 'second', { rot: 90, delay: 0.15 }),
        P('quarter', -o, o, s, s, 'pop', { rot: 270, delay: 0.3 }),
        P(k.round ? 'circle' : 'quarter', o, o, s, s, 'main', { rot: 180, delay: 0.45 }),
      ];
    },
  },
  {
    // The initial inside a badge.
    id: 'monogram',
    home: [0.65, 0.55, 0.15],
    build: (k) => [P(k.round ? 'circle' : 'square', 0, 0, 10, 10, 'main')],
  },
  {
    // A doorway: an open door with a little light above it.
    id: 'doorway',
    home: [0.15, 0.3, 0.3],
    build: (k) => {
      const inner = 3.2 + k.gap * 0.4;
      return [
        P(k.round ? 'arch' : 'square', 0, 0, 7.6, 10.4, 'main'),
        P(k.round ? 'arch' : 'square', 0, 5.2 - inner * 0.8, inner, inner * 1.6, 'ground', {
          delay: 0.3,
        }),
        P('dot', 0, -2.2, 1.9, 1.9, 'pop', { delay: 0.55 }),
      ];
    },
  },
  {
    // Three steps up and to the right.
    id: 'steps',
    home: [0.85, 0.6, 0.7],
    build: (k) => {
      const s = 3.3,
        o = s + k.gap * 0.6;
      const prim: Prim = k.round ? 'circle' : 'square';
      return [
        P(prim, -o, o, s, s, 'main'),
        P(prim, 0, 0, s, s, 'main', { delay: 0.2 }),
        P(prim, o, -o, s, s, 'pop', { delay: 0.4 }),
      ];
    },
  },
  {
    // A ring with a dot orbiting it.
    id: 'orbit',
    home: [0.3, 0.75, 0.75],
    build: (k) => [
      P('ring', -0.6, 0.6, 8.4, 8.4, 'main'),
      P('dot', 3.6, -3.6, 2.6 - k.gap * 0.2, 2.6 - k.gap * 0.2, 'pop', { delay: 0.4 }),
    ],
  },
];

export function makeMark(brand: Pick<Brand, 'name' | 'serious' | 'calm' | 'modern'>): Mark {
  const { serious, calm, modern } = brand;
  const seed = hash(brand.name || 'Your Business');
  const knobs: Knobs = {
    round: serious < 0.5,
    gap: 0.3 + calm * 1.6,
    lean: serious < 0.3 ? -8 * (0.3 - serious) * 3 : 0,
    solid: calm < 0.62,
  };
  // Closest construction to the sliders, with the name as a gentle tie-break.
  let best = constructions[0],
    bestScore = Infinity;
  constructions.forEach((c, i) => {
    const d =
      (c.home[0] - serious) ** 2 * 1.2 + (c.home[1] - calm) ** 2 * 0.8 + (c.home[2] - modern) ** 2;
    const jitter = ((seed * 7.3 + i * 0.618) % 1) * 0.05;
    if (d + jitter < bestScore) {
      best = c;
      bestScore = d + jitter;
    }
  });
  let parts = best.build(knobs);
  // Calm marks go to outlines, but keep one solid anchor so they never look empty.
  // A knocked-out part becomes a second outline in the brand colour.
  if (!knobs.solid)
    parts = parts.map((p, i) => ({
      ...p,
      outline: i !== parts.length - 1 || parts.length === 1,
      fill: p.fill === 'ground' ? 'main' : p.fill,
    }));
  if (knobs.lean)
    parts = parts.map((p, i) =>
      i === parts.length - 1 && p.prim !== 'dot' && p.prim !== 'circle'
        ? { ...p, rot: p.rot + knobs.lean }
        : p,
    );
  return {
    construction: best.id,
    parts,
    radius: Math.max(0, 0.42 - serious * 0.5) * (modern > 0.5 ? 0.7 : 1),
    stroke: 2.2 - calm * 1.4,
    tilt: serious < 0.22 ? -7 * (1 - serious / 0.22) : 0,
    lockup: modern >= 0.5 ? 'side' : 'stacked',
    caps: serious >= 0.45,
    track: serious >= 0.45 ? 0.04 + calm * 0.12 : calm * 0.04,
    badge: best.id === 'monogram' ? (knobs.round ? 'circle' : 'square') : 'none',
  };
}

// One letter for a badge: the first letter of the name.
export const initial = (name: string) =>
  [...(name.match(/[\p{L}\p{N}]/u)?.[0] ?? 'Y')][0].toUpperCase();

// Plain words for the personality, used in alt text and the brief.
export function personalityWords(b: Pick<Brand, 'serious' | 'calm' | 'modern'>) {
  const pick = (v: number, lo: string, hi: string) =>
    v < 0.35 ? lo : v > 0.65 ? hi : `a bit ${v < 0.5 ? lo : hi}`;
  return [
    pick(b.serious, 'playful', 'serious'),
    pick(b.calm, 'bold', 'calm'),
    pick(b.modern, 'classic', 'modern'),
  ];
}
