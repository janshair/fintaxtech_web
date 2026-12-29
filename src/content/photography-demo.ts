// Change these hex codes, save, and the whole template recolours.
export const THEME = {
  brand: '#17110e', // main colour: the darkroom black behind everything, and text on paper
  accent: '#c2231a', // highlight colour: the safelight red disc, buttons and pencil marks
};

export type LensId = 'portrait' | 'zoom' | 'macro' | 'wide';

// Sample photos. Sources and licences are in CREDITS.md, next to the files.
// `at` is where to crop from when a photo has to fit a different shape.
export const photos = {
  wheat: {
    alt: 'A woman seen from behind, walking through a wheat field at sunset.',
    size: [640, 955, 1072, 1600],
    at: '50% 34%',
  },
  hair: {
    alt: 'A woman with long curly hair, seen from behind against a low sun.',
    size: [640, 960, 1067, 1600],
    at: '50% 40%',
  },
  hands: {
    alt: 'Two pairs of hands folded together, one older and one younger.',
    size: [640, 960, 1067, 1600],
    at: '50% 52%',
  },
  couple: {
    alt: 'An older couple seen from behind, looking up at the trees.',
    size: [640, 1043, 981, 1600],
    at: '50% 82%',
  },
  silhouette: {
    alt: 'A man in a suit in silhouette in front of a bright studio light.',
    size: [640, 960, 1067, 1600],
    at: '50% 26%',
  },
  window: {
    alt: 'A woman in a blazer seen from behind, looking out of an office window.',
    size: [800, 534, 1600, 1067],
    at: '42% 50%',
  },
  lace: {
    alt: 'A newly married couple’s hands resting on a lace dress.',
    size: [640, 946, 1083, 1600],
    at: '50% 48%',
  },
  rings: {
    alt: 'Two wedding rings held in an open palm.',
    size: [800, 534, 1600, 1067],
    at: '50% 50%',
  },
  candles: {
    alt: 'A long dinner table with candles and pink flowers.',
    size: [800, 534, 1600, 1067],
    at: '50% 50%',
  },
  candelabra: {
    alt: 'A brass candelabra and white roses on an outdoor table.',
    size: [640, 892, 1147, 1600],
    at: '50% 52%',
  },
  toast: {
    alt: 'A raised glass of red wine with garden lights glowing behind it.',
    size: [800, 534, 1600, 1067],
    at: '30% 50%',
  },
  hall: {
    alt: 'A candlelit hall with long tables laid for dinner.',
    size: [800, 534, 1600, 1068],
    at: '50% 60%',
  },
  cup: {
    alt: 'A terracotta cup throwing a long shadow on a white surface.',
    size: [800, 534, 1600, 1067],
    at: '40% 50%',
  },
  ceramics: {
    alt: 'Four handmade ceramic cups against a white wall.',
    size: [800, 534, 1600, 1067],
    at: '40% 60%',
  },
  bread: {
    alt: 'Sliced bread, onions and a clay pot in low side light.',
    size: [800, 536, 1600, 1072],
    at: '50% 60%',
  },
  cake: {
    alt: 'Hands setting down a chocolate cake topped with red berries.',
    size: [640, 960, 1067, 1600],
    at: '50% 74%',
  },
  sofa: {
    alt: 'A bright living room with a grey corner sofa and striped sunlight.',
    size: [800, 534, 1600, 1067],
    at: '50% 60%',
  },
  forest: {
    alt: 'Two armchairs by a tall window looking out on a pine wood.',
    size: [800, 534, 1600, 1067],
    at: '50% 55%',
  },
  velvet: {
    alt: 'A green velvet sofa with sunlight falling through a blind.',
    size: [800, 533, 1600, 1066],
    at: '50% 50%',
  },
} as const satisfies Record<
  string,
  { alt: string; size: readonly [number, number, number, number]; at: string }
>;
export type PhotoId = keyof typeof photos;

// `note` is what the camera’s readout says when it’s picked; `open` is how far
// the aperture opens for it (1 is wide open).
export type Choice = { id: string; label: string; note: string; photo?: PhotoId; open?: number };
export type Question = {
  id:
    | 'where'
    | 'people'
    | 'side'
    | 'venue'
    | 'part'
    | 'kind'
    | 'long'
    | 'items'
    | 'style'
    | 'use'
    | 'rooms';
  label: string;
  choices: Choice[];
};
const people = (studio: PhotoId, out: PhotoId, work: PhotoId = studio): Question[] => [
  {
    id: 'where',
    label: 'Where shall we do it?',
    choices: [
      { id: 'studio', label: 'In the studio', note: 'My light, my kettle.', photo: studio },
      { id: 'home', label: 'At home', note: 'Don’t tidy up. Well, tidy that bit.', photo: studio },
      {
        id: 'location',
        label: 'On location',
        note: 'Somewhere you’d actually go. Bring a coat.',
        photo: out,
      },
      {
        id: 'work',
        label: 'At your workplace',
        note: 'At your desk, by the window, away from the printer.',
        photo: work,
      },
    ],
  },
  {
    id: 'people',
    label: 'How many people?',
    choices: [
      {
        id: '1',
        label: 'Just one',
        note: 'Wide open. You’re sharp, the rest of the world isn’t.',
        open: 1,
      },
      { id: '2', label: 'Two', note: 'One click tighter, so you’re both sharp.', open: 0.74 },
      {
        id: '5',
        label: '3 to 5',
        note: 'Closed down a bit more. Nobody on the end goes fuzzy.',
        open: 0.46,
      },
      {
        id: '6',
        label: '6 or more',
        note: 'Nearly shut. Everyone’s sharp, even the one pulling a face.',
        open: 0.24,
      },
    ],
  },
  {
    id: 'side',
    label: 'Indoors or outdoors?',
    choices: [
      { id: 'in', label: 'Indoors', note: 'Window light does most of the work.', photo: studio },
      {
        id: 'out',
        label: 'Outdoors',
        note: 'The weather gets a say. It’s often right.',
        photo: out,
      },
    ],
  },
];
const things = (plain: PhotoId, styled: PhotoId): Question[] => [
  {
    id: 'items',
    label: 'How many items?',
    choices: [
      { id: '1', label: 'Just one', note: 'Closer than you’d think is polite.', open: 0.6 },
      { id: '5', label: '2 to 5', note: 'Each one gets its own bit of light.', open: 0.46 },
      {
        id: '12',
        label: '6 to 12',
        note: 'Same light, same angle, all the way along.',
        open: 0.34,
      },
      {
        id: 'more',
        label: 'A whole shelf',
        note: 'I’ll clear the table. And the other table.',
        open: 0.22,
      },
    ],
  },
  {
    id: 'style',
    label: 'What goes behind them?',
    choices: [
      {
        id: 'plain',
        label: 'Plain backgrounds',
        note: 'Nothing back there but light.',
        photo: plain,
      },
      {
        id: 'styled',
        label: 'Styled scenes',
        note: 'I’ll bring linen, boards and too many spoons.',
        photo: styled,
      },
    ],
  },
];

// The eight kinds of shoot. The first photo is the one on the camera’s screen.
export type Shoot = {
  id: string;
  name: string;
  hint?: string;
  line: string;
  lens: LensId;
  photos: PhotoId[];
  next: string;
  questions: Question[];
};
export const shoots: Shoot[] = [
  {
    id: 'portraits',
    name: 'Portraits',
    line: 'Don’t bring your best smile. Bring your normal one. It photographs better.',
    lens: 'portrait',
    photos: ['wheat', 'hair'],
    next: 'New haircut? Come back and we’ll prove it happened.',
    questions: people('hair', 'wheat'),
  },
  {
    id: 'family',
    name: 'Families',
    line: 'Someone will blink. Someone will sulk. That’s usually the one you all send each other.',
    lens: 'portrait',
    photos: ['couple', 'hands'],
    next: 'Same again next year? Somebody will have grown. Somebody will deny it.',
    questions: people('hands', 'couple'),
  },
  {
    id: 'headshots',
    name: 'Headshots',
    hint: 'for you or your team',
    line: 'Nobody likes having this done. Bring a coffee and complain about it. That’s usually when I get the good one.',
    lens: 'portrait',
    photos: ['silhouette', 'window'],
    next: 'New starters? Send them my way before they use a holiday selfie.',
    questions: people('silhouette', 'window', 'window'),
  },
  {
    id: 'wedding',
    name: 'Weddings',
    line: 'I’ll be the one behind the pillar with the long lens. You’ll forget I came. Your nan will ask me to dance.',
    lens: 'zoom',
    photos: ['lace', 'rings', 'candles', 'candelabra'],
    next: 'An anniversary, perhaps? Same two people, slightly better shoes.',
    questions: [
      {
        id: 'venue',
        label: 'What sort of venue?',
        choices: [
          { id: 'church', label: 'Church', note: 'Quiet shoes on. Long lens on.' },
          { id: 'registry', label: 'Registry office', note: 'Small room, big window, usually.' },
          {
            id: 'hotel',
            label: 'Hotel',
            note: 'Good carpets. Low light. Fine by me.',
            photo: 'candles',
          },
          {
            id: 'outdoors',
            label: 'Outdoors',
            note: 'I’ll bring the clear umbrellas.',
            photo: 'candelabra',
          },
          {
            id: 'other',
            label: 'Somewhere else',
            note: 'Barn, boat, back garden. Tell me in the note.',
          },
        ],
      },
      {
        id: 'part',
        label: 'How much of the day?',
        choices: [
          {
            id: 'ready',
            label: 'Getting ready',
            note: 'Hairspray, nerves and somebody hunting for a shoe.',
            open: 1,
            photo: 'lace',
          },
          {
            id: 'ceremony',
            label: 'The ceremony',
            note: 'Back of the room. Not a sound.',
            open: 0.8,
            photo: 'rings',
          },
          {
            id: 'reception',
            label: 'The reception',
            note: 'Speeches, cake, your uncle’s one dance.',
            open: 0.9,
            photo: 'candles',
          },
          {
            id: 'all',
            label: 'All day',
            note: 'From the shoelaces to the last song.',
            open: 0.7,
            photo: 'lace',
          },
        ],
      },
    ],
  },
  {
    id: 'event',
    name: 'Events',
    line: 'I look for the laugh just after the joke. The joke itself is never as good.',
    lens: 'zoom',
    photos: ['toast', 'hall'],
    next: 'Doing it again next year? Let’s get it in the diary before the caterers do.',
    questions: [
      {
        id: 'kind',
        label: 'What’s the occasion?',
        choices: [
          {
            id: 'party',
            label: 'A party',
            note: 'I’ll find the good corner of the room.',
            photo: 'toast',
          },
          {
            id: 'work',
            label: 'A work do',
            note: 'Fewer handshakes. More actual laughing.',
            photo: 'hall',
          },
          {
            id: 'launch',
            label: 'A launch',
            note: 'The new thing, and the faces seeing it.',
            photo: 'toast',
          },
          {
            id: 'other',
            label: 'Something else',
            note: 'Tell me about it in the note.',
            photo: 'hall',
          },
        ],
      },
      {
        id: 'long',
        label: 'Roughly how long?',
        choices: [
          { id: 'short', label: 'An hour or two', note: 'In, round the room, out.', open: 0.9 },
          { id: 'half', label: 'Half a day', note: 'Time to get everybody once.', open: 0.75 },
          {
            id: 'evening',
            label: 'An evening',
            note: 'I’ll stay until the ties come off.',
            open: 1,
          },
          { id: 'all', label: 'All day', note: 'I’ll bring a second sandwich.', open: 0.6 },
        ],
      },
    ],
  },
  {
    id: 'product',
    name: 'Products',
    line: 'I’ll spend longer lighting one mug than most people spend choosing one.',
    lens: 'macro',
    photos: ['cup', 'ceramics'],
    next: 'Another launch coming? Same light, same angles, so the shop still matches.',
    questions: things('cup', 'ceramics'),
  },
  {
    id: 'food',
    name: 'Food',
    line: 'I shoot it while it’s hot. Then somebody has to eat it, and I’ve never once said no.',
    lens: 'macro',
    photos: ['bread', 'cake'],
    next: 'New menu? I’m available. And hungry.',
    questions: things('bread', 'cake'),
  },
  {
    id: 'property',
    name: 'Property',
    line: 'First I hide the bins, the bath mat and the dog. Then I wait for the light to come round.',
    lens: 'wide',
    photos: ['forest', 'sofa', 'velvet'],
    next: 'Another set of keys? I’ll bring the wide lens and the lint roller.',
    questions: [
      {
        id: 'use',
        label: 'What sort of place?',
        choices: [
          { id: 'home', label: 'A home', note: 'Lamps on, loo seats down.', photo: 'sofa' },
          {
            id: 'commercial',
            label: 'A commercial space',
            note: 'Before opening, so nobody’s in shot.',
            photo: 'forest',
          },
        ],
      },
      {
        id: 'rooms',
        label: 'How many rooms or areas?',
        choices: [
          {
            id: '3',
            label: '1 to 3',
            note: 'Small job. Same fuss over the curtains.',
            open: 0.5,
            photo: 'velvet',
          },
          { id: '6', label: '4 to 6', note: 'Room by room, following the sun.', open: 0.42 },
          {
            id: '10',
            label: '7 to 10',
            note: 'I’ll need the wide lens and a sandwich.',
            open: 0.34,
          },
          {
            id: 'more',
            label: 'More than 10',
            note: 'Send a floor plan and I’ll plan the light.',
            open: 0.26,
          },
        ],
      },
    ],
  },
];

export const lenses: Record<LensId, { name: string; line: string }> = {
  portrait: {
    name: 'the portrait lens',
    line: 'Short, fat and very wide open. You stay sharp, the wheelie bins melt away.',
  },
  zoom: {
    name: 'the zoom',
    line: 'From the back of the church to the front of the face, without moving my feet.',
  },
  macro: {
    name: 'the macro',
    line: 'Focuses closer than your eyes can. Every crumb gets a say.',
  },
  wide: {
    name: 'the wide-angle',
    line: 'Fits the whole room in, even when I’m standing in the bath.',
  },
};

// The portrait lens, taken apart. Order runs from the front to the camera.
export const parts = [
  [
    'front',
    'Front element',
    'The big curved glass that gathers the light. Also the bit everyone puts a thumb on.',
  ],
  ['focus', 'Focus ring', 'Turn it and the sharp part moves. For portraits, that means the eyes.'],
  [
    'group',
    'Focus group',
    'This glass slides to bring your face into focus and leave the wallpaper out of it.',
  ],
  [
    'iris',
    'Aperture blades',
    'The lens’s iris: wide open for a soft background, closed down when everything needs to be sharp.',
  ],
  [
    'rear',
    'Rear element',
    'The last glass before the camera. It lands the picture on the sensor, corner to corner.',
  ],
  [
    'mount',
    'Mount',
    'Twist, click, locked. It’s how one camera does both your wedding and your kitchen.',
  ],
] as const;

export const times = [
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'golden', label: 'Golden hour' },
] as const;

export const photographyDemo = {
  id: 'photography-25',
  route: '/templates/website/3d/photography-25/',
  name: 'Shoot by Inse',
  monogram: 'SI',
  area: 'Stirling',
  // Calls, WhatsApp and email reach FinTaxTech.
  phone: { display: '07442 906018', tel: '07442906018', international: '447442906018' },
  email: 'ask@fintaxtech.co.uk',
  hero: {
    title: ['Don’t look', 'at the camera.'],
    // The area from the preview link (or the sample area) goes between these two parts.
    lead: [
      'Hard, I know. It’s right there. I’ll keep you talking until you forget about it. Portraits, families, weddings and work in',
      'and nearby.',
    ],
    after: ['There.', 'Didn’t feel a thing.'],
  },
  about: [
    'I turn up early, move one chair, then talk to you about your dog. By the time you’ve relaxed I’ve usually got it.',
    'I don’t do “say cheese”. Cheese gives you the face you pull at the dentist. I’d rather wait for the one your friends would recognise.',
    'Afterwards you get an online gallery. Most people open it with one eye shut.',
  ],
};
