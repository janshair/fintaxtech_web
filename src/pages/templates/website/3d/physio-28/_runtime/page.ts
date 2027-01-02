// Page behaviour. Everything here works without WebGL: the 3D (controller.ts) only
// mirrors what this file decides.
import {
  help,
  joints,
  type HelpId,
  type JointId,
  type PlaceId,
  type TimeId,
  type VisitId,
} from '../../../../../../content/physio-demo';
import stills from '../_parts/stills.json';
import { listen, stage } from './controller';
import { JOINTS } from './joints';
import { recall, remember, type Visit } from './memory';
import {
  STEPS,
  dayParts,
  daysFor,
  empty,
  longDay,
  missing,
  nextType,
  placeName,
  placesFor,
  slotsFor,
  tidy,
  typeOf,
  whenLine,
  type Plan,
} from './plan';
import {
  bindSceneLinks,
  businessName,
  reducedMotion,
  runLoader,
  toggleInView,
  watchNav,
} from '../../../../../../lib/three-template/runtime';

const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) =>
  from.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) => [
  ...from.querySelectorAll<T>(s),
];
const say = (node: HTMLElement, text: string) => {
  node.textContent = '';
  requestAnimationFrame(() => (node.textContent = text));
};
const word = (tag: string, text: string) =>
  Object.assign(document.createElement(tag), { textContent: text });
runLoader(1150); // faded out by 1.5 seconds

// ---- Still pictures ----------------------------------------------------------------------------
type StillKey = keyof typeof stills;
const assets = new URL('.', $<HTMLImageElement>('.still img').src).pathname;
const ALT: Record<JointId, string> = {
  knee: 'a knee: thigh bone, kneecap and shin in pale wood, with coral and teal bands for the muscles',
  shoulder: 'a shoulder from behind: shoulder blade, collarbone and upper arm in pale wood, with coral and teal bands for the muscles',
  ankle: 'an ankle and foot in pale wood, with coral and teal bands for the muscles',
  spine: 'five bones of the lower back in pale wood, with lilac discs between them and coral bands for the muscles',
};
const WAY: Record<JointId, string> = {
  knee: 'bent',
  shoulder: 'with the arm lifted',
  ankle: 'leaning forward',
  spine: 'bending forward',
};
function still(slot: string, joint: JointId, as: 'rest' | 'bent' | 'apart') {
  const box = $(`[data-anchor="${slot}"] .still`);
  const key = `${joint}-${as}` as StillKey;
  const image = $<HTMLImageElement>('img', box);
  image.alt = `A model of ${ALT[joint]}${as === 'bent' ? ', ' + WAY[joint] : as === 'apart' ? ', with its layers pulled apart' : ''}.`;
  // While 3D is live the picture is only its description, so nothing is fetched.
  if (stage.live() || box.dataset.still === key) return;
  box.dataset.still = key;
  const next = new Image();
  next.src = `${assets}${key}.webp`;
  const ready = next.decode().catch(() => undefined);
  void ready.then(() => {
    if (box.dataset.still !== key) return;
    const { w, h, plate } = stills[key];
    image.width = w;
    image.height = h;
    image.src = next.src;
    $('svg', box).setAttribute('viewBox', `0 0 ${w} ${h}`);
    $('path', box).setAttribute('d', plate);
    fitPlates();
  });
}
// Long names are set smaller, so they always fit round the stand.
function fitPlates() {
  for (const box of $$('.still')) {
    const text = $<SVGTextElement>('text', box),
      path = $<SVGPathElement>('path', box);
    const { size } = stills[box.dataset.still as StillKey];
    text.setAttribute('font-size', String(size));
    const long = businessName().length * size * 0.52,
      room = path.getTotalLength() * 0.94;
    if (long > room) text.setAttribute('font-size', String((size * room) / long));
  }
}

// ---- Move: one joint, two scenes ------------------------------------------------------------
const moveSaid = $('[data-move-status]');
const sliders = $$<HTMLInputElement>('[data-bend]');
const underline = $<SVGPathElement>('[data-underline]');
let joint = joints[0],
  bend = 0,
  apart = false,
  part = '',
  topic: HelpId = 'knees';
// The line under the headline bends with the joint.
function drawLine() {
  const { rest } = JOINTS[joint.id];
  const k = Math.abs(bend - rest) / Math.max(rest, 1 - rest);
  const a = k * 0.3;
  const x = 300,
    y = 12 + 40 * k;
  const end = (side: number) =>
    `${(x + side * 290 * Math.cos(a)).toFixed(1)} ${(y - 180 * Math.sin(a)).toFixed(1)}`;
  underline.setAttribute('d', `M${end(-1)}Q${x} ${(y + 12 * k).toFixed(1)} ${end(1)}`);
}
function bendWords() {
  const v = Math.round(bend * 100);
  return v <= 3 ? joint.ends[0] : v >= 97 ? joint.ends[1] : `${v} percent of the way from ${joint.ends[0].toLowerCase()} to ${joint.ends[1].toLowerCase()}`;
}
function drawBend(from?: HTMLInputElement) {
  for (const s of sliders) {
    if (s !== from) s.value = String(Math.round(bend * 100));
    s.style.setProperty('--p', `${bend * 100}%`);
    s.setAttribute('aria-valuetext', bendWords());
  }
  drawLine();
}
function moveStills() {
  const { rest } = JOINTS[joint.id];
  const as = apart ? 'apart' : Math.abs(bend - rest) > 0.3 ? 'bent' : 'rest';
  still('hero', joint.id, as === 'apart' ? 'rest' : as);
  still('help', joint.id, as);
}
for (const s of sliders)
  s.addEventListener('input', () => {
    bend = Number(s.value) / 100;
    stage.bend(bend);
    drawBend(s);
    moveStills();
  });
const apartButton = $<HTMLButtonElement>('[data-apart]');
function setApart(on: boolean) {
  apart = on;
  apartButton.setAttribute('aria-pressed', String(on));
  $('span', apartButton).textContent = on ? 'Put it back together' : 'Take it apart';
  stage.apart(on);
  moveStills();
}
apartButton.addEventListener('click', () => {
  setApart(!apart);
  say(moveSaid, apart ? `The ${joint.name.toLowerCase()} is in layers.` : 'Back together.');
});
// Picks out one part: lights it, names it and says what it does.
function setPart(id: string, aloud = true) {
  const found = joint.parts.find((p) => p.id === id);
  part = found?.id ?? '';
  for (const b of $$('[data-part]'))
    b.setAttribute('aria-pressed', String(!!found && b.dataset.part === `${joint.id}-${part}`));
  stage.light(found?.keys ?? []);
  for (const box of $$('[data-part-words]')) {
    box.replaceChildren(
      ...(found ? [word('b', found.name + '.'), ' ' + found.line] : ['Tap a part to find out what it does.']),
    );
  }
  if (found && aloud) say(moveSaid, `${found.name}. ${found.line}`);
}
for (const b of $$('[data-part]'))
  b.addEventListener('click', () => {
    const id = b.dataset.part!.slice(joint.id.length + 1);
    setPart(id === part ? '' : id);
  });
function setJoint(id: JointId) {
  if (id === joint.id) return;
  joint = joints.find((j) => j.id === id)!;
  bend = JOINTS[id].rest;
  apart = false;
  apartButton.setAttribute('aria-pressed', 'false');
  $('span', apartButton).textContent = 'Take it apart';
  stage.joint(id);
  setPart('', false);
  const end = $('[data-plural]');
  end.textContent = joint.plural + '.';
  end.classList.remove('is-new');
  void end.offsetWidth;
  end.classList.add('is-new');
  for (const r of $$<HTMLInputElement>('input[name="joint"]')) r.checked = r.value === id;
  for (const g of $$('[data-parts]')) g.hidden = g.dataset.parts !== id;
  for (const box of $$('[data-bender]')) {
    $('[data-slider-name]', box).textContent = joint.slider;
    $('[data-from]', box).textContent = joint.ends[0];
    $('[data-to]', box).textContent = joint.ends[1];
  }
  drawBend();
  moveStills();
}
function setTopic(id: HelpId, aloud = true) {
  topic = id;
  const item = help.find((h) => h.id === id)!;
  for (const b of $$('[data-topic]')) {
    const on = b.dataset.topic === id;
    b.setAttribute('aria-expanded', String(on));
    $(`#help-${b.dataset.topic}`).hidden = !on;
  }
  const changed = item.joint !== joint.id;
  setJoint(item.joint);
  if (aloud) say(moveSaid, changed ? `${item.name}. ${joint.name} on the stand.` : item.name);
}
for (const b of $$('[data-topic]'))
  b.addEventListener('click', () => setTopic(b.dataset.topic as HelpId));
for (const r of $$<HTMLInputElement>('input[name="joint"]'))
  r.addEventListener('change', () => {
    const first = help.find((h) => h.joint === r.value)!;
    setTopic(first.id, false);
    say(moveSaid, `${joint.name} on the stand.`);
  });
// ---- Your first visit --------------------------------------------------------------------------
const MOMENT_STILLS = ['rest', 'bent', 'apart', 'rest'] as const;
let momentAt = 0;
const moments = $$('[data-moment]');
const watchMoments = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const i = moments.indexOf(entry.target as HTMLElement);
      moments.forEach((m, n) => m.toggleAttribute('data-on', n === i));
      $('[data-progress]').style.setProperty('--at', String((i + 1) / moments.length));
      if (i === momentAt) continue;
      momentAt = i;
      stage.moment(i);
      still('visit', 'knee', MOMENT_STILLS[i]);
    }
  },
  { rootMargin: '-58% 0px -36% 0px' },
);
for (const m of moments) watchMoments.observe(m);

// ---- Booking --------------------------------------------------------------------------------------
const form = $<HTMLFormElement>('[data-flow]');
const flowSaid = $('[data-flow-status]');
const steps = $$('[data-step]', form);
const back = $<HTMLButtonElement>('[data-back]'),
  next = $<HTMLButtonElement>('[data-next]'),
  finish = $<HTMLButtonElement>('[data-finish]');
const done = $('[data-done]');
const welcome = $('[data-welcome]');
let last: Visit | null = recall();
// The early script shows the card for anything that looks right. Check it properly.
if (!last) welcome.hidden = true;
let plan: Plan = empty();
let step = 1,
  reached = 1;
const input = (name: string) => $<HTMLInputElement>(`input[name="${name}"]`, form);

function choices(
  box: HTMLElement,
  name: 'day' | 'slot',
  list: { value: string; html: Node; label?: string }[],
) {
  box.replaceChildren(
    ...list.map(({ value, html, label }) => {
      const wrap = document.createElement('label');
      wrap.className = name === 'day' ? 'pick day' : 'pick';
      const radio = document.createElement('input');
      Object.assign(radio, { type: 'radio', name, value });
      if (label) radio.setAttribute('aria-label', label);
      wrap.append(radio, html);
      return wrap;
    }),
  );
}
let drawnDays = '',
  drawnSlots = '';
function drawTimes() {
  $('[data-days-row]').hidden = !plan.time;
  $('[data-slots-row]').hidden = !plan.day;
  const days = plan.time ? daysFor(plan.time) : [];
  if (days.join() !== drawnDays) {
    drawnDays = days.join();
    choices(
      $('[data-days]'),
      'day',
      days.map((day) => {
        const { weekday, date, month } = dayParts(day);
        const leaf = document.createElement('span');
        leaf.append(word('small', weekday), word('b', date), word('small', month));
        return { value: day, html: leaf, label: longDay(day) };
      }),
    );
  }
  const slots = plan.time && plan.day ? slotsFor(plan.time, plan.day) : [];
  const key = plan.day + slots.join();
  if (key !== drawnSlots) {
    drawnSlots = key;
    choices(
      $('[data-slots]'),
      'slot',
      slots.map((slot) => ({ value: slot, html: word('span', slot) })),
    );
  }
}
// Writes the whole plan into the form, so both always agree.
function paint() {
  const open = placesFor(plan.type);
  $('[data-place-row]').hidden = !open.length || !plan.type;
  for (const r of $$<HTMLInputElement>('input[name="place"]', form))
    r.disabled = !open.some((p) => p.id === r.value);
  $('[data-place-note]').hidden = plan.type !== 'massage';
  drawTimes();
  for (const name of ['type', 'place', 'been', 'whom', 'time', 'day', 'slot'] as const)
    for (const r of $$<HTMLInputElement>(`input[name="${name}"]`, form))
      r.checked = r.value === plan[name];
  if (tidy(input('name').value) !== plan.name) input('name').value = plan.name;
  input('stepfree').checked = plan.step;

  steps.forEach((el) => (el.hidden = Number(el.dataset.step) !== step));
  back.hidden = step === 1;
  next.hidden = step === STEPS.length;
  finish.hidden = step !== STEPS.length;
  $$<HTMLButtonElement>('[data-goto]', form).forEach((button) => {
    const n = Number(button.dataset.goto);
    if (n === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.toggleAttribute('data-done', n < reached && n !== step);
    button.disabled = n > reached;
  });
  $('[data-stepbar]').style.setProperty('--at', String((step - 1) / (STEPS.length - 1)));
  const what = [typeOf(plan)?.name, placeName(plan).toLowerCase()].filter(Boolean).join(', ');
  $('[data-what]').textContent = what ? what + '.' : '';
  $('[data-kept]').textContent = plan.slot ? `${what}. ${whenLine(plan)}.` : '';
  $('[data-hello]').hidden = !(plan.been === 'before' && plan.name);
  $('[data-hello-name]').textContent = plan.name;
}
function clearErrors() {
  for (const p of $$('.step-error', form)) p.textContent = '';
  for (const el of $$('[aria-invalid]', form)) el.removeAttribute('aria-invalid');
}
function complain(at: number, problem: { say: string; at: string }) {
  $('.step-error', steps[at - 1]).textContent = problem.say;
  const el = input(problem.at);
  if (el.type === 'text') el.setAttribute('aria-invalid', 'true');
  el.focus();
}
// Brings the top of the step into view, under the pinned knee on a phone.
function bring() {
  const room = innerWidth <= 900 ? $('.book-panel').getBoundingClientRect().height : 0;
  const bar = $('[data-stepbar]').getBoundingClientRect().top;
  if (bar >= room && bar < innerHeight * 0.6) return;
  scrollBy({ top: bar - room - 20, behavior: 'instant' });
}
function goTo(n: number, focus = true) {
  step = n;
  reached = Math.max(reached, n);
  clearErrors();
  paint();
  stage.book(n);
  still('book', 'knee', n > 2 ? 'bent' : 'rest');
  if (!focus) return;
  $('legend', steps[n - 1]).focus({ preventScroll: true });
  bring();
  say(flowSaid, `Step ${n} of ${STEPS.length}: ${STEPS[n - 1]}.`);
}
function setType(type: VisitId) {
  plan.type = type;
  const open = placesFor(type);
  if (open.length === 1) plan.place = open[0].id;
  else if (!open.length) plan.place = '';
}
form.addEventListener('change', (event) => {
  const el = event.target as HTMLInputElement;
  clearErrors();
  if (el.name === 'type') setType(el.value as VisitId);
  if (el.name === 'place') plan.place = el.value as PlaceId;
  if (el.name === 'been') plan.been = el.value as Plan['been'];
  if (el.name === 'whom') plan.whom = el.value as Plan['whom'];
  if (el.name === 'time') Object.assign(plan, { time: el.value, day: '', slot: '' });
  if (el.name === 'day') Object.assign(plan, { day: el.value, slot: '' });
  if (el.name === 'slot') plan.slot = el.value;
  if (el.name === 'stepfree') plan.step = el.checked;
  paint();
});
form.addEventListener('input', (event) => {
  const el = event.target as HTMLInputElement;
  if (el.name === 'name') plan.name = tidy(el.value);
});
next.addEventListener('click', () => {
  const problem = missing(plan, step);
  if (problem) return complain(step, problem);
  goTo(step + 1);
});
back.addEventListener('click', () => goTo(step - 1));
for (const button of $$('[data-goto]', form))
  button.addEventListener('click', () => {
    const n = Number(button.dataset.goto);
    for (let s = step; s < n; s++) {
      const problem = missing(plan, s);
      if (!problem) continue;
      if (s !== step) goTo(s);
      return complain(s, problem);
    }
    goTo(n);
  });
function restart(from: Partial<Plan> = {}) {
  form.reset();
  reached = 1;
  plan = { ...empty(), ...from };
}
$('[data-restart]').addEventListener('click', () => {
  restart();
  goTo(1);
  say(flowSaid, 'Cleared. Back to step 1.');
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  // Enter in a text box moves on, like Next.
  if (step < STEPS.length) return next.click();
  for (let s = 1; s <= STEPS.length; s++) {
    const problem = missing(plan, s);
    if (!problem) continue;
    if (s !== step) goTo(s);
    return complain(s, problem);
  }
  book();
});

// ---- The appointment card, and the next one ------------------------------------------------
let booked: Plan | null = null;
function book() {
  booked = { ...plan };
  const { initials } = window.templateIdentity as unknown as { initials: (name: string) => string };
  $('[data-c-name]').textContent = plan.name;
  $('[data-c-type]').textContent = typeOf(plan)!.name;
  $('[data-c-place]').textContent = placeName(plan);
  $('[data-c-when]').textContent = whenLine(plan);
  $('[data-c-ref]').textContent =
    `${initials(businessName())}-${1000 + Math.floor(Math.random() * 9000)}`;
  $('[data-c-whom]').hidden = plan.whom === 'me';
  $('[data-c-whom] dd').textContent = plan.whom === 'child' ? 'Your child' : 'Someone else';
  $('[data-c-step]').hidden = !plan.step;
  last = {
    name: plan.name,
    place: plan.place || last?.place || 'clinic',
    time: plan.time as TimeId,
  };
  remember(last);
  welcome.hidden = true;
  done.hidden = false;
  const card = $('[data-card]');
  const scene = $('[data-card-scene]');
  scene.classList.remove('is-new');
  void scene.offsetWidth;
  scene.classList.add('is-new');
  card.focus({ preventScroll: true });
  done.scrollIntoView({
    block: 'start',
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  });
  say($('[data-card-status]'), `Demo appointment card for ${plan.name}. ${typeOf(plan)!.name}, ${whenLine(plan)}. Nothing is booked.`);
}
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'help', 'visit', 'book'],
  focus: {
    top: '#hero-title',
    help: '#help-title',
    visit: '#visit-title',
    book: '[data-step]:not([hidden]) > legend',
  },
  cover: 420,
  leave: 760,
});
// One tap to picking a day: same person, same place, same time of day.
function again() {
  if (!last) return go('book');
  const before = booked;
  restart({ been: 'before', whom: before?.whom || 'me', name: last.name, time: last.time, step: before?.step ?? false });
  setType(nextType(before?.type ?? ''));
  if (plan.type !== 'massage') plan.place = last.place;
  done.hidden = true;
  welcome.hidden = true;
  reached = 3;
  step = 3;
  paint();
  stage.book(3);
  still('book', 'knee', 'bent');
  go('book');
  say(flowSaid, `${typeOf(plan)!.name} for ${plan.name}. Step 3 of 4: pick a day.`);
}
for (const b of $$('[data-again]')) b.addEventListener('click', again);
$('[data-else]').addEventListener('click', () => {
  restart({ name: last?.name ?? '', been: last ? 'before' : '' });
  welcome.hidden = true;
  goTo(1, false);
  go('book');
});
$('[data-forget]').addEventListener('click', () => {
  last = null;
  booked = null;
  remember(null);
  welcome.hidden = true;
  $('#hero-title').focus({ preventScroll: true });
});
// Every booking button opens the same flow. It never carries over the joint someone
// was looking at: that could say something about their health.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('[data-book]');
    if (!link || event.metaKey || event.ctrlKey) return;
    // After a finished booking, start a new one.
    if (done.hidden) return;
    restart();
    done.hidden = true;
    goTo(1, false);
  },
  true,
);
addEventListener('template-identity-change', () => {
  fitPlates();
  stage.renamed();
});
// The phone menu closes once it has been used.
const menu = $<HTMLDetailsElement>('[data-menu]');
document.addEventListener('click', (event) => {
  const at = event.target as Element;
  if (!menu.contains(at) || at.closest('a')) menu.open = false;
});
menu.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  menu.open = false;
  $('summary', menu).focus();
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['top', 'help', 'visit', 'book', 'find-us']);
toggleInView($('[data-footer]'), 0.25);
// What the 3D sends back: how far it has bent, what was tapped, and when it can't run.
listen({
  bend(v) {
    bend = v;
    drawBend();
  },
  tap(piece) {
    const found = joint.parts.find((p) => p.keys.includes(piece));
    setPart(found && found.id !== part ? found.id : '');
  },
  still() {
    moveStills();
    still('visit', 'knee', MOMENT_STILLS[momentAt]);
    still('book', 'knee', step > 2 ? 'bent' : 'rest');
  },
});
fitPlates();
drawBend();
paint();
// A link straight to a section: the pinned scene above it has just made room.
if (location.hash.length > 1) {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('section')) requestAnimationFrame(() => target.scrollIntoView());
}
