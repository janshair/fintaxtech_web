// Page behaviour for Bramble & Edge. Everything here works without WebGL: the
// 3D plot (controller.ts) only mirrors what this file decides, and the flat
// plan (plan.ts) stands in for it when 3D is off.
import { gsap } from 'gsap';
import { stage, type FlowModel } from './controller';
import { planSVG } from './plan';
import type { FeatureId, PartId, Season } from './scene';
import {
  deckTones,
  features,
  fenceStyles,
  frequencies,
  gardenDemo as c,
  helpTypes,
  MAX_FEATURES,
  moods,
  newServices,
  patioTones,
  sizes,
  tasks,
  tidyServices,
  type DeckTone,
  type FenceStyle,
  type Mood,
  type PatioTone,
} from '../../../../../../content/garden-demo';
import {
  bindSceneLinks,
  reducedMotion,
  runLoader,
  toggleInView,
  watchNav,
} from '../../../../../../lib/three-template/runtime';

const $ = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) =>
  scope.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) => [
  ...scope.querySelectorAll<T>(selector),
];
const still = () => reducedMotion.matches;
const status = $('[data-flow-status]');
const say = (text: string, box = status) => {
  box.textContent = '';
  requestAnimationFrame(() => (box.textContent = text));
};

runLoader(1500);

// Scene changes: a mower stripe sweeps across, with a few leaves caught in it.
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['work', 'garden', 'visit'],
  focus: { work: '#hero-title', garden: '#garden-title', visit: '#visit-title' },
  cover: 420,
  leave: 540,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['work', 'garden', 'visit', 'find']);
toggleInView($('[data-footer]'));

// HERO: the before/after handle. Scrolling past the hero drags it along; the
// handle itself always wins until the next scroll.
const handle = $<HTMLInputElement>('[data-tidy]');
const heroSlot = $('[data-anchor="hero"]');
const heroStatus = $('[data-hero-status]');
let heroTidy = 0,
  lastScroll = -1,
  tidiedSaid = false;
function setHero(value: number, from: 'handle' | 'scroll') {
  heroTidy = Math.min(1, Math.max(0, value));
  if (from === 'scroll') handle.value = String(Math.round(heroTidy * 100));
  handle.setAttribute(
    'aria-valuetext',
    heroTidy < 0.05
      ? 'Before: overgrown'
      : heroTidy > 0.95
        ? 'After: tidy'
        : `${Math.round(heroTidy * 100)}% tidied`,
  );
  heroSlot.style.setProperty('--cut', `${(1 - heroTidy) * 100}%`);
  handle.parentElement!.style.setProperty('--p', `${heroTidy * 100}%`);
  stage.setHeroTidy(heroTidy);
  const tidied = heroTidy > 0.95;
  if (tidied !== tidiedSaid && (tidied || heroTidy < 0.05)) {
    tidiedSaid = tidied;
    say(
      tidied ? 'Tidied: lawn striped, hedge squared off, fence straight.' : 'Back to overgrown.',
      heroStatus,
    );
  }
}
handle.addEventListener('input', () => setHero(Number(handle.value) / 100, 'handle'));
addEventListener(
  'scroll',
  () => {
    const t = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.55)));
    if (Math.abs(t - lastScroll) < 0.005) return;
    lastScroll = t;
    if (scrollY < innerHeight * 1.4) setHero(t, 'scroll');
  },
  { passive: true },
);
setHero(0, 'scroll');

// Seasons: only while 3D is live (it's all light and leaf colour).
$$<HTMLInputElement>('input[name="season"]').forEach((input) =>
  input.addEventListener('change', () => stage.setSeason(input.value as Season)),
);

// WHAT WE DO: pointing at a service shows it on the plot; the "making it new"
// ones build themselves while pointed at.
const serviceButtons = $$<HTMLButtonElement>('[data-service]');
const serviceStatus = $('[data-service-status]');
const allServices = [...tidyServices, ...newServices];
function point(id: string) {
  const s = allServices.find((x) => x.id === id);
  serviceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.service === id)));
  stage.setSpot(id, (s?.feature ?? '') as FeatureId | '');
  serviceStatus.textContent = s
    ? s.feature
      ? `${s.label}: watch it go in on the garden.`
      : `${s.label}: ringed on the garden.`
    : 'Tap a job to see it on the garden.';
}
serviceButtons.forEach((button) => {
  const id = button.dataset.service!;
  button.addEventListener('click', () => point(id));
  button.addEventListener('focus', () => point(id));
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') point(id);
  });
});

// YOUR GARDEN: four steps. Every tap changes the plot straight away.
const form = $<HTMLFormElement>('[data-flow]');
const steps = $$<HTMLFieldSetElement>('[data-step]');
const bar = $$<HTMLButtonElement>('[data-goto]');
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const finish = $<HTMLButtonElement>('[data-finish]');
const flatPlans = $$<SVGSVGElement>('[data-flat-plan]');
const taskToPart: Record<string, PartId> = {
  mowing: 'lawn',
  hedges: 'hedge',
  weeding: 'weeds',
  borders: 'borders',
  leaves: 'leaves',
};
const flow = {
  step: 1,
  reached: 1,
  help: [] as ('tidy' | 'new')[],
  size: '' as string,
  tasks: [] as string[],
  touchedTasks: false,
  frequency: '' as string,
  features: [] as FeatureId[],
  patio: 'sandstone' as PatioTone,
  deck: 'natural' as DeckTone,
  fence: 'closeboard' as FenceStyle,
  mood: 'cottage' as Mood,
};
const value = (name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';
const SIZE: Record<string, number> = { small: 0.8, medium: 1, large: 1.16 };
const colourOf = {
  patio: () => patioTones.find((t) => t.id === flow.patio)!.colour,
  deck: () => deckTones.find((t) => t.id === flow.deck)!.colour,
};

function model(): FlowModel {
  const parts = Object.fromEntries(Object.values(taskToPart).map((p) => [p, 0])) as Record<
    PartId,
    number
  >;
  for (const t of flow.tasks) parts[taskToPart[t]] = 1;
  parts.fence = 1;
  return {
    help: flow.help,
    size: SIZE[flow.size] ?? 1,
    parts,
    features: flow.help.includes('new') ? flow.features : [],
    patio: flow.patio,
    deck: flow.deck,
    fence: flow.fence,
    mood: flow.mood,
  };
}
function plan(id: string) {
  const tidy = flow.help.length > 0;
  const tidyOnly = flow.help.includes('tidy');
  const has = (t: string) => !tidyOnly || flow.tasks.includes(t);
  return planSVG(
    {
      tidy,
      mown: has('mowing'),
      trimmed: has('hedges'),
      weeded: has('weeding'),
      features: flow.help.includes('new') ? flow.features : [],
      patio: colourOf.patio(),
      deck: colourOf.deck(),
      fence: flow.fence,
      flowers: [...moods.find((m) => m.id === flow.mood)!.colours],
    },
    id,
  );
}
function sync() {
  stage.setFlow(model());
  flatPlans.forEach((svg, i) => {
    svg.innerHTML = plan('plan' + i);
    svg.style.setProperty('--size', String(SIZE[flow.size] ?? 1));
  });
}

const errors: Record<number, string> = {
  1: 'Pick at least one: a tidy, something new, or both.',
  2: 'Roughly how big is it? A guess is fine.',
  3: 'Pick what you’d like done.',
  4: 'Pick a day and a time, and add your postcode so we know where to come.',
};
const postcode = $<HTMLInputElement>('#visit-postcode');
const tidyPostcode = (raw: string) => {
  const v = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(v) ? v.slice(0, -3) + ' ' + v.slice(-3) : '';
};
function problem(step: number) {
  if (step === 1) return flow.help.length ? '' : errors[1];
  if (step === 2) return flow.size ? '' : errors[2];
  if (step === 3) {
    if (flow.help.includes('tidy') && !flow.tasks.length)
      return 'Pick at least one job for the tidy.';
    if (flow.help.includes('tidy') && !flow.frequency) return 'How often would you like us round?';
    if (flow.help.includes('new') && !flow.features.length)
      return 'Pick at least one new thing for the garden.';
    return '';
  }
  if (!value('day') || !value('time')) return errors[4];
  if (!tidyPostcode(postcode.value))
    return 'That postcode doesn’t look right. Try something like HG1 2AB.';
  return '';
}
function showStep(n: number, focus = true) {
  const from = flow.step;
  flow.step = n;
  flow.reached = Math.max(flow.reached, n);
  steps.forEach((fs) => (fs.hidden = Number(fs.dataset.step) !== n));
  bar.forEach((b) => {
    const i = Number(b.dataset.goto);
    if (i === n) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
    b.disabled = i > flow.reached;
    b.closest('li')!.dataset.state = i < n ? 'done' : i === n ? 'now' : 'later';
  });
  back.hidden = n === 1;
  next.hidden = n === 4;
  finish.hidden = n !== 4;
  $$('.step-error').forEach((e) => (e.textContent = ''));
  const current = steps[n - 1];
  if (focus) current.querySelector<HTMLElement>('legend')?.focus({ preventScroll: true });
  if (!still() && from !== n)
    gsap.fromTo(
      current,
      { opacity: 0, x: n > from ? 28 : -28 },
      { opacity: 1, x: 0, duration: 0.42, ease: 'power3.out', clearProps: 'opacity,transform' },
    );
  if (focus && innerWidth <= 900)
    form.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
}
function advance() {
  const p = problem(flow.step);
  if (p) {
    $('.step-error', steps[flow.step - 1]).textContent = p;
    steps[flow.step - 1].querySelector<HTMLInputElement>('input:not([type="file"])')?.focus();
    return false;
  }
  if (flow.step < 4) showStep(flow.step + 1);
  return true;
}
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(Math.max(1, flow.step - 1)));
bar.forEach((b) => b.addEventListener('click', () => showStep(Number(b.dataset.goto))));

// 1. What help: tidy, new or both. Step 3 shows the matching choices.
const tidyGroup = $('[data-group="tidy"]');
const newGroup = $('[data-group="new"]');
$$<HTMLInputElement>('input[name="help"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.help = $$<HTMLInputElement>('input[name="help"]:checked').map(
      (i) => i.value as 'tidy' | 'new',
    );
    // Picking a tidy ticks every job to start with, so the garden sorts itself
    // out in one go; untick any in step 3.
    if (flow.help.includes('tidy') && !flow.touchedTasks) {
      flow.tasks = tasks.map((t) => t.id);
      $$<HTMLInputElement>('input[name="task"]').forEach((i) => (i.checked = true));
    }
    tidyGroup.hidden = !flow.help.includes('tidy');
    newGroup.hidden = !flow.help.includes('new');
    sync();
    const label = (id: string) => helpTypes.find((h) => h.id === id)!.label;
    say(
      flow.help.length
        ? `${flow.help.map(label).join(' and ')}. The mower’s been round: the garden is tidy.`
        : 'Nothing picked. The garden goes back to wild.',
    );
  }),
);

// 2. Size: the plot grows or shrinks.
$$<HTMLInputElement>('input[name="size"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.size = input.value;
    sync();
    say(
      `${sizes.find((s) => s.id === flow.size)!.label} garden. The plot ${flow.size === 'small' ? 'shrinks' : 'grows'} to match.`,
    );
  }),
);

// 3a. Keep it tidy: the jobs, and how often (with a year strip).
$$<HTMLInputElement>('input[name="task"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.touchedTasks = true;
    flow.tasks = $$<HTMLInputElement>('input[name="task"]:checked').map((i) => i.value);
    sync();
    const t = tasks.find((x) => x.id === input.value)!;
    say(input.checked ? `${t.label}: done on the garden.` : `${t.label}: left as it is.`);
  }),
);
const months = $$('[data-month]');
const yearText = $('[data-year-text]');
$$<HTMLInputElement>('input[name="frequency"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.frequency = input.value;
    const f = frequencies.find((x) => x.id === input.value)!;
    const marks: number[] = f.months.length ? [...f.months] : Array(12).fill(0);
    if (!f.months.length) marks[(new Date().getMonth() + 1) % 12] = 1;
    months.forEach((m, i) => (m.dataset.visits = String(marks[i])));
    yearText.textContent = f.line;
    if (!still())
      gsap.fromTo(
        months
          .filter((m) => m.dataset.visits !== '0')
          .map((m) => $$('i', m))
          .flat(),
        { scale: 0.3, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.34,
          ease: 'back.out(2.4)',
          stagger: 0.025,
          clearProps: 'all',
        },
      );
  }),
);

// 3b. Make it new: up to four features, each with its own choice.
const featureInputs = $$<HTMLInputElement>('input[name="feature"]');
const featureCount = $('[data-feature-count]');
featureInputs.forEach((input) =>
  input.addEventListener('change', () => {
    const id = input.value as FeatureId;
    const err = $('.step-error', steps[2]);
    if (input.checked && flow.features.length >= MAX_FEATURES) {
      input.checked = false;
      err.textContent = 'Four’s plenty for one visit. Untick one to swap.';
      return;
    }
    err.textContent = '';
    flow.features = input.checked ? [...flow.features, id] : flow.features.filter((f) => f !== id);
    $$(`[data-options-for="${id}"]`).forEach((o) => (o.hidden = !input.checked));
    featureCount.textContent = `${flow.features.length} of ${MAX_FEATURES}`;
    sync();
    const f = features.find((x) => x.id === id)!;
    say(input.checked ? `${f.label}: ${f.line.toLowerCase()}.` : `${f.label}: taken out again.`);
  }),
);
const choice = <K extends 'patio' | 'deck' | 'fence' | 'mood'>(
  key: K,
  list: readonly { id: string; label: string }[],
) =>
  $$<HTMLInputElement>(`input[name="${key}"]`).forEach((input) =>
    input.addEventListener('change', () => {
      (flow as Record<K, string>)[key] = input.value;
      sync();
      say(`${list.find((x) => x.id === input.value)!.label}. Watch it go in again.`);
    }),
  );
choice('patio', patioTones);
choice('deck', deckTones);
choice('fence', fenceStyles);
choice('mood', moods);

// 4. The visit. The photo stays on this device: only its name is shown.
const photo = $<HTMLInputElement>('#visit-photo');
const photoName = $('[data-photo-name]');
photo.addEventListener('change', () => {
  const file = photo.files?.[0];
  photoName.textContent = file ? `${file.name}: not uploaded, this is a demo.` : '';
});
postcode.addEventListener('blur', () => {
  const tidy = tidyPostcode(postcode.value);
  if (tidy) postcode.value = tidy;
});

// THE VISIT CARD
const card = $('[data-card]');
const cardEmpty = $('[data-card-empty]');
const flip = $<HTMLButtonElement>('[data-flip]');
const icon = (name: string) => `<svg aria-hidden="true"><use href="#i-${name}"></use></svg>`;
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (flow.step < 4) return void advance();
  if (problem(4)) return void advance();
  fillCard();
  say('Done. Your visit card is ready.');
  setTimeout(
    () => {
      go('visit');
      setTimeout(() => {
        card.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
        card.focus({ preventScroll: true });
        if (!still())
          gsap.fromTo(
            card,
            { opacity: 0, y: 30, rotate: -2 },
            {
              opacity: 1,
              y: 0,
              rotate: 0,
              duration: 0.6,
              ease: 'power3.out',
              clearProps: 'opacity,transform',
            },
          );
      }, 520);
    },
    still() ? 0 : 500,
  );
});

function fillCard() {
  const initials = $('[data-card] [data-monogram]').textContent || c.monogram;
  $('[data-card-ref]').textContent = `Ref ${initials}-${1000 + Math.floor(Math.random() * 9000)}`;
  $('[data-card-help]').textContent = flow.help
    .map((h) => helpTypes.find((x) => x.id === h)!.label)
    .join(' + ');
  $('[data-card-size]').textContent = sizes.find((s) => s.id === flow.size)!.label;
  const list = $('[data-card-list]');
  const items: string[] = [];
  if (flow.help.includes('tidy')) {
    for (const t of flow.tasks) {
      const s = tidyServices.find((x) => x.id === t);
      items.push(`<li>${icon(s?.icon ?? 'seedling')}${tasks.find((x) => x.id === t)!.label}</li>`);
    }
  }
  if (flow.help.includes('new'))
    for (const id of flow.features) {
      const f = features.find((x) => x.id === id)!;
      const extra =
        id === 'patio'
          ? `, ${patioTones.find((t) => t.id === flow.patio)!.label.toLowerCase()}`
          : id === 'decking'
            ? `, ${deckTones.find((t) => t.id === flow.deck)!.label.toLowerCase()}`
            : id === 'fencing'
              ? `, ${fenceStyles.find((t) => t.id === flow.fence)!.label.toLowerCase()}`
              : id === 'planting'
                ? `, ${moods.find((t) => t.id === flow.mood)!.label.toLowerCase()}`
                : '';
      items.push(`<li>${icon(f.icon)}${f.label}${extra}</li>`);
    }
  // Labels come from the content file, never from what the visitor typed.
  list.innerHTML = items.join('');
  const often = $('[data-card-often-row]');
  often.hidden = !flow.help.includes('tidy');
  $('[data-card-often]').textContent =
    frequencies.find((f) => f.id === flow.frequency)?.label ?? '';
  $('[data-card-when]').textContent = `${value('day')} ${value('time').toLowerCase()}`;
  $('[data-card-postcode]').textContent = tidyPostcode(postcode.value);
  const note = $<HTMLInputElement>('#visit-note').value.trim();
  $('[data-card-note-row]').hidden = !note;
  $('[data-card-note]').textContent = note ? `“${note}”` : '';
  const file = photo.files?.[0];
  $('[data-card-photo-row]').hidden = !file;
  $('[data-card-photo]').textContent = file ? file.name : '';
  $('[data-card-plan]').innerHTML = plan('card');
  setFlip(false);
  card.hidden = false;
  cardEmpty.hidden = true;
  $('[data-card-actions]').hidden = false;
}
function setFlip(back: boolean) {
  card.classList.toggle('is-flipped', back);
  flip.setAttribute('aria-pressed', String(back));
  $('span', flip).textContent = back ? 'Turn it back' : 'Turn it over';
  $('[data-card-front]').toggleAttribute('inert', back);
  $('[data-card-back]').toggleAttribute('inert', !back);
  say(
    back ? 'The back of the card: your garden from above.' : 'The front of the card.',
    $<HTMLElement>('[data-card-status]'),
  );
}
flip.addEventListener('click', () => setFlip(!card.classList.contains('is-flipped')));

// Start again: everything back to how it was.
function restart() {
  form.reset();
  Object.assign(flow, {
    step: 1,
    reached: 1,
    help: [],
    size: '',
    tasks: [],
    touchedTasks: false,
    frequency: '',
    features: [],
    patio: 'sandstone',
    deck: 'natural',
    fence: 'closeboard',
    mood: 'cottage',
  });
  tidyGroup.hidden = newGroup.hidden = true;
  $$('[data-options-for]').forEach((o) => (o.hidden = true));
  featureCount.textContent = `0 of ${MAX_FEATURES}`;
  months.forEach((m) => (m.dataset.visits = '0'));
  yearText.textContent = 'Pick how often to see the year.';
  photoName.textContent = '';
  card.hidden = true;
  cardEmpty.hidden = false;
  $('[data-card-actions]').hidden = true;
  sync();
  showStep(1, false);
  say('Started again. The garden’s gone wild.');
}
$$('[data-restart]').forEach((b) =>
  b.addEventListener('click', () => {
    restart();
    if (b.closest('#visit')) go('garden');
    else $<HTMLElement>('#garden-title').focus();
  }),
);

// Every booking button opens the planner.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest('[data-book]');
    if (link && flow.reached < 2) showStep(1, false);
  },
  true,
);

tidyGroup.hidden = newGroup.hidden = true;
showStep(1, false);
sync();
