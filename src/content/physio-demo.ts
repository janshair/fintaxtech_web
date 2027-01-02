// Change these hex codes, save, and the whole template recolours.
export const THEME = {
  brand: '#34122c', // main colour: headings, text and the stand, a deep aubergine
  accent: '#ee5a45', // highlight colour: buttons and the coral bands
};

export type JointId = 'knee' | 'shoulder' | 'ankle' | 'spine';
export type HelpId = 'knees' | 'shoulders' | 'ankles' | 'backs' | 'sport' | 'operation' | 'desk';
export type VisitId = 'first' | 'follow' | 'massage' | 'call';
export type PlaceId = 'clinic' | 'video';
export type TimeId = 'early' | 'day' | 'evening';

// The joints, in the words the page uses for them. `parts` are the pieces that can be
// picked out: the keys are the ones in _runtime/joints.ts.
export const joints: {
  id: JointId;
  name: string;
  plural: string; // finishes the headline "Clever things, …"
  slider: string;
  ends: [string, string]; // either end of the slider
  parts: { id: string; keys: string[]; name: string; line: string }[];
}[] = [
  {
    id: 'knee',
    name: 'Knee',
    plural: 'knees',
    slider: 'Bend the knee',
    ends: ['Straight', 'Bent'],
    parts: [
      { id: 'thigh', keys: ['femur'], name: 'Thigh bone', line: 'The longest bone you have. Its rounded end rolls on the shin.' },
      { id: 'shin', keys: ['tibia'], name: 'Shin bone', line: 'The flat top is what the thigh bone rolls on.' },
      { id: 'kneecap', keys: ['patella', 'patellaCartilage'], name: 'Kneecap', line: 'It slides in a groove and gives the thigh muscles more pull.' },
      { id: 'cartilage', keys: ['femurCartilage', 'tibiaCartilage'], name: 'Cartilage', line: 'A smooth layer where the bones meet.' },
      { id: 'meniscus', keys: ['meniscus'], name: 'Meniscus', line: 'Two C-shaped cushions that share out the load.' },
      { id: 'ligaments', keys: ['mcl', 'lcl', 'acl', 'pcl'], name: 'Ligaments', line: 'Two at the sides and two crossing in the middle. They tie bone to bone.' },
      { id: 'front', keys: ['rectus', 'lateralis', 'medialis', 'patellar'], name: 'Thigh muscles', line: 'They straighten the knee. Watch them stretch as it bends.' },
      { id: 'back', keys: ['biceps', 'semimem'], name: 'Hamstrings', line: 'They bend the knee, and shorten as they do it.' },
    ],
  },
  {
    id: 'shoulder',
    name: 'Shoulder',
    plural: 'shoulders',
    slider: 'Lift the arm',
    ends: ['Arm down', 'Lifted'],
    parts: [
      { id: 'arm', keys: ['humerus'], name: 'Upper arm bone', line: 'Its round head sits against the shoulder blade like a ball on a saucer.' },
      { id: 'blade', keys: ['scapula'], name: 'Shoulder blade', line: 'It holds the socket, and glides over your ribs as you reach.' },
      { id: 'collar', keys: ['clavicle'], name: 'Collarbone', line: 'The strut that keeps your arm out to the side.' },
      { id: 'cartilage', keys: ['ballCartilage', 'socketCartilage'], name: 'Cartilage', line: 'A smooth layer where the bones meet.' },
      { id: 'rim', keys: ['labrum'], name: 'Soft rim', line: 'It makes a shallow socket a little deeper.' },
      { id: 'cuff', keys: ['supra', 'infra', 'teres', 'subscap'], name: 'Rotator cuff', line: 'Four small muscles that hold the ball in the middle of its socket.' },
      { id: 'ligaments', keys: ['hook', 'tie'], name: 'Ligaments', line: 'They tie the collarbone and shoulder blade together.' },
    ],
  },
  {
    id: 'ankle',
    name: 'Ankle',
    plural: 'ankles',
    slider: 'Rock the ankle',
    ends: ['Leaning back', 'Leaning forward'],
    parts: [
      { id: 'shin', keys: ['tibia', 'fibula'], name: 'Shin bones', line: 'Two of them. Their ends are the knobbly bits either side of your ankle.' },
      { id: 'talus', keys: ['talus'], name: 'Ankle bone', line: 'The shin rocks over its rounded top with every step.' },
      { id: 'heel', keys: ['calcaneus'], name: 'Heel bone', line: 'The first part to land when you walk.' },
      { id: 'foot', keys: ['midfoot', 'forefoot'], name: 'Foot', line: 'Lots of small bones that bend a little each.' },
      { id: 'cartilage', keys: ['talusCartilage', 'tibiaCartilage'], name: 'Cartilage', line: 'A smooth layer where the bones meet.' },
      { id: 'ligaments', keys: ['front', 'side', 'inner', 'sole'], name: 'Ligaments', line: 'They tie bone to bone on both sides, and run along the sole.' },
      { id: 'calf', keys: ['calf'], name: 'Calf and Achilles', line: 'The Achilles tendon ties the calf muscle to your heel. Lean forward and it stretches.' },
      { id: 'front', keys: ['shin', 'outer'], name: 'Shin muscles', line: 'They lift the foot and steady it from the sides.' },
    ],
  },
  {
    id: 'spine',
    name: 'Back',
    plural: 'backs',
    slider: 'Bend the back',
    ends: ['Leaning back', 'Bending forward'],
    parts: [
      { id: 'bones', keys: ['v1', 'v2', 'v3', 'v4', 'v5'], name: 'Back bones', line: 'Five in the lower back, stacked. Each one moves a little.' },
      { id: 'discs', keys: ['disc1', 'disc2', 'disc3', 'disc4'], name: 'Discs', line: 'Tough, springy pads. They give on one side and open on the other as you bend.' },
      { id: 'ligaments', keys: ['front', 'tips'], name: 'Ligaments', line: 'Long straps, front and back, that hold the stack together.' },
      { id: 'long', keys: ['longL', 'longR'], name: 'Long back muscles', line: 'They lengthen to let you down, and shorten to bring you back up.' },
      { id: 'deep', keys: ['deep'], name: 'Deep hip muscle', line: 'It runs from your back to the front of your hip.' },
    ],
  },
];

// What we help with. Each choice brings its own joint to the stand.
export const help: { id: HelpId; name: string; joint: JointId; line: string }[] = [
  {
    id: 'knees',
    name: 'Knees',
    joint: 'knee',
    line: 'Knees take your weight on every step and every stair. We’ll watch yours do both before we say anything.',
  },
  {
    id: 'shoulders',
    name: 'Shoulders',
    joint: 'shoulder',
    line: 'Shoulders move more than any other joint, so a lot has to work together. We’ll look at how yours moves first.',
  },
  {
    id: 'ankles',
    name: 'Ankles and feet',
    joint: 'ankle',
    line: 'About a quarter of your bones are in your feet. Bring the shoes you wear most, and we’ll watch you walk in them.',
  },
  {
    id: 'backs',
    name: 'Backs and necks',
    joint: 'spine',
    line: 'Your back is a stack of small joints that each bend a little. We’ll look at how yours share the work.',
  },
  {
    id: 'sport',
    name: 'Sports injuries',
    joint: 'ankle',
    line: 'Tell us what you play and how it happened. We’ll look at the part that’s complaining, and at the parts either side of it.',
  },
  {
    id: 'operation',
    name: 'After an operation',
    joint: 'knee',
    line: 'Bring any notes your surgeon gave you. We’ll start from those, see how you’re moving now and talk through what comes next.',
  },
  {
    id: 'desk',
    name: 'Desk and work aches',
    joint: 'spine',
    line: 'Hours in one position can leave you stiff. Tell us about your day and we’ll look at how you sit, stand and reach.',
  },
];

// The knee, one layer at a time. Order matters: it is the order they light up.
export const layers = [
  ['bone', 'Bone', 'The frame. The thigh bone rolls on top of the shin bone.'],
  ['cartilage', 'Cartilage', 'A smooth layer over the ends of the bones, so they slide.'],
  ['meniscus', 'Meniscus', 'Two C-shaped cushions that share out the load.'],
  ['ligaments', 'Ligaments', 'Ligaments tie bone to bone and keep the knee steady.'],
  ['muscles', 'Muscles and tendons', 'Muscles do the pulling. Tendons tie muscle to bone.'],
] as const;

export const moments = [
  ['We talk', 'You tell us what’s going on, in your own words. We listen, then ask a few questions.'],
  ['We look at how you move', 'Sitting, standing, walking, reaching: whatever matters in your day. We’ll always ask before we touch.'],
  ['We explain what we find', 'In plain words, with a model like this one if it helps. Ask us anything. Ask us twice.'],
  ['We agree a plan together', 'What to do next, and why. It has to fit your week, so you get a say in it.'],
] as const;

// Booking.
export const visits: { id: VisitId; name: string; hint: string; next: string }[] = [
  { id: 'first', name: 'First appointment', hint: 'We haven’t met, or it’s something new', next: 'follow' },
  { id: 'follow', name: 'Follow-up', hint: 'Carrying on from last time', next: 'follow' },
  { id: 'massage', name: 'Sports massage', hint: 'For muscles that have worked hard', next: 'massage' },
  { id: 'call', name: 'A quick call first', hint: 'Not sure yet? Talk to us', next: 'follow' },
];
export const places: { id: PlaceId; name: string }[] = [
  { id: 'clinic', name: 'At the clinic' },
  { id: 'video', name: 'By video' },
];
export const URGENT =
  'Call 999 or go to A&E if you have back pain with new numbness around your bottom or genitals, trouble peeing or pooing, or weakness in both legs, or if you’ve had a serious accident. Not sure? Call NHS 111.';
// Demo slots only. Nothing is checked or held.
export const times: { id: TimeId; name: string; slots: string[]; saturday: string[] }[] = [
  { id: 'early', name: 'Early morning', slots: ['7:00', '7:20', '7:50', '8:15', '8:40'], saturday: [] },
  { id: 'day', name: 'Daytime', slots: ['10:10', '11:40', '13:20', '14:30', '15:45'], saturday: ['9:30', '10:20', '11:10', '12:00'] },
  { id: 'evening', name: 'Evening', slots: ['17:30', '18:00', '18:40', '19:10', '19:30'], saturday: [] },
];

export const physioDemo = {
  id: 'physio-28',
  route: '/templates/website/3d/physio-28/',
  name: 'Give & Take',
  monogram: 'GT',
  area: 'Harbourne',
  phone: { display: '07442 906018', tel: '07442906018', international: '447442906018' },
  email: 'ask@fintaxtech.co.uk',
  hero: {
    title: 'Clever things,',
    lead: 'We look at how you move, explain what we find in plain words, and agree what to do next together.',
  },
  about: [
    'We named ourselves after what muscles do. They work in pairs: when one pulls, the other lets go. Most things in a body are a bit of give and a bit of take, and so are most good conversations.',
    'We’re a small team in a bright room next door to a bakery, which is either a perk or a test of character. You’ll get time to talk, straight answers, and a chair that’s easy to get out of.',
  ],
  hours: [
    ['Monday to Friday', '7:00 to 20:00'],
    ['Saturday', '9:00 to 13:00'],
    ['Sunday', 'Closed'],
  ],
};
