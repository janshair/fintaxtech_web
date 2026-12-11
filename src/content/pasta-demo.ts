// Saucy Shapes (pasta-14): a fictional pasta takeaway where customers build
// their own bowl. Change these hex codes, save, and the whole template recolours.
export const THEME = {
  brand: '#2b1216', // main colour: text, outlines, demo strip, footer (Balsamic)
  accent: '#c8321f', // highlight colour: buttons, the headline, bowl names (Tomato)
};

// Builder options. Colours are the food itself, not the theme. `word` and
// `noun` feed the bowl's generated name, like “The Garlic Situation”.
export const sauces = [
  { id: 'garlic', label: 'Garlic cream', colour: '#f1dcae', word: 'Garlic', heat: false },
  { id: 'peri', label: 'Peri peri', colour: '#d9461f', word: 'Peri', heat: true },
  { id: 'tomato', label: 'Tomato & basil', colour: '#b8200f', word: 'Tomato', heat: false },
  { id: 'arrabbiata', label: 'Arrabbiata', colour: '#a51d12', word: 'Angry', heat: true },
  { id: 'pesto', label: 'Pesto', colour: '#5f8f2c', word: 'Pesto', heat: false },
  { id: 'cheese', label: 'Four-cheese', colour: '#f3c965', word: 'Cheesy', heat: false },
] as const;
export const heats = [
  { id: 'mild', label: 'Mild', chillies: 1 },
  { id: 'medium', label: 'Medium', chillies: 2 },
  { id: 'hot', label: 'Hot', chillies: 3 },
] as const;
export const proteins = [
  { id: 'chicken', label: 'Chicken' },
  { id: 'beef', label: 'Beef strips' },
  { id: 'lamb', label: 'Lamb' },
  { id: 'mince', label: 'Mince' },
  { id: 'none', label: 'No meat' },
] as const;
export const veggies = [
  { id: 'mushrooms', label: 'Mushrooms' },
  { id: 'peppers', label: 'Peppers' },
  { id: 'sweetcorn', label: 'Sweetcorn' },
  { id: 'spinach', label: 'Spinach' },
  { id: 'onion', label: 'Red onion' },
  { id: 'olives', label: 'Olives' },
  { id: 'tomatoes', label: 'Cherry tomatoes' },
  { id: 'jalapenos', label: 'Jalapeños' },
] as const;
export const pastas = [
  { id: 'penne', label: 'Penne', noun: 'Situation' },
  { id: 'macaroni', label: 'Macaroni', noun: 'Hug' },
  { id: 'fusilli', label: 'Fusilli', noun: 'Twist' },
  { id: 'farfalle', label: 'Farfalle', noun: 'Affair' },
  { id: 'rigatoni', label: 'Rigatoni', noun: 'Business' },
  { id: 'conchiglie', label: 'Conchiglie', noun: 'Incident' },
] as const;
export const finishes = [
  { id: 'cheese', label: 'Grated cheese' },
  { id: 'oregano', label: 'Oregano' },
  { id: 'chilli', label: 'Chilli flakes' },
  { id: 'basil', label: 'Fresh basil' },
] as const;

export type Recipe = {
  sauce: string;
  heat: string;
  protein: string;
  veg: string[];
  pasta: string;
  finish: string[];
};

export const pastaDemo = {
  id: 'pasta-14',
  route: '/templates/website/3d/pasta-14/',
  name: 'Saucy Shapes',
  area: 'Preston',
  phone: { display: '+44 7442 906018', tel: '+447442906018', international: '447442906018' },
  hero: {
    title: ['Sauce first.', 'Questions later.'],
    // The business name and area go between these parts.
    lead: ['does short pasta and big sauces, tossed to order in', 'Pick your bits. We’ll do the stirring.'],
  },
  // Six bowls with names you can shout across a counter.
  menu: [
    {
      name: 'The Big Peri',
      line: 'Peri peri chicken penne with peppers and red onion. Brings its own heat.',
      recipe: { sauce: 'peri', heat: 'medium', protein: 'chicken', veg: ['peppers', 'onion'], pasta: 'penne', finish: ['chilli'] },
    },
    {
      name: 'Mac & Mush',
      line: 'Garlic cream macaroni with mushrooms and spinach. A duvet you can eat.',
      recipe: { sauce: 'garlic', heat: '', protein: 'none', veg: ['mushrooms', 'spinach'], pasta: 'macaroni', finish: ['cheese'] },
    },
    {
      name: 'Lamb Slam',
      line: 'Slow-cooked lamb rigatoni in tomato and basil. Sunday dinner, but Tuesday.',
      recipe: { sauce: 'tomato', heat: '', protein: 'lamb', veg: ['onion', 'tomatoes'], pasta: 'rigatoni', finish: ['oregano', 'basil'] },
    },
    {
      name: 'Pesto Presto',
      line: 'Pesto chicken fusilli with cherry tomatoes. Green, quick and a bit smug.',
      recipe: { sauce: 'pesto', heat: '', protein: 'chicken', veg: ['tomatoes', 'spinach'], pasta: 'fusilli', finish: ['cheese', 'basil'] },
    },
    {
      name: 'Proper Angry',
      line: 'Arrabbiata mince in shells with jalapeños and olives. Hot, and it knows it.',
      recipe: { sauce: 'arrabbiata', heat: 'hot', protein: 'mince', veg: ['jalapenos', 'olives'], pasta: 'conchiglie', finish: ['chilli'] },
    },
    {
      name: 'Cheesy Does It',
      line: 'Four-cheese farfalle with sweetcorn and spinach. No meat, no regrets.',
      recipe: { sauce: 'cheese', heat: '', protein: 'none', veg: ['sweetcorn', 'spinach'], pasta: 'farfalle', finish: ['cheese', 'oregano'] },
    },
  ] as { name: string; line: string; recipe: Recipe }[],
  // The layers moment, top of the bowl first.
  layers: [
    ['Topping', 'Cheese, herbs or chilli, scattered at the pass.'],
    ['Veggies', 'Up to three, cooked in with the sauce.'],
    ['Protein', 'Chicken, beef, lamb, mince, or none at all.'],
    ['Pasta', 'Six short shapes, boiled in small batches.'],
    ['Sauce', 'Made in the morning. Six to pick from.'],
  ] as [string, string][],
  address: ['3 Corn Exchange Yard', 'Green door, next to the bike shop'],
  mapCaption: ['Corn Exchange Yard', 'Look for the green door.'],
  hours: [
    ['Monday', 'Closed'],
    ['Tuesday to Thursday', '12pm to 9pm'],
    ['Friday and Saturday', '12pm to 10pm'],
    ['Sunday', '1pm to 8pm'],
  ] as [string, string][],
  // Collection slots: [day index 0=Sun..6=Sat] → [open hour, close hour]. Monday is closed.
  openHours: { 0: [13, 20], 2: [12, 21], 3: [12, 21], 4: [12, 21], 5: [12, 22], 6: [12, 22] } as Record<
    number,
    [number, number]
  >,
};
