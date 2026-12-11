// Spudger & Co (repairs-15): a fictional independent gadget repair shop.
// Change these hex codes, save, and the whole template recolours. The
// tangerine (faults) and repair-mat green are fixed, like the device finishes.
export const THEME = {
  brand: '#14181b', // main colour: text, outlines, demo strip, footer (Ink)
  accent: '#2b4dff', // highlight colour: buttons, the headline, the fixed tick (Cobalt)
};

export type DeviceId = 'phone' | 'tablet' | 'laptop' | 'watch' | 'controller';
// What the 3D model shows for a fault. The scene draws each one in code.
export type FaultKind =
  | 'crack'
  | 'battery'
  | 'port'
  | 'camera'
  | 'backglass'
  | 'water'
  | 'keyboard'
  | 'fan'
  | 'spill'
  | 'slow'
  | 'strap'
  | 'drift'
  | 'buttons'
  | 'charge'
  | 'other';
export type Layer = { id: string; label: string; text: string };
export type Problem = {
  id: string;
  label: string;
  // Layer id that lifts out and glows; '' means no single part (we have a look).
  part: string;
  fault: FaultKind;
  // What you see on the model, said out loud for screen readers too.
  shows: string;
  // The plan on the Fix step, in the owner's words.
  plan: string;
};
export type Device = {
  id: DeviceId;
  label: string;
  noun: string;
  layers: Layer[];
  problems: Problem[];
};

const other = (noun: string): Problem => ({
  id: 'other',
  label: 'Something else',
  part: '',
  fault: 'other',
  shows: `Not sure what’s up with your ${noun}? That’s fine. Neither is it.`,
  plan: 'We open it up, have a proper look and tell you what we find before we do anything.',
});
const screenLayers = (kind: 'phone' | 'tablet'): Layer[] => [
  { id: 'screen', label: 'Screen', text: 'Glass and display, fitted as one part.' },
  {
    id: 'frame',
    label: 'Frame',
    text: 'The metal band. Buttons and the charging port live here.',
  },
  { id: 'battery', label: 'Battery', text: 'Wears out, like every battery does.' },
  { id: 'board', label: 'Main board', text: 'The brains. Handled with clean hands.' },
  {
    id: 'camera',
    label: 'Camera',
    text: kind === 'phone' ? 'Tiny and fiddly. Our favourite kind of job.' : 'Small, and it does more than you think.',
  },
  { id: 'back', label: 'Back glass', text: 'Glued on, and first to go on a hard floor.' },
];
const screenProblems = (noun: string): Problem[] => [
  {
    id: 'screen',
    label: 'Cracked screen',
    part: 'screen',
    fault: 'crack',
    shows: 'Cracks right across the glass.',
    plan: 'Old screen out, new screen in. We’ll show you the new one before it goes in.',
  },
  {
    id: 'battery',
    label: 'Battery',
    part: 'battery',
    fault: 'battery',
    shows: 'One per cent, and it’s barely lunchtime.',
    plan: 'Tired battery out, fresh one in. You can keep the old one if you want proof.',
  },
  {
    id: 'port',
    label: 'Charging port',
    part: 'frame',
    fault: 'port',
    shows: 'Plugged in. Not charging.',
    plan: 'We clean the port first. Often it’s pocket fluff. New port only if it needs one.',
  },
  {
    id: 'camera',
    label: 'Camera',
    part: 'camera',
    fault: 'camera',
    shows: 'Blurry, black or rattling.',
    plan: 'Out comes the old camera module, in goes a new one.',
  },
  {
    id: 'back',
    label: 'Back glass',
    part: 'back',
    fault: 'backglass',
    shows: 'Shattered on the back.',
    plan: 'We take the broken back glass off and fit new glass.',
  },
  {
    id: 'water',
    label: 'Water damage',
    part: 'board',
    fault: 'water',
    shows: `Your ${noun} went for a swim.`,
    plan: 'We open it, dry it and clean the board, then tell you honestly what’s worth fixing.',
  },
  other(noun),
];

export const devices: Device[] = [
  {
    id: 'phone',
    label: 'Phone',
    noun: 'phone',
    layers: screenLayers('phone'),
    problems: screenProblems('phone'),
  },
  {
    id: 'tablet',
    label: 'Tablet',
    noun: 'tablet',
    layers: screenLayers('tablet'),
    problems: screenProblems('tablet'),
  },
  {
    id: 'laptop',
    label: 'Laptop',
    noun: 'laptop',
    layers: [
      { id: 'screen', label: 'Screen', text: 'Panel, glass and hinges, all in the lid.' },
      { id: 'keyboard', label: 'Keyboard deck', text: 'Keys, trackpad and whatever you spilled.' },
      { id: 'battery', label: 'Battery', text: 'Flat cells under the keyboard.' },
      { id: 'board', label: 'Main board', text: 'Where spills end up, eventually.' },
      { id: 'fan', label: 'Fan', text: 'Collects dust like it’s paid to.' },
      { id: 'base', label: 'Base', text: 'The bottom case, and its very small screws.' },
    ],
    problems: [
      {
        id: 'screen',
        label: 'Cracked screen',
        part: 'screen',
        fault: 'crack',
        shows: 'Cracks across the display.',
        plan: 'We lift out the broken panel and fit a new one. You see it before it goes in.',
      },
      {
        id: 'keyboard',
        label: 'Keyboard',
        part: 'keyboard',
        fault: 'keyboard',
        shows: 'One key won’t come back up.',
        plan: 'We free the sticky key, or fit a new keyboard if the spill got further.',
      },
      {
        id: 'battery',
        label: 'Battery',
        part: 'battery',
        fault: 'battery',
        shows: 'Flat the moment you unplug it.',
        plan: 'Worn battery out, fresh one in.',
      },
      {
        id: 'port',
        label: 'Charging port',
        part: 'base',
        fault: 'port',
        shows: 'The charger’s in. Nothing’s happening.',
        plan: 'We check the cable and port, then swap the port if it’s worn.',
      },
      {
        id: 'fan',
        label: 'Overheating or noisy fan',
        part: 'fan',
        fault: 'fan',
        shows: 'Hot, loud and sounding like a hairdryer.',
        plan: 'We clean out the dust and fit a new fan if the old one’s worn.',
      },
      {
        id: 'spill',
        label: 'Liquid spill',
        part: 'keyboard',
        fault: 'spill',
        shows: 'Tea on the keys. It happens.',
        plan: 'Tell us what you spilled. Honestly, it helps. We open it up and clean it out.',
      },
      {
        id: 'slow',
        label: 'Running slowly',
        part: 'board',
        fault: 'slow',
        shows: 'The spinning wheel, every single time.',
        plan: 'We check the storage, the heat and the battery, then tell you what will help.',
      },
      other('laptop'),
    ],
  },
  {
    id: 'watch',
    label: 'Watch',
    noun: 'watch',
    layers: [
      { id: 'glass', label: 'Glass', text: 'The bit that meets the door frame.' },
      { id: 'display', label: 'Display', text: 'Thinner than a bank card.' },
      { id: 'case', label: 'Case', text: 'Sensors, crown and a lot of glue.' },
      { id: 'battery', label: 'Battery', text: 'Small, so it works hard.' },
      { id: 'strap', label: 'Strap', text: 'Two pins and a buckle. Easy to swap, easy to snap.' },
    ],
    problems: [
      {
        id: 'glass',
        label: 'Cracked glass',
        part: 'glass',
        fault: 'crack',
        shows: 'A crack across the face.',
        plan: 'Small screen, fiddly job. We lift the old glass and fit new.',
      },
      {
        id: 'battery',
        label: 'Battery',
        part: 'battery',
        fault: 'battery',
        shows: 'Dead before tea time.',
        plan: 'We open the case and fit a fresh battery.',
      },
      {
        id: 'strap',
        label: 'Strap',
        part: 'strap',
        fault: 'strap',
        shows: 'Snapped at the pin.',
        plan: 'New strap on. Same pins, if they’re still good.',
      },
      other('watch'),
    ],
  },
  {
    id: 'controller',
    label: 'Controller',
    noun: 'controller',
    layers: [
      { id: 'sticks', label: 'Sticks', text: 'They wear with every match.' },
      { id: 'buttons', label: 'Buttons', text: 'Pressed a few million times.' },
      { id: 'shell', label: 'Shell', text: 'Clips together. Gently does it.' },
      { id: 'board', label: 'Board', text: 'Where the sticks plug in.' },
      { id: 'battery', label: 'Battery', text: 'Keeps you going between charges.' },
      { id: 'back', label: 'Back shell', text: 'Grips, triggers and a lot of crumbs.' },
    ],
    problems: [
      {
        id: 'drift',
        label: 'Stick drift',
        part: 'sticks',
        fault: 'drift',
        shows: 'The stick wanders off by itself. Not haunted. Just worn.',
        plan: 'We fit a fresh stick module and check it reads dead centre.',
      },
      {
        id: 'buttons',
        label: 'Buttons',
        part: 'buttons',
        fault: 'buttons',
        shows: 'One button stuck down.',
        plan: 'We clean the contacts or fit new buttons.',
      },
      {
        id: 'charge',
        label: 'Charging',
        part: 'battery',
        fault: 'charge',
        shows: 'The light blinks. It never fills.',
        plan: 'We test the port and battery, then replace whichever has given up.',
      },
      other('controller'),
    ],
  },
];

export const repairsDemo = {
  id: 'repairs-15',
  route: '/templates/website/3d/repairs-15/',
  briefRoute: '/client/website-brief/templates/?template=repairs-15',
  name: 'Spudger & Co',
  area: 'Leeds',
  // FinTaxTech's number, so calls and WhatsApp messages from the demo reach us.
  phone: { display: '+44 7442 906018', tel: '+447442906018', international: '447442906018' },
  hero: {
    title: ['Dropped it.', 'Sat on it.', 'Bring it in.'],
    lead: [
      'fixes phones, tablets, laptops, watches and controllers on a proper bench in',
      'We show you what’s wrong before we touch a thing.',
    ],
  },
  // What we fix: the device and part each line points at on the model.
  fixes: [
    {
      device: 'phone',
      part: 'screen',
      problem: 'screen',
      q: 'Cracked screen?',
      a: 'Bring it in. We’ll show you the new part before it goes in.',
    },
    {
      device: 'phone',
      part: 'battery',
      problem: 'battery',
      q: 'Dead by lunchtime?',
      a: 'Batteries wear out. We fit a new one and hand you the tired one, if you want proof.',
    },
    {
      device: 'phone',
      part: 'frame',
      problem: 'port',
      q: 'Only charges at a funny angle?',
      a: 'Often it’s pocket fluff. We check that before we sell you anything.',
    },
    {
      device: 'tablet',
      part: 'screen',
      problem: 'screen',
      q: 'Tablet took a dive off the sofa?',
      a: 'Happens all the time round here. New glass, same tablet.',
    },
    {
      device: 'laptop',
      part: 'fan',
      problem: 'fan',
      q: 'Laptop sounds like a hairdryer?',
      a: 'Usually a fan full of dust. We clean it out, or fit a new one if it’s worn.',
    },
    {
      device: 'laptop',
      part: 'keyboard',
      problem: 'spill',
      q: 'Sticky keys after a cup of tea?',
      a: 'Tell us what you spilled. Honestly. It helps.',
    },
    {
      device: 'watch',
      part: 'glass',
      problem: 'glass',
      q: 'Cracked the watch on a door frame?',
      a: 'Small screen, fiddly job. Our favourite kind.',
    },
    {
      device: 'controller',
      part: 'sticks',
      problem: 'drift',
      q: 'Stick drifting on its own?',
      a: 'Not haunted. Just worn. We fit a fresh stick.',
    },
  ] as { device: DeviceId; part: string; problem: string; q: string; a: string }[],
  // Opening hours as [day, hours]. `open` drives the drop-off days and times.
  hours: [
    ['Monday to Friday', '9:30am – 5:30pm'],
    ['Saturday', '10am – 4pm'],
    ['Sunday', 'Closed'],
  ] as [string, string][],
  // Index by Date.getDay(): [opens, closes] in hours, or null when closed.
  open: [null, [9.5, 17.5], [9.5, 17.5], [9.5, 17.5], [9.5, 17.5], [9.5, 17.5], [10, 16]] as (
    | [number, number]
    | null
  )[],
  address: ['Unit 4, Spindle Yard', 'Round the back of the market, next to the key cutter'],
  mapCaption: ['Spindle Yard', 'Blue shutter, bench in the window.'],
};
