// Steady On (driving-16): a fictional independent driving school.
// Change these hex codes, save, and the whole template recolours. The L-plate
// red on the car, the verge green and the indicator amber are fixed, like the
// road markings.
export const THEME = {
  brand: '#24282c', // main colour: text, outlines, demo strip, footer (Tarmac)
  accent: '#cf2e24', // highlight colour: buttons, the headline, the roof sign (L-plate red)
};

// What the little car can show. Every demo is drawn on the road island in code.
export type DemoId =
  | 'moveoff'
  | 'roundabout'
  | 'speed'
  | 'mix'
  | 'pullover'
  | 'parallel'
  | 'bay'
  | 'hill'
  | 'stop'
  | 'junction';
export type Lesson = { id: string; name: string; line: string; demo: DemoId };
export type Manoeuvre = { id: DemoId; label: string; line: string };
export type Part = { id: string; label: string; text: string };

export const lessons: Lesson[] = [
  {
    id: 'first',
    name: 'First lessons',
    line: 'We start somewhere quiet. You’ll find the bite point before you find the main road.',
    demo: 'moveoff',
  },
  {
    id: 'refresher',
    name: 'Refresher lessons',
    line: 'Not driven in a while? We’ll shake off the rust on roads you choose, at your pace.',
    demo: 'roundabout',
  },
  {
    id: 'motorway',
    name: 'Motorway lessons',
    line: 'Slip roads, lane discipline and a sensible gap. Calmer than it looks from the passenger seat.',
    demo: 'speed',
  },
  {
    id: 'test',
    name: 'Test preparation',
    line: 'Mock routes, show me tell me questions, and extra time on whatever still wobbles.',
    demo: 'mix',
  },
  {
    id: 'nervous',
    name: 'Nervous drivers welcome',
    line: 'Sweaty palms are normal. We go as slowly as you need, and you can ask to pull over any time.',
    demo: 'pullover',
  },
];

// PRACTISE: pick one to three. Each plays once on the island, then the car idles.
export const manoeuvres: Manoeuvre[] = [
  {
    id: 'roundabout',
    label: 'Roundabouts',
    line: 'Signal right, give way to the right, round we go clockwise.',
  },
  {
    id: 'parallel',
    label: 'Parallel parking',
    line: 'Slow hands, small turns, and the kerb stays a friend.',
  },
  {
    id: 'bay',
    label: 'Bay parking',
    line: 'Reverse in, nice and slow. The lines aren’t going anywhere.',
  },
  {
    id: 'hill',
    label: 'Hill starts',
    line: 'Handbrake, bite point, gently does it. No rolling back.',
  },
  {
    id: 'stop',
    label: 'Emergency stop',
    line: 'When I raise my hand, you stop. Quickly, and in a straight line.',
  },
  {
    id: 'junction',
    label: 'Junctions',
    line: 'Creep and peep. Give way, look both ways, then off we go.',
  },
  {
    id: 'mix',
    label: 'A bit of everything',
    line: 'A full lap: bends, a roundabout and all the signals.',
  },
];

// What the car does at each moment of a demo, said out loud for screen readers too.
export const demoCaptions: Record<DemoId, string[]> = {
  moveoff: [
    'Parked in the layby. Mirrors first.',
    'Signal right, a look over the right shoulder.',
    'All clear. Gently away from the kerb.',
    'Stop at the give-way lines. Nicely done.',
  ],
  roundabout: [
    'Heading north, turning right: signal right.',
    'Give way to traffic from the right.',
    'Round we go, clockwise.',
    'Past the exit before ours: signal left.',
    'Off the roundabout. Signal off.',
  ],
  speed: [
    'Building speed smoothly. Mirrors, always.',
    'Signal right for the roundabout.',
    'Signal left for our exit.',
    'Plenty of space in front. Lovely.',
  ],
  mix: [
    'A full lap, all the signals.',
    'Signal right for the roundabout.',
    'Signal left for our exit.',
    'Pulling up on the left. That’s the lot.',
  ],
  pullover: [
    'Taking it slowly. No rush at all.',
    'Signal left, check the left mirror.',
    'Into the layby and stop.',
    'Handbrake on. Deep breath. We go again when you’re ready.',
  ],
  parallel: [
    'Signal left. Stop alongside the front cone.',
    'Reverse gear. Mirrors and a good look all round.',
    'Slowly back, a little left lock.',
    'Straighten up. Parked, between the cones.',
  ],
  bay: [
    'Signal left into the car park.',
    'Past the bay, then stop.',
    'Reverse gear. Both mirrors, over the shoulder.',
    'Back in, slow and straight. Parked.',
  ],
  hill: [
    'Stopped on the hill. Handbrake on.',
    'Find the bite point. Mirrors, signal.',
    'Handbrake off, gently up the hill.',
    'Over the top, no rolling back.',
  ],
  stop: [
    'A normal drive at a steady speed.',
    'Stop! Firm on the brake, both hands on the wheel.',
    'Stopped in a straight line. Mirrors before moving off.',
  ],
  junction: [
    'Signal left. Slowing for the junction.',
    'Give way. Creep and peep: right, left, right.',
    'Clear. Turn left into the left lane.',
    'Signal off. Steady down the road.',
  ],
};

// INSIDE THE CAR: each part lifts out as you scroll.
export const parts: Part[] = [
  {
    id: 'mirrors',
    label: 'Mirrors',
    text: 'Interior first, then the door mirrors. You’ll check them more than you think.',
  },
  {
    id: 'wheel',
    label: 'Steering wheel',
    text: 'Push and pull, feed it through. No crossing your arms like a rally driver.',
  },
  { id: 'pedals', label: 'Pedals', text: 'Clutch control without the kangaroo hops.' },
  {
    id: 'gear',
    label: 'Gear stick',
    text: 'Manual or automatic. We teach in whichever one you want to drive.',
  },
  {
    id: 'stalks',
    label: 'Indicators',
    text: 'Signal in good time, then check it has cancelled. The tick-tock is your friend.',
  },
  { id: 'seat', label: 'Seat', text: 'Seat, mirrors, belt. Get comfy before we go anywhere.' },
];

export const gearboxes = [
  {
    id: 'manual',
    label: 'Manual',
    line: 'Three pedals and a gear stick. Learn on a manual and you can drive either.',
  },
  {
    id: 'auto',
    label: 'Automatic',
    line: 'Two pedals, no clutch. One less thing to think about while you learn.',
  },
] as const;
export type Gearbox = (typeof gearboxes)[number]['id'];

export const lengths = [
  { hours: 1, label: '1 hour', line: 'A good first go.' },
  { hours: 1.5, label: '1½ hours', line: 'Time to settle in.' },
  { hours: 2, label: '2 hours', line: 'Room for a proper drive.' },
];

export const pickups = [
  { id: 'home', label: 'Home' },
  { id: 'work', label: 'Work' },
  { id: 'college', label: 'College' },
] as const;

export const drivingDemo = {
  id: 'driving-16',
  route: '/templates/website/3d/driving-16/',
  briefRoute: '/client/website-brief/templates/?template=driving-16',
  name: 'Steady On',
  area: 'Leeds',
  // FinTaxTech's number, so calls and WhatsApp messages from the demo reach us.
  phone: { display: '+44 7442 906018', tel: '+447442906018', international: '447442906018' },
  hero: {
    title: ['Mirror.', 'Signal.', 'Breathe.'],
    lead: [
      'Calm, patient driving lessons in manual or automatic around',
      'We’ll take it one junction at a time.',
    ],
  },
  lessons,
  hours: [
    ['Monday to Friday', '7am to 8pm'],
    ['Saturday', '8am to 5pm'],
    ['Sunday', 'Resting the clutch'],
  ] as [string, string][],
  // Lesson hours by weekday (0 = Sunday), as [first start, last finish] in hours.
  open: [null, [7, 20], [7, 20], [7, 20], [7, 20], [7, 20], [8, 17]] as ([number, number] | null)[],
  areaNote: 'Pick-ups from home, work or college across the area, and nearby.',
};
