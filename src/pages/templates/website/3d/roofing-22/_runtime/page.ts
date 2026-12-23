// Page behaviour for the roofer demo. Everything here works without WebGL: the
// 3D roof (controller.ts) only mirrors what this file decides, and stills stand
// in for it when 3D is off.
import { gsap } from 'gsap';
import { stage, type Show } from './controller';
import { sketch } from './sketch';
import type { Area, Fault, Hit, RoofKind, Weather } from './scene';
import type { ViewName } from './views';
import {
  areas,
  faults,
  noticed,
  properties,
  roofs,
  services,
  type FaultId,
  type RoofId,
  type ServiceId,
} from '../../../../../../content/roofing-demo';
import {
  bindSceneLinks,
  reducedMotion,
  root,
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
  if (box.textContent === text) box.textContent = '';
  requestAnimationFrame(() => (box.textContent = text));
};

runLoader(1500);

// Scene changes: courses of slates are laid across the screen and lifted off.
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'book', 'card'],
  focus: { top: '#hero-title', book: '#book-title', card: '#card-title' },
  cover: 430,
  leave: 520,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['roof', 'under', 'contact']);
toggleInView($('[data-footer]'), 0.2);

// ---- Weather and faults ----------------------------------------------------
let weather: Weather = 'rain';
// Whatever gets mended stays mended until somebody starts again.
const mended = new Set<Fault>();
const faultOf = (id: FaultId) => faults.find((f) => f.id === id)!;
let trouble = 0; // which of the four the hero is on

const weatherButtons = $$<HTMLButtonElement>('[data-weather]');
function setWeather(next: Weather) {
  weather = next;
  weatherButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.weather === next)));
  document.body.dataset.sky = next;
  showHero();
  showService();
}
weatherButtons.forEach((b) =>
  b.addEventListener('click', () => setWeather(b.dataset.weather as Weather)),
);

function labelMarker(slot: HTMLElement, id?: FaultId) {
  if (id) $('[data-marker-label]', slot).textContent = `Mend it: ${faultOf(id).spot}`;
}

// ---- The roof --------------------------------------------------------------
const heroSay = $('[data-hero-say]');
const another = $<HTMLButtonElement>('[data-another]');
const heroSlot = $('[data-anchor="hero"]');
const viewOf: Record<FaultId, ViewName> = {
  slip: 'whole',
  gutter: 'gutter',
  flashing: 'flashing',
  moss: 'moss',
};
function showHero(fixed?: Fault) {
  const id = faults[trouble].id;
  const open = !mended.has(id);
  labelMarker(heroSlot, id);
  stage.show(
    'hero',
    {
      kind: 'slate',
      view: viewOf[id],
      weather,
      faults: open ? [id] : [],
      marker: open ? id : undefined,
    },
    fixed,
  );
}
function mend(id: FaultId, box: HTMLElement) {
  mended.add(id);
  say(faultOf(id).done, box);
  if (box !== serviceSay) prompt();
  showHero(id);
  showService(id);
}
$('[data-marker]', heroSlot).addEventListener('click', () => {
  const id = faults[trouble].id;
  mend(id, heroSay);
  offerNext();
  if (!another.hidden) another.focus({ preventScroll: true });
  else heroSlot.focus({ preventScroll: true });
});
const nextTrouble = () => faults.findIndex((f) => !mended.has(f.id));
function offerNext() {
  another.hidden = nextTrouble() < 0;
}
another.addEventListener('click', () => {
  trouble = Math.max(0, nextTrouble());
  another.hidden = true;
  // A blocked gutter and split lead only show themselves in the rain.
  if (faults[trouble].id !== 'moss' && weather !== 'rain') setWeather('rain');
  showHero();
  say(faults[trouble].look, heroSay);
  stage.focusMarker(heroSlot);
});

// ---- What we do ------------------------------------------------------------
type Setup = { kind: RoofKind; view: ViewName; fault?: FaultId; window?: boolean };
const setups: Record<ServiceId, Setup> = {
  repairs: { kind: 'slate', view: 'slip', fault: 'slip' },
  new: { kind: 'tile', view: 'whole' },
  flat: { kind: 'flat', view: 'flat' },
  gutters: { kind: 'slate', view: 'gutter', fault: 'gutter' },
  chimneys: { kind: 'slate', view: 'flashing', fault: 'flashing' },
  windows: { kind: 'slate', view: 'window', window: true },
  moss: { kind: 'slate', view: 'moss', fault: 'moss' },
};
let service: ServiceId = 'repairs';
const serviceButtons = $$<HTMLButtonElement>('[data-service]');
const serviceSlot = $('[data-anchor="services"]');
const serviceSay = $('[data-services-say]');
function showService(fixed?: Fault) {
  const s = setups[service];
  const open = !!s.fault && !mended.has(s.fault);
  labelMarker(serviceSlot, s.fault);
  stage.show(
    'services',
    {
      kind: s.kind,
      view: s.view,
      weather,
      window: s.window,
      faults: open ? [s.fault!] : [],
      marker: open ? s.fault : undefined,
    },
    fixed,
  );
}
const prompt = () => {
  const f = setups[service].fault;
  serviceSay.textContent = !f
    ? ''
    : mended.has(f)
      ? faultOf(f).done
      : `There’s ${faultOf(f).spot}. Tap it.`;
};
function pickService(id: ServiceId) {
  service = id;
  serviceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.service === id)));
  $('[data-service-line]').textContent = services.find((s) => s.id === id)!.line;
  prompt();
  showService();
}
// On a phone the slates run below the roof: bring it back to see the change.
function showRoof() {
  const box = serviceSlot.getBoundingClientRect();
  if (innerWidth <= 900 && box.top < -40)
    $('#services-title').scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
}
serviceButtons.forEach((b) =>
  b.addEventListener('click', () => {
    pickService(b.dataset.service as ServiceId);
    showRoof();
  }),
);
$('[data-marker]', serviceSlot).addEventListener('click', () => {
  const f = setups[service].fault;
  if (!f) return;
  mend(f, serviceSay);
  if (faults[trouble].id === f) {
    heroSay.textContent = faultOf(f).done;
    offerNext();
  }
  serviceSlot.focus({ preventScroll: true });
});

// ---- What's under it -------------------------------------------------------
const kindButtons = $$<HTMLButtonElement>('[data-layers-kind]');
kindButtons.forEach((b) =>
  b.addEventListener('click', () => {
    const flat = b.dataset.layersKind === 'flat';
    kindButtons.forEach((k) => k.setAttribute('aria-pressed', String(k === b)));
    $$('[data-layer-list]').forEach((l) => (l.hidden = (l.dataset.layerList === 'flat') !== flat));
    stage.show('layers', {
      kind: flat ? 'flat' : 'slate',
      view: flat ? 'layersFlat' : 'layers',
      weather: 'sun',
      faults: [],
    });
  }),
);

// ---- Book a look -----------------------------------------------------------
const form = $<HTMLFormElement>('[data-flow]');
const steps = $$<HTMLFieldSetElement>('[data-step]');
const bar = $$<HTMLButtonElement>('[data-goto]');
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const finish = $<HTMLButtonElement>('[data-finish]');
const tapHint = $('[data-tap-hint]');
const spotNote = $('[data-spot-note]');
const bucket = $('[data-bucket]');
const postcode = $<HTMLInputElement>('#postcode');
const photo = $<HTMLInputElement>('#visit-photo');
const LAST = steps.length;
const flow = { step: 1, reached: 1, cross: null as Hit | null };
const value = (name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';
const check = (name: string, v: string) => {
  const input = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${v}"]`);
  if (input) input.checked = true;
};
const chosenRoof = (): RoofKind => {
  const r = value('roof') as RoofId | '';
  if (r === 'unsure') return 'slate';
  if (r) return r;
  return value('job') === 'flat' ? 'flat' : value('job') === 'new' ? 'tile' : 'slate';
};
// A flat section and a ridge can't be on the same bit of roof, so pointing at
// one from the list brings up the roof that has it.
const PITCHED: Area[] = ['ridge', 'slope', 'valley', 'chimney'];
function shownRoof(): RoofKind {
  const roof = chosenRoof(),
    area = flow.step >= 3 ? (value('area') as Area | '') : '';
  if (area === 'flat') return 'flat';
  if (area && PITCHED.includes(area) && roof === 'flat') return 'slate';
  return roof;
}
function bookingShow(): Show {
  const step = flow.step,
    job = value('job') as ServiceId | '',
    seen = step >= 3 ? value('noticed') : '',
    kind = shownRoof();
  const line = [
    properties.find((p) => p.id === value('property'))?.label,
    value('roof') && value('roof') !== 'unsure'
      ? roofs.find((r) => r.id === value('roof'))!.label.toLowerCase()
      : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const show: Show = {
    kind,
    view: kind === 'flat' ? 'flat' : 'whole',
    weather,
    faults: [],
    line,
    cross: null,
  };
  if (step === 1 && job) {
    const s = setups[job];
    return {
      ...show,
      kind: s.kind,
      view: s.view,
      window: s.window,
      faults: s.fault && !mended.has(s.fault) ? [s.fault] : [],
    };
  }
  if (step >= 3) {
    if (kind !== 'flat')
      show.view = step === 3 ? (value('area') === 'ceiling' ? 'ceiling' : 'tap') : 'whole';
    show.cross = flow.cross;
    show.tappable = step === 3;
    // What they've noticed turns up on the roof.
    if (seen === 'missing' || seen === 'storm') show.faults = kind === 'flat' ? [] : ['slip'];
    if (seen === 'drip')
      show.faults = kind === 'flat' ? [] : value('area') === 'chimney' ? ['flashing'] : ['slip'];
    if (seen === 'overflow') show.faults = ['gutter'];
    if (seen === 'moss') show.faults = ['moss'];
    if (seen === 'drip' || seen === 'overflow') show.weather = 'rain';
    if (seen === 'draughts' || seen === 'storm') show.weather = 'wind';
    if (seen === 'check' || seen === 'moss') show.weather = 'sun';
    if (value('urgency') === 'now') show.weather = 'rain';
  }
  if (step >= 2 && value('job') === 'windows' && kind !== 'flat') show.window = true;
  return show;
}
function sync() {
  const show = bookingShow();
  stage.show('book', show);
  tapHint.hidden = !(flow.step === 3 && !flow.cross);
}
const sentence = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// The cross: from a tap on the roof, or from the list.
function mark(hit: Hit) {
  flow.cross = hit;
  check('area', hit.area);
  const a = areas.find((x) => x.id === hit.area)!;
  spotNote.textContent =
    hit.area === 'valley'
      ? 'Marked: a valley. There isn’t one on this bit of roof, so the cross is on the edge. We’ll know what you mean.'
      : `Marked: ${a.where}.`;
  $('.step-error', steps[2]).textContent = '';
  sync();
}
stage.onTap(mark);

form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.name === 'area') {
    const area = input.value as Area;
    flow.cross = null;
    const kind = shownRoof();
    return mark(stage.areaHit(area, kind));
  }
  if (input.name === 'roof') {
    // A cross on a roof that has gone would float, so it goes too.
    if (flow.cross) clearCross();
    const r = roofs.find((x) => x.id === input.value)!;
    say(
      r.id === 'unsure'
        ? 'Showing slate for now. No problem, we’ll tell you when we see it.'
        : `The roof is now ${sentence(r.label)}.`,
    );
  }
  if (input.name === 'job') say(services.find((s) => s.id === input.value)!.line);
  if (input.name === 'noticed') say(`${noticed.find((n) => n.id === input.value)!.label}.`);
  if (input.name === 'urgency') bucket.hidden = input.value !== 'now';
  if (input.type === 'radio') $('.step-error', steps[flow.step - 1]).textContent = '';
  sync();
});
function clearCross() {
  flow.cross = null;
  spotNote.textContent = '';
  $$<HTMLInputElement>('input[name="area"]').forEach((i) => (i.checked = false));
}
photo.addEventListener('change', () => {
  const file = photo.files?.[0];
  $('[data-photo-name]').textContent = file ? file.name : 'Add a photo';
});
const tidyPostcode = (raw: string) => {
  const v = raw.toUpperCase().replace(/\s+/g, '');
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(v) ? v.slice(0, -3) + ' ' + v.slice(-3) : '';
};

// What's missing from a step, and the control that would put it right.
function problem(step: number): [string, string] | null {
  const need: [string, string][][] = [
    [['job', 'Pick a job first. “Repairs and leaks” covers most of it.']],
    [
      ['roof', 'Pick a roof. “Not sure” is a fine answer.'],
      ['property', 'And what’s it on?'],
    ],
    [
      ['area', 'Tap the roof where the trouble is, or pick the nearest spot.'],
      ['noticed', 'What have you noticed?'],
      ['urgency', 'How soon do you want us to look?'],
    ],
    [
      ['day', 'Pick a day.'],
      ['time', 'Morning or afternoon?'],
    ],
  ];
  const gap = need[step - 1].find(([name]) => !value(name));
  if (gap) return gap;
  if (step === LAST && !tidyPostcode(postcode.value))
    return ['postcode', 'Add your postcode, like HX1 1AA, so we find the right roof.'];
  return null;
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
  next.hidden = n === LAST;
  finish.hidden = n !== LAST;
  $$('.step-error').forEach((e) => (e.textContent = ''));
  const current = steps[n - 1];
  if (focus) $('legend', current).focus({ preventScroll: true });
  if (!still() && from !== n)
    gsap.fromTo(
      current,
      { opacity: 0, y: n > from ? 22 : -22 },
      { opacity: 1, y: 0, duration: 0.38, ease: 'power3.out', clearProps: 'opacity,transform' },
    );
  if (focus && innerWidth <= 900) {
    const top = form.getBoundingClientRect().top + scrollY - $('.book-model').offsetHeight - 14;
    scrollTo({ top, behavior: still() ? 'auto' : 'smooth' });
  }
  sync();
}
function advance() {
  const gap = problem(flow.step);
  if (gap) {
    $('.step-error', steps[flow.step - 1]).textContent = gap[1];
    form.querySelector<HTMLInputElement>(`input[name="${gap[0]}"]`)?.focus();
    return;
  }
  if (flow.step < LAST) showStep(flow.step + 1);
}
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(Math.max(1, flow.step - 1)));
bar.forEach((b) => b.addEventListener('click', () => showStep(Number(b.dataset.goto))));

// ---- The slate -------------------------------------------------------------
const card = $('[data-card]');
const cardScene = $('[data-card-scene]');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (flow.step < LAST || problem(LAST)) return advance();
  fillCard();
  go('card');
  setTimeout(
    () => {
      card.scrollIntoView({
        block: innerWidth <= 900 ? 'start' : 'center',
        behavior: still() ? 'auto' : 'smooth',
      });
      card.focus({ preventScroll: true });
      if (still()) return;
      gsap.fromTo(
        card,
        { y: -46, rotate: 5 },
        { y: 0, rotate: -1.4, duration: 0.75, ease: 'bounce.out' },
      );
      // Written on, line by line.
      gsap.fromTo(
        $$('.chalk > div, h3, .card-ref, .card-sketch', card),
        { clipPath: 'inset(-10% 100% -10% 0)' },
        {
          clipPath: 'inset(-10% -4% -10% 0)',
          duration: 0.42,
          ease: 'none',
          stagger: 0.12,
          delay: 0.35,
          clearProps: 'clipPath',
        },
      );
    },
    still() ? 0 : 520,
  );
});
function fillCard() {
  const put = (key: string, text: string) => ($(`[data-k-${key}]`).textContent = text);
  const letters = initials();
  put('ref', `${letters}-${1000 + Math.floor(Math.random() * 9000)}`);
  put('job', services.find((s) => s.id === value('job'))!.label);
  const roof = roofs.find((r) => r.id === value('roof'))!;
  const home = properties.find((p) => p.id === value('property'))!.label;
  put('roof', `${roof.id === 'unsure' ? 'Not sure yet' : roof.label}, ${sentence(home)}`);
  const seen = noticed.find((n) => n.id === value('noticed'))!;
  const spot = areas.find((a) => a.id === value('area'))!.where;
  const soon = { now: 'Leaking now.', soon: 'Soon.', planning: 'Planning ahead.' }[
    value('urgency')
  ];
  put('problem', `${seen.label}, ${spot}. ${soon}`);
  put('visit', `${value('day')}, ${sentence(value('time'))}`);
  put('postcode', tidyPostcode(postcode.value));
  const note = $<HTMLInputElement>('#visit-note').value.trim();
  $('[data-k-note-row]').hidden = !note;
  put('note', note);
  const file = photo.files?.[0]?.name ?? '';
  $('[data-k-photo-row]').hidden = !file;
  put('photo', file);
  $('[data-k-sketch]').innerHTML = sketch(shownRoof(), flow.cross);
  card.hidden = false;
  cardScene.hidden = false;
}
const initials = () => {
  const words = ($('.brand [data-business]').textContent ?? '').match(/[\p{L}\p{N}]+/gu) ?? [];
  return (
    words
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || 'RF'
  );
};

// Start again puts everything back, broken slate included.
function restart() {
  form.reset();
  mended.clear();
  trouble = 0;
  another.hidden = true;
  heroSay.textContent = faults[0].look;
  $('[data-photo-name]').textContent = 'Add a photo';
  bucket.hidden = true;
  clearCross();
  card.hidden = true;
  cardScene.hidden = true;
  Object.assign(flow, { step: 1, reached: 1 });
  setWeather('rain');
  pickService('repairs');
  showStep(1, false);
  say('Started again. Back to step 1.');
}
$$('[data-restart]').forEach((b) =>
  b.addEventListener('click', () => {
    const fromCard = !!b.closest('#card');
    restart();
    if (fromCard) go('book');
    else $<HTMLElement>('#book-title').focus();
  }),
);

// Every booking button opens this flow. From a service, its job is ticked.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-book]');
    if (!link) return;
    if (link.hasAttribute('data-book-service')) check('job', service);
    if (flow.reached < 2 || link.hasAttribute('data-book-service')) showStep(1, false);
  },
  true,
);

pickService('repairs');
showHero();
showStep(1, false);
root.dataset.flow = 'ready';
