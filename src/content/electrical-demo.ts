import { company } from './site';

// Change these hex codes and the whole template recolours.
export const THEME = {
  brand: '#1d2529', // main colour: text, top bar, footer (Graphite)
  accent: '#0f5a43', // highlight colour: the painted wall, buttons, the active step (Earth green)
};

// What they do. `line` is the one thing an electrician would tell you about it.
export const services = [
  {
    id: 'fault',
    label: 'Fault finding',
    line: 'Most tripping isn’t the board’s fault. Something on the circuit is upsetting it, and we track it down.',
  },
  {
    id: 'upgrade',
    label: 'Consumer unit upgrades',
    line: 'Out with the fuse wire, in with switches. And labels you can actually read.',
  },
  {
    id: 'rewire',
    label: 'Full and partial rewires',
    line: 'Floorboards up, cables in, floorboards down. Room by room if you’re living there.',
  },
  {
    id: 'sockets',
    label: 'Extra sockets and lighting',
    line: 'If there’s an extension lead plugged into an extension lead, it’s time.',
  },
  {
    id: 'ev',
    label: 'EV charger installation',
    line: 'The charger is the easy bit. We check the board can feed it first.',
  },
  {
    id: 'eicr',
    label: 'Electrical safety reports (EICR)',
    line: 'We test each circuit in turn and write down what we find. We’ll tell you what your property needs.',
  },
  {
    id: 'outdoor',
    label: 'Outdoor power and lighting',
    line: 'Garden lights, a socket by the shed, a path you can see. Not an orange lead through the window.',
  },
] as const;
export type ServiceId = (typeof services)[number]['id'];

// What’s inside, in the order the scroll visits it. `side` is where the label sits.
export const parts = [
  {
    id: 'chart',
    side: 'left',
    label: 'Circuit chart',
    line: 'Which switch does what, in handwriting you can read. We fill it in before we leave.',
  },
  {
    id: 'main',
    side: 'left',
    label: 'Main switch',
    line: 'One switch for the lot. The red one, so nobody has to ask.',
  },
  {
    id: 'surge',
    side: 'left',
    label: 'Surge protection',
    line: 'Takes the hit when a spike comes down the line, so your telly doesn’t.',
  },
  {
    id: 'rcd',
    side: 'left',
    label: 'RCD and RCBOs',
    line: 'The RCD watches for electricity leaking where it shouldn’t and switches off in a blink. An RCBO does the same for one circuit, and works as its breaker too.',
  },
  {
    id: 'breakers',
    side: 'right',
    label: 'Circuit breakers',
    line: 'One for each circuit. Too much current and it lets go before the cable overheats.',
  },
  {
    id: 'busbar',
    side: 'right',
    label: 'Busbar',
    line: 'A solid copper comb that feeds the whole row of breakers.',
  },
  {
    id: 'bars',
    side: 'right',
    label: 'Neutral and earth bars',
    line: 'Blue wires go home to one. Green-and-yellow wires sit on the other, waiting in case something goes wrong.',
  },
  {
    id: 'tails',
    side: 'right',
    label: 'Meter tails',
    line: 'The two thick cables that bring it all in from the meter.',
  },
] as const;

// Booking a visit.
export const properties = [
  { id: 'house', label: 'House' },
  { id: 'flat', label: 'Flat' },
  { id: 'business', label: 'Business premises' },
] as const;
export const ages = [
  { id: 'old', label: 'Before 1970' },
  { id: 'mid', label: '1970–2000' },
  { id: 'new', label: 'Newer' },
  { id: 'unsure', label: 'Not sure' },
] as const;
export const yesNo = [
  { id: 'yes', label: 'Yes' },
  { id: 'no', label: 'No' },
] as const;
export const symptoms = [
  { id: 'straight', label: 'Trips straight away', chart: 'trips straight away' },
  { id: 'sometimes', label: 'Trips now and then', chart: 'trips now and then' },
  { id: 'dead', label: 'No power in part of the home', chart: 'has no power' },
  { id: 'flicker', label: 'Lights flicker', chart: 'has flickering lights' },
  { id: 'sockets', label: 'Sockets not working', chart: 'has sockets not working' },
  { id: 'hot', label: 'Something smells hot', chart: 'smells hot' },
] as const;
export const rooms = [
  { id: 'living', label: 'Living room' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'hall', label: 'Hall and landing' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'bathroom', label: 'Bathroom' },
  { id: 'loft', label: 'Loft' },
] as const;
export const amounts = [
  { id: 'few', label: 'One or two' },
  { id: 'some', label: 'Three to five' },
  { id: 'lots', label: 'Six or more' },
  { id: 'unsure', label: 'Not sure yet' },
] as const;
export const parkings = [
  { id: 'driveway', label: 'Driveway' },
  { id: 'garage', label: 'Garage' },
  { id: 'street', label: 'On the street' },
] as const;
export const bedrooms = [
  { id: '1', label: '1' },
  { id: '2', label: '2' },
  { id: '3', label: '3' },
  { id: '4', label: '4' },
  { id: '5', label: '5 or more' },
] as const;
export const outdoors = [
  { id: 'lights', label: 'Garden lights' },
  { id: 'socket', label: 'An outdoor socket' },
  { id: 'shed', label: 'Power to a shed or office' },
] as const;

export const electricalDemo = {
  id: 'electrical-24',
  route: '/templates/website/3d/electrical-24/',
  name: 'Upstairs Lights',
  monogram: 'UL',
  area: 'Harrogate',
  // FinTaxTech's own number and email, so anyone trying the demo reaches us.
  // The call link keeps the national number, exactly as it is shown.
  phone: {
    display: '0' + company.whatsapp.slice(2, 6) + ' ' + company.whatsapp.slice(6),
    tel: '0' + company.whatsapp.slice(2),
    international: company.whatsapp,
  },
  email: company.email,
  hero: {
    title: ['Blame the kettle.', 'Then book us.'],
    // The business name goes before the first part, the area after the second.
    lead: [
      'finds the fault, fixes it and labels the board so the next person can read it.',
      'Homes and small businesses in',
    ],
    note: 'Give it a spin. The switches work.',
    hint: ['Something’s tripped.', 'Tap it.'],
    tripped: 'Breakers trip for a reason. We find out why.',
  },
  // Safety wording. Please keep it calm and keep the 999 line.
  hot: 'If anything is sparking, smoking or smells of burning, keep clear and call us now. If there’s a fire, call 999.',
  street: 'We’ll talk you through the options.',
  hands: 'Look, don’t touch: the inside of a consumer unit is a job for an electrician.',
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  times: ['Morning', 'Afternoon'],
  coverage: 'and nearby',
  about: [
    'If you’ve ever stood under the stairs with a phone torch, flicking switches and shouting “is it that one?”, you’ll know why.',
    'We turn up, we listen, we test. Then we tell you what’s wrong in words you’d use yourself, and what we’d do about it if it were our house.',
    'We take our boots off, we sweep up, and we leave the board tidier than we found it.',
  ],
};
