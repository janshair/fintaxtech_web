// Page behaviour. Everything here works without WebGL: the 3D glasses
// (controller.ts) only mirror what this file decides.
import { onFallback, retie, stage } from './controller';
import {
  finishes,
  lensChoices,
  services,
  shapes,
  type AppointmentId,
  type FinishId,
  type LensId,
  type MaterialId,
  type ServiceId,
  type ShapeId,
} from '../../../../../../content/optical-demo';
import { layWords } from './lines.js';
import { HOUSE, type Look } from './looks';
import { MOST, recall, remember, sameLook, type Memory } from './memory';
import {
  STEPS,
  dayParts,
  daysFor,
  empty,
  longDay,
  missing,
  slotsFor,
  tidy,
  typeOf,
  visitor,
  whenLine,
  type Plan,
} from './plan';
import { TINTS } from './tints';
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
const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
runLoader(1150); // faded out by 1.5 seconds

const memory: Memory = recall();
const welcome = $('[data-welcome]');
// The early script shows the card for anything that looks right. Check it properly.
if (!memory.visit && !memory.picks.length) welcome.hidden = true;
$('[data-again]', welcome).hidden = !memory.visit;
$('[data-see-picks]', welcome).hidden = !memory.picks.length;

// ---- Eye care -------------------------------------------------------------------------
const tabs = $$<HTMLButtonElement>('[data-service]');
let service = 0;
function showService(index: number, play = true) {
  service = index;
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    $(`#care-${tab.dataset.service}`).toggleAttribute('data-open', i === index);
  });
  const s = services[index];
  if (play) stage.service(s.id, s.picture);
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => showService(i));
  tab.addEventListener('keydown', (event) => {
    const to = {
      ArrowRight: i + 1,
      ArrowDown: i + 1,
      ArrowLeft: i - 1,
      ArrowUp: i - 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const n = (to + tabs.length) % tabs.length;
    showService(n);
    tabs[n].focus();
  });
});
// The first one plays as the section arrives, not before.
new IntersectionObserver(
  ([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    if (!service) stage.service(services[0].id, services[0].picture);
  },
  { threshold: 0.45 },
).observe($('.care .slot'));

// ---- Find your frames --------------------------------------------------------------------
const builder = $<HTMLFormElement>('[data-builder]');
const framesSaid = $('[data-frames-status]');
const allFinishes = [...finishes.acetate, ...finishes.metal];
const finishOf = (id: FinishId) => allFinishes.find((f) => f.id === id)!;
const isMetal = (id: FinishId) => finishes.metal.some((f) => f.id === id);
let look: Look = { ...HOUSE };
let sunOut = false,
  folded = false;
const lensWords: Record<LensId, string> = {
  clear: 'clear lenses',
  grey: 'a grey sun tint',
  brown: 'a brown sun tint',
  green: 'a green sun tint',
  reactive: 'light-reactive lenses',
};
const describe = (l: Look) =>
  `${shapes.find((s) => s.id === l.shape)!.name}, ${lower(finishOf(l.finish).name)}, ${lensWords[l.lens]}`;
const picture = (l: Look) =>
  `${shapes.find((s) => s.id === l.shape)!.name} glasses in ${lower(finishOf(l.finish).name)}, with ${lensWords[l.lens]}${l.lens === 'reactive' && sunOut ? ', gone dark in the sun' : ''}.`;
// Colours one of the small drawings to match.
function dress(svg: SVGElement, l: Look) {
  const { swatch } = finishOf(l.finish);
  svg.toggleAttribute('data-metal', isMetal(l.finish));
  svg.style.setProperty('--frame', swatch[0]);
  svg.style.setProperty('--patch', swatch[1]);
  svg.style.setProperty('--tint', TINTS[l.lens][0]);
  for (const [part, name] of [
    ['.g-lens', 'lens'],
    ['.g-rim', 'lens'],
    ['.g-front', 'front'],
    ['.g-patch', 'front'],
    ['.g-wire', 'wire'],
  ])
    $(part, svg).setAttribute('href', `#${name}-${l.shape}`);
}
const field = (form: HTMLFormElement, name: string) =>
  $$<HTMLInputElement>(`input[name="${name}"]`, form);
const chosen = (name: string) => field(builder, name).find((i) => i.checked)!.value;
const check = (form: HTMLFormElement, name: string, value: string) => {
  for (const i of field(form, name)) i.checked = i.value === value;
};
const sun = $<HTMLButtonElement>('[data-sun]'),
  foldButton = $<HTMLButtonElement>('[data-fold]'),
  sound = $<HTMLButtonElement>('[data-sound]');
function setSun(out: boolean) {
  sunOut = out;
  sun.setAttribute('aria-pressed', String(out));
  stage.sun(out, look, picture(look));
}
function showLook(next: Look, speak = true) {
  look = next;
  const metal = isMetal(look.finish);
  check(builder, 'shape', look.shape);
  check(builder, 'material', metal ? 'metal' : 'acetate');
  check(builder, metal ? 'finish-metal' : 'finish-acetate', look.finish);
  check(builder, 'lens', look.lens);
  for (const row of $$('[data-colours]')) row.hidden = (row.dataset.colours === 'metal') !== metal;
  sun.hidden = look.lens !== 'reactive';
  if (look.lens !== 'reactive' && sunOut) setSun(false);
  stage.wear(look, picture(look));
  dress($<SVGElement>('[data-tag-drawing] svg'), look);
  drawPicks();
  if (speak) say(framesSaid, describe(look) + '.');
}
builder.addEventListener('change', (event) => {
  const el = event.target as HTMLInputElement;
  const material = chosen('material') as MaterialId;
  let finish = chosen(`finish-${material}`) as FinishId;
  if (el.name.startsWith('finish-')) finish = el.value as FinishId;
  showLook({ shape: chosen('shape') as ShapeId, finish, lens: chosen('lens') as LensId });
});
builder.addEventListener('submit', (event) => event.preventDefault());
sun.addEventListener('click', () => {
  setSun(!sunOut);
  say(
    framesSaid,
    sunOut ? 'Out in the sun: the lenses go dark.' : 'Back indoors: the lenses clear.',
  );
});

// Folding, with a soft click if it has been switched on. It is never on by itself.
let audio: AudioContext | undefined;
function click() {
  if (!audio) return;
  const at = audio.currentTime;
  const gain = audio.createGain();
  gain.connect(audio.destination);
  for (const [pitch, loud, long] of [
    [2100, 0.09, 0.018],
    [780, 0.13, 0.05],
  ]) {
    const tone = audio.createOscillator(),
      level = audio.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(pitch, at);
    tone.frequency.exponentialRampToValueAtTime(pitch * 0.6, at + long);
    level.gain.setValueAtTime(loud, at);
    level.gain.exponentialRampToValueAtTime(0.0001, at + long);
    tone.connect(level).connect(gain);
    tone.start(at);
    tone.stop(at + long);
  }
}
sound.addEventListener('click', () => {
  const on = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', String(on));
  $('[data-sound-word]', sound).textContent = on ? 'on' : 'off';
  if (on) {
    audio = new AudioContext();
    click();
  } else {
    void audio?.close();
    audio = undefined;
  }
});
foldButton.addEventListener('click', () => {
  folded = !folded;
  foldButton.setAttribute('aria-pressed', String(folded));
  stage.fold(folded, click);
  say(framesSaid, folded ? 'Folded.' : 'Open again.');
});

// ---- Picks ---------------------------------------------------------------------------------
const shelf = $$('[data-picks] li');
const blanks = shelf.map((li) => li.firstElementChild!);
const save = $<HTMLButtonElement>('[data-save]');
const pickTemplate = $<HTMLTemplateElement>('[data-pick-template]');
function drawPicks() {
  shelf.forEach((li, i) => {
    const pick = memory.picks[i];
    if (!pick) return void (li.firstElementChild !== blanks[i] && li.replaceChildren(blanks[i]));
    const key = describe(pick);
    const old = $<HTMLButtonElement>('[data-wear]', li);
    if (old?.dataset.key !== key) {
      const made = pickTemplate.content.cloneNode(true) as DocumentFragment;
      const wear = $<HTMLButtonElement>('[data-wear]', made);
      wear.dataset.key = key;
      dress($<SVGElement>('svg', made), pick);
      $('span', wear).textContent = key;
      $('[data-remove]', made).setAttribute('aria-label', `Remove ${lower(key)}`);
      li.replaceChildren(made);
    }
    $('[data-wear]', li).setAttribute('aria-pressed', String(sameLook(pick, look)));
  });
  const saved = memory.picks.some((p) => sameLook(p, look));
  const full = memory.picks.length >= MOST;
  save.textContent = saved ? 'Saved' : full ? 'Three saved. Remove one first' : 'Save to my picks';
  save.setAttribute('aria-disabled', String(saved || full));
}
save.addEventListener('click', () => {
  if (save.getAttribute('aria-disabled') === 'true')
    return say(
      framesSaid,
      memory.picks.some((p) => sameLook(p, look))
        ? 'That pair is already saved.'
        : 'You have three picks. Remove one to save another.',
    );
  memory.picks.push({ ...look });
  remember(memory);
  drawPicks();
  paintPicks();
  say(framesSaid, `Saved. ${memory.picks.length} of ${MOST} picks.`);
});
$('[data-picks]').addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button) return;
  const index = shelf.findIndex((li) => li.contains(button));
  const pick = memory.picks[index];
  if (button.hasAttribute('data-wear')) return showLook({ ...pick });
  memory.picks.splice(index, 1);
  remember(memory);
  drawPicks();
  paintPicks();
  say(framesSaid, `Removed ${lower(describe(pick))}.`);
  (
    shelf[Math.min(index, memory.picks.length - 1)]?.querySelector<HTMLElement>('button') ?? save
  ).focus();
});
$('[data-see-picks]').addEventListener('click', () => {
  if (memory.picks[0]) showLook({ ...memory.picks[0] });
  go('frames');
});

// ---- Booking ---------------------------------------------------------------------------------
const form = $<HTMLFormElement>('[data-flow]');
const flowSaid = $('[data-flow-status]');
const steps = $$('[data-step]', form);
const back = $<HTMLButtonElement>('[data-back]'),
  next = $<HTMLButtonElement>('[data-next]'),
  finish = $<HTMLButtonElement>('[data-finish]');
const done = $('[data-done]');
const daysBox = $('[data-days]'),
  slotsBox = $('[data-slots]');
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
      Object.assign(radio, { type: 'radio', name, value, checked: plan[name] === value });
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
      daysBox,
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
      slotsBox,
      'slot',
      slots.map((slot) => ({ value: slot, html: word('span', slot) })),
    );
  }
  check(form, 'day', plan.day);
  check(form, 'slot', plan.slot);
}
const pickCount = () =>
  memory.picks.length === 1
    ? 'Your saved pick comes'
    : `Your ${['', '', 'two', 'three'][memory.picks.length]} saved picks come`;
function paintPicks() {
  const row = $('[data-with-picks]');
  row.hidden = plan.type !== 'styling';
  row.textContent = memory.picks.length
    ? `${pickCount()} with you. We’ll have them out on the counter.`
    : 'No picks saved yet. Save a few in “Find your frames”, or just turn up.';
}
// Writes the whole plan into the form, so both always agree.
function paint() {
  for (const name of ['been', 'whom', 'type', 'time'] as const) check(form, name, plan[name]);
  const other = plan.whom === 'child' || plan.whom === 'other';
  $('[data-person-row]').hidden = !other;
  for (const name of ['person', 'name'] as const)
    if (tidy(input(name).value) !== plan[name]) input(name).value = plan[name];
  paintPicks();
  drawTimes();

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
  const type = typeOf(plan)?.name ?? '';
  const who = visitor(plan) ? ` for ${visitor(plan)}` : '';
  $('[data-readout]').textContent = [type, whenLine(plan)].filter(Boolean).join(' · ');
  $('[data-who]').textContent = type ? `${type}${who}.` : '';
  $('[data-kept]').textContent = plan.slot
    ? `${type}${other && plan.person ? ` for ${plan.person}` : ''}. ${whenLine(plan)}.`
    : '';
  stage.visit({ size: plan.whom === 'child' ? 0.8 : 1, time: step >= 3 ? plan.time : '' });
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
// Brings the top of the step into view, under the pinned glasses on a phone.
function bring() {
  const room = innerWidth <= 900 ? $('.book-panel').getBoundingClientRect().height : 0;
  const bar = $('[data-stepbar]').getBoundingClientRect().top;
  if (bar >= room && bar < innerHeight * 0.6) return;
  scrollBy({ top: bar - room - 20, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}
function goTo(n: number, focus = true) {
  step = n;
  reached = Math.max(reached, n);
  clearErrors();
  paint();
  if (!focus) return;
  $('legend', steps[n - 1]).focus({ preventScroll: true });
  bring();
  say(flowSaid, `Step ${n} of ${STEPS.length}: ${STEPS[n - 1]}.`);
}
function pickType(id: AppointmentId | '') {
  if (plan.type !== id) stage.appointment(id as ServiceId | '', memory.picks);
  plan.type = id;
}
form.addEventListener('change', (event) => {
  const el = event.target as HTMLInputElement;
  clearErrors();
  if (el.name === 'type') {
    pickType(el.value as AppointmentId);
    say(flowSaid, `${typeOf(plan)!.name} picked.`);
  }
  if (el.name === 'been') plan.been = el.value as Plan['been'];
  if (el.name === 'whom') plan.whom = el.value as Plan['whom'];
  if (el.name === 'time') Object.assign(plan, { time: el.value, day: '', slot: '' });
  if (el.name === 'day') Object.assign(plan, { day: el.value, slot: '' });
  if (el.name === 'slot') plan.slot = el.value;
  paint();
});
form.addEventListener('input', (event) => {
  const el = event.target as HTMLInputElement;
  if (el.name === 'person') plan.person = tidy(el.value);
  if (el.name === 'name') plan.name = tidy(el.value);
});
next.addEventListener('click', () => {
  const problem = missing(plan, step);
  if (problem) return complain(step, problem);
  goTo(step + 1);
});
back.addEventListener('click', () => goTo(step - 1));
$$('[data-goto]', form).forEach((button) =>
  button.addEventListener('click', () => {
    const n = Number(button.dataset.goto);
    for (let s = step; s < n; s++) {
      const problem = missing(plan, s);
      if (!problem) continue;
      if (s !== step) goTo(s);
      return complain(s, problem);
    }
    goTo(n);
  }),
);
function restart(from: Partial<Plan> = {}) {
  const { type = '', ...rest } = from;
  form.reset();
  reached = 1;
  // Forget the old choice, so picking the same again still shows on the glasses.
  plan = { ...empty(), ...rest };
  if (type) pickType(type);
  else stage.appointment('', []);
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

// ---- The swing tag, and next time --------------------------------------------------------
let booked: Plan | null = null;
function book() {
  booked = { ...plan };
  const name = visitor(plan);
  const { initials } = window.templateIdentity as unknown as { initials: (name: string) => string };
  $('[data-t-name]').textContent = name;
  $('[data-t-type]').textContent = typeOf(plan)!.name;
  $('[data-t-when]').textContent = whenLine(plan);
  $('[data-t-ref]').textContent =
    `${initials(businessName())}-${1000 + Math.floor(Math.random() * 9000)}`;
  // Saved picks go along to a styling visit without being asked for.
  const picks = plan.type === 'styling' ? memory.picks : memory.picks.slice(0, 1);
  const row = $('[data-t-picks]');
  row.replaceChildren(
    ...picks.map((pick) => {
      const svg = $<SVGElement>('svg', pickTemplate.content).cloneNode(true) as SVGElement;
      dress(svg, pick);
      svg.setAttribute('role', 'img');
      svg.removeAttribute('aria-hidden');
      svg.setAttribute('aria-label', `Saved pick: ${lower(describe(pick))}`);
      return svg;
    }),
  );
  row.hidden = !picks.length;
  if (picks.length) showLook({ ...picks[0] }, false);
  memory.visit = {
    name,
    type: plan.type as AppointmentId,
    time: plan.time as Exclude<Plan['time'], ''>,
  };
  remember(memory);
  welcome.hidden = true;
  done.hidden = false;
  const tag = $('[data-tag]');
  tag.classList.remove('is-new');
  void tag.offsetWidth;
  tag.classList.add('is-new');
  tag.focus({ preventScroll: true });
  $('.tag-scene').scrollIntoView({
    block: innerHeight > 760 ? 'center' : 'start',
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  });
  retie();
  stage.tie();
}
// The tag swings when it arrives, and its string goes with it.
$('[data-tag]').addEventListener('animationstart', () => {
  const until = performance.now() + 2600;
  const follow = () => {
    retie();
    if (performance.now() < until) requestAnimationFrame(follow);
  };
  follow();
});
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'eye-care', 'frames', 'book'],
  focus: {
    top: '#hero-title',
    'eye-care': '#care-title',
    frames: '#frames-title',
    book: '[data-step]:not([hidden]) > legend',
  },
  cover: 340,
  leave: 620,
});
// One tap from "Book again" to picking a day: same person, same time of day.
function again(type?: AppointmentId) {
  const last = booked ?? (memory.visit && { ...memory.visit, whom: 'me' as const, person: '' });
  if (!last) return go('book');
  restart({
    been: 'before',
    whom: last.whom,
    person: last.person,
    name: last.name,
    type: type ?? last.type,
    time: last.time,
  });
  done.hidden = true;
  welcome.hidden = true;
  reached = 3;
  step = 3;
  paint();
  go('book');
  say(flowSaid, `${typeOf(plan)!.name} for ${visitor(plan)}. Step 3 of 4: pick a day.`);
}
$$('[data-again]').forEach((b) =>
  b.addEventListener('click', () => again((b.dataset.again || undefined) as AppointmentId)),
);
$('[data-forget]').addEventListener('click', () => {
  memory.visit = null;
  memory.picks.length = 0;
  booked = null;
  remember(memory);
  drawPicks();
  paintPicks();
  welcome.hidden = true;
  $<HTMLElement>('#hero-title').focus({ preventScroll: true });
});

// Every booking button opens the same flow, with what it was about already picked.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>('[data-book]');
    if (!link || event.metaKey || event.ctrlKey) return;
    // After a finished booking, start a new one.
    if (!done.hidden) {
      restart();
      done.hidden = true;
    }
    pickType(link.dataset.pick as AppointmentId);
    plan.slot = plan.day = plan.time = '';
    reached = 1;
    goTo(1, false);
  },
  true,
);
addEventListener('template-identity-change', () => {
  for (const g of $$<SVGElement>('[data-named]')) layWords(g.parentNode!, businessName());
  stage.renamed();
});
// Without 3D, the still pictures show whatever is picked at that moment.
onFallback(() => {
  stage.wear(look, picture(look));
  stage.service(services[service].id, services[service].picture);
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
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['eye-care', 'frames', 'find-us']);
toggleInView($('[data-footer]'), 0.25);
drawPicks();
paint();
// A link straight to a section: the pinned scenes above it have just made room.
if (location.hash.length > 1) {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('section')) requestAnimationFrame(() => target.scrollIntoView());
}
