// Change these hex codes and the whole template recolours.
export const THEME = {
  brand: '#121212', // main colour: text, rules, header, footer (Ink)
  accent: '#f2361d', // highlight colour: buttons, playhead, focus marks (Playhead red)
};

// What the studio does. Tapping a service turns the brand block to the face
// it belongs to; video services also change what the clip on the block shows.
// `video` only lists the settings that service changes.
export type ServiceVideo = Partial<{
  kind: 'reel' | 'youtube' | 'promo' | 'logo' | 'event';
  ratio: '9:16' | '1:1' | '16:9';
  captions: boolean;
  mood: 'chilled' | 'upbeat' | 'cinematic';
  pace: number;
}>;
export type Service = {
  id: string;
  label: string;
  line: string;
  face: 'logo' | 'palette' | 'type' | 'video' | 'sign' | 'pack';
  video?: ServiceVideo;
};

export const services: { design: Service[]; video: Service[] } = {
  design: [
    {
      id: 'identity',
      label: 'Logos and brand identities',
      line: 'A mark that works on a van, a cup and a browser tab, not just on a mood board.',
      face: 'logo',
    },
    {
      id: 'guidelines',
      label: 'Brand guidelines',
      line: 'Your colours, type and spacing written down, so the next person gets it right without asking.',
      face: 'palette',
    },
    {
      id: 'social',
      label: 'Social media graphics',
      line: 'Templates you can fill in on a Tuesday night that still look like you.',
      face: 'type',
    },
    {
      id: 'packaging',
      label: 'Packaging',
      line: 'Labels, sleeves and bags designed to be picked up, with artwork files ready for your supplier.',
      face: 'pack',
    },
    {
      id: 'signage',
      label: 'Signage and vehicle graphics',
      line: 'Fascias, window vinyl and van sides, drawn to the real measurements, handed over as artwork files.',
      face: 'sign',
    },
    {
      id: 'digital',
      label: 'Website and digital assets',
      line: 'Banners, icons, email headers and favicons. The artwork, not the build.',
      face: 'type',
    },
  ],
  video: [
    {
      id: 'reels',
      label: 'Short vertical videos',
      line: 'Cut on the beat, framed for a phone and finished in under ten seconds.',
      face: 'video',
      video: { kind: 'reel', ratio: '9:16' },
    },
    {
      id: 'youtube',
      label: 'YouTube edits',
      line: 'Long recordings trimmed to the good bits, with titles and chapters people can find.',
      face: 'video',
      video: { kind: 'youtube', ratio: '16:9' },
    },
    {
      id: 'promo',
      label: 'Promo and advert videos',
      line: 'One message, said clearly, with the call to action on screen long enough to read.',
      face: 'video',
      video: { kind: 'promo', ratio: '1:1' },
    },
    {
      id: 'logo-animation',
      label: 'Logo animations',
      line: 'Three seconds that make your mark feel like it’s always been there.',
      face: 'video',
      video: { kind: 'logo', ratio: '1:1' },
    },
    {
      id: 'captions',
      label: 'Captions and subtitles',
      line: 'Big, readable and timed to the word, for everyone watching on mute.',
      face: 'video',
      video: { captions: true, kind: 'reel', ratio: '9:16' },
    },
    {
      id: 'events',
      label: 'Event highlights',
      line: 'The best ninety seconds of a long day, cut while people still remember it.',
      face: 'video',
      video: { kind: 'event', ratio: '9:16', pace: 0.85 },
    },
    {
      id: 'grading',
      label: 'Colour grading and sound clean-up',
      line: 'Skin tones that look like skin, and the hum taken out from under your voice.',
      face: 'video',
      video: { mood: 'cinematic', ratio: '16:9', kind: 'youtube' },
    },
  ],
};

// HOW A BRAND COMES TOGETHER: one plain sentence each, outside in.
export const layers: [string, string][] = [
  ['Idea', 'The one thing you want people to remember after they’ve walked past.'],
  ['Mark', 'A shape simple enough to draw from memory, and to spot at forty paces.'],
  ['Type', 'The voice your brand speaks in before anyone reads a word.'],
  ['Colour', 'Four or five colours you own, used the same way every time.'],
  ['Motion', 'How your brand moves in the three seconds before someone scrolls past.'],
  [
    'How it’s used',
    'The van, the sign, the cup and the email footer, all agreeing with each other.',
  ],
];

// SHAPE YOUR BRAND, step 6: the creative chat.
export const needs = [
  'A logo',
  'A full brand',
  'A social media kit',
  'Packaging',
  'Signage',
  'Video',
  'Design and video together',
];
export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
export const times = ['09:30', '11:00', '14:00', '16:30'];
export const ways = ['Video call', 'Phone', 'In person at the studio'];

export const designDemo = {
  id: 'design-21',
  route: '/templates/website/3d/design-21/',
  name: 'Kern & Cut',
  monogram: 'KC',
  area: 'Leeds',
  // Ofcom's drama range: a number that can never belong to anyone.
  phone: { display: '01632 960123', tel: '01632960123', international: '441632960123' },
  email: 'hello@kernandcut.test',
  hero: {
    title: ['Make it look', 'like you', 'meant it.'],
    lead: 'Logos, packaging and signs. Short videos, edits and captions. One person does both, so your brand looks and moves the same everywhere.',
  },
  about: [
    'I’m a designer who edits, or an editor who designs. Either way, it means your logo and your videos come from the same pair of hands and never argue with each other.',
    'I like small businesses with strong opinions, short briefs and a deadline. I’ll tell you when something isn’t working, and I’ll show you three better options rather than thirty.',
    'Everything leaves here as proper files: artwork your sign-maker can use, video in the right shape for wherever it’s going, and a one-page guide so it stays right after I’ve gone.',
  ],
  studio: {
    line: 'Unit 4, The Dye Works',
    note: 'Ground floor, door with the red square on it. Visits by arrangement.',
  },
};
