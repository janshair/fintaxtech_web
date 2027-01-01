// Page behaviour. Everything here works without WebGL: the 3D tooth
// (controller.ts) only mirrors what this file decides.
import { stage } from './controller';
import {
  appointments,
  treatments,
  type AppointmentId,
} from '../../../../../../content/dental-demo';
import { forget, recall, remember } from './memory';
import {
  STEPS,
  dayParts,
  daysFor,
  earliest,
  empty,
  longDay,
  missing,
  patientOf,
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
runLoader(1150); // faded out by 1.5 seconds

// ---- Treatments -------------------------------------------------------------------------
const rows = $$('[data-treatment]');
const section = $('.treatments'),
  track = $('.treatments-track'),
  list = $('.treatments-list'),
  panel = $('.treatments-panel');
let open = 0;
function show(index: number) {
  open = index;
  rows.forEach((row, i) => {
    $('button', row).setAttribute('aria-expanded', String(i === index));
    $('.treatment-body', row).toggleAttribute('data-open', i === index);
  });
  reveal(rows[index]);
  const t = treatments[index];
  stage.play('treatments', t.show, t.picture);
}

// The list and the tooth are held while scrolling steps through the treatments,
// one stretch of scroll each. Under reduced motion, and on screens too short
// for it, there is no such stretch and only tapping changes the choice.
const room = () => track.offsetHeight - list.offsetHeight;
const stacked = () => innerWidth <= 900; // the tooth is above the list, not beside it
let intro = 0; // the heading, which scrolls away first when stacked
const held = () => (stacked() ? panel.offsetHeight - intro : 0); // where the list is held
const along = () => held() - track.getBoundingClientRect().top; // pixels into the steps
let at = 0,
  aim = -1;
function follow() {
  const total = room();
  const box = section.getBoundingClientRect();
  if (total < 2 || box.bottom < 0 || box.top > innerHeight) return;
  const step = Math.floor((along() / total) * rows.length);
  const now = Math.max(0, Math.min(rows.length - 1, step));
  if (aim >= 0 && now !== aim) return; // on the way to one that was tapped
  aim = -1;
  if (now === at) return;
  at = now;
  show(now);
}
addEventListener('scroll', follow, { passive: true });
// Taking over the scroll part way there drops the tapped one.
for (const type of ['wheel', 'touchmove', 'scrollend'] as const)
  addEventListener(type, () => (aim = -1), { passive: true });

// All eight are taller than most screens, so the held list slides up just
// enough to show the whole of whichever part matters.
function reveal(part: HTMLElement) {
  if (room() < 2) return list.style.removeProperty('--shift');
  const from = list.getBoundingClientRect().top;
  const box = part.getBoundingClientRect();
  const below = held() + box.bottom - from + 20 - innerHeight;
  const above = held() + box.top - from - (stacked() ? panel.offsetHeight : 0);
  list.style.setProperty('--shift', `${Math.round(Math.max(0, Math.min(below, above)))}px`);
}
function measure() {
  intro = Math.round(rows[0].getBoundingClientRect().top - list.getBoundingClientRect().top);
  list.style.setProperty('--intro', `${intro}px`);
  reveal(rows[open]);
}
measure();
new ResizeObserver(measure).observe(list);
addEventListener('resize', measure);
// Goes to a treatment's own stretch of scroll, so scrolling on carries on from
// there. While the list is held nothing is seen to move.
function settleOn(index: number) {
  const total = room();
  const now = along();
  if (index !== open) show(index);
  at = aim = index;
  const top = ((index + 0.5) / rows.length) * total - now;
  scrollBy({ top, behavior: now >= 0 && now <= total ? 'instant' : 'smooth' });
}
// Moving the focus can't scroll a held list, so a row opens when a keyboard or a
// screen reader reaches it, the same as when scrolling does. A tap is left to
// the click that follows, so nothing moves under the finger.
let tapping = false;
list.addEventListener('pointerdown', () => (tapping = true));
for (const type of ['pointerup', 'pointercancel'] as const)
  addEventListener(type, () => (tapping = false));
list.addEventListener('focusin', (event) => {
  const index = rows.findIndex((row) => row.contains(event.target as HTMLElement));
  if (index >= 0 && !tapping && room() >= 2) settleOn(index);
});

function pickTreatment(index: number) {
  const button = $('button', rows[index]);
  const was = button.getBoundingClientRect().top;
  show(index);
  if (room() >= 2) settleOn(index);
  else {
    // The one that closes may have been above: keep the tapped one under the finger.
    // Never further up than the start of the section, which would unpin the tooth.
    const { top } = section.getBoundingClientRect();
    const moved = button.getBoundingClientRect().top - was;
    if (top <= 0) scrollBy({ top: Math.max(moved, Math.min(0, top)), behavior: 'instant' });
  }
  const t = treatments[index];
  say($('[data-treatment-status]'), `${t.name}. ${t.line}`);
}
rows.forEach((row, i) => $('button', row).addEventListener('click', () => pickTreatment(i)));
$('[data-replay]').addEventListener('click', () => {
  const t = treatments[open];
  stage.play('treatments', t.show, t.picture);
  say($('[data-treatment-status]'), `Showing ${t.name.toLowerCase()} again.`);
});
// The first one plays as the section arrives, not before.
new IntersectionObserver(
  ([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    if (!open) stage.play('treatments', treatments[0].show);
  },
  { threshold: 0.35 },
).observe($('.treatments-panel'));

// ---- Raise a hand --------------------------------------------------------------------------
const signal = $('[data-signal]');
const raise = $<HTMLButtonElement>('[data-raise]');
raise.addEventListener('click', () => {
  const up = raise.getAttribute('aria-pressed') !== 'true';
  raise.setAttribute('aria-pressed', String(up));
  raise.textContent = up ? 'Ready to carry on' : 'Raise your hand';
  signal.toggleAttribute('data-up', up);
  $('[data-signal-word]').textContent = up
    ? 'We’ve stopped. Take as long as you need.'
    : 'Carrying on, slowly.';
});
toggleInView(signal, 0.4);

// ---- Booking ---------------------------------------------------------------------------------
const form = $<HTMLFormElement>('[data-flow]');
const status = $('[data-flow-status]');
const fields = $$('[data-step]', form);
const back = $<HTMLButtonElement>('[data-back]'),
  next = $<HTMLButtonElement>('[data-next]'),
  finish = $<HTMLButtonElement>('[data-finish]');
const done = $('[data-done]');
const daysBox = $('[data-days]'),
  slotsBox = $('[data-slots]');
let plan: Plan = empty();
let step = 1;
let reached = 1;

const radios = (name: string) => $$<HTMLInputElement>(`input[name="${name}"]`, form);
const input = (name: string) => $<HTMLInputElement>(`input[name="${name}"]`, form);
function choices(
  box: HTMLElement,
  name: 'day' | 'slot',
  list: { value: string; html: Node; label?: string }[],
) {
  box.replaceChildren(
    ...list.map(({ value, html, label }) => {
      const wrap = document.createElement('label');
      wrap.className = name === 'day' ? 'pick day' : 'pick chip';
      const radio = document.createElement('input');
      Object.assign(radio, { type: 'radio', name, value, checked: plan[name] === value });
      if (label) radio.setAttribute('aria-label', label);
      wrap.append(radio, html);
      return wrap;
    }),
  );
}
const word = (tag: string, text: string) =>
  Object.assign(document.createElement(tag), { textContent: text });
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
  for (const radio of radios('day')) radio.checked = radio.value === plan.day;
  for (const radio of radios('slot')) radio.checked = radio.value === plan.slot;
}

const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
// Writes the whole plan into the form, so both always agree.
function paint() {
  for (const name of ['been', 'whom', 'type', 'time'] as const)
    for (const radio of radios(name)) radio.checked = radio.value === plan[name];
  input('nervous').checked = plan.nervous;
  input('access').checked = plan.access;
  const other = plan.whom === 'child' || plan.whom === 'other';
  $('[data-patient-row]').hidden = !other;
  if (input('patient').value.trim() !== plan.patient) input('patient').value = plan.patient;
  if (input('name').value.trim() !== plan.name) input('name').value = plan.name;
  for (const note of $$('[data-urgent]', form)) note.hidden = plan.type !== 'emergency';
  $('[data-calm]').hidden = !plan.nervous;
  drawTimes();

  fields.forEach((field) => (field.hidden = Number(field.dataset.step) !== step));
  back.hidden = step === 1;
  next.hidden = step === STEPS.length;
  finish.hidden = step !== STEPS.length;
  $$('[data-goto]', form).forEach((button) => {
    const n = Number(button.dataset.goto);
    if (n === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.toggleAttribute('data-done', n < reached && n !== step);
    (button as HTMLButtonElement).disabled = n > reached;
  });
  const type = typeOf(plan)?.name ?? '';
  $('[data-readout]').textContent = [type, whenLine(plan)].filter(Boolean).join(' · ');
  const who = other && plan.patient ? ` for ${plan.patient}` : '';
  $('[data-kept]').textContent = plan.slot ? `${type}${who}. ${whenLine(plan)}.` : '';

  stage.set({
    size: plan.whom === 'child' ? 0.74 : 1,
    light: step >= 3 ? plan.time : '',
    calm: plan.nervous,
  });
}
function clearErrors() {
  for (const p of $$('.step-error', form)) p.textContent = '';
  for (const el of $$('[aria-invalid]', form)) el.removeAttribute('aria-invalid');
}
function complain(at: number, problem: { say: string; at: string }) {
  $('.step-error', fields[at - 1]).textContent = problem.say;
  const field = input(problem.at);
  if (field.type === 'text') field.setAttribute('aria-invalid', 'true');
  field.focus();
}
// Brings the top of the step into view, under the pinned tooth on a phone.
function bring() {
  const panel = $('.book-panel').getBoundingClientRect();
  const stacked = innerWidth <= 900;
  const top = $('[data-stepbar]').getBoundingClientRect().top - (stacked ? panel.height : 0) - 20;
  const room = stacked ? panel.height : 0;
  const bar = $('[data-stepbar]').getBoundingClientRect().top;
  if (bar >= room && bar < innerHeight * 0.6) return;
  scrollBy({ top, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}
function goTo(n: number, focus = true) {
  step = n;
  reached = Math.max(reached, n);
  clearErrors();
  // An emergency starts from the earliest slot there is.
  if (step === 3 && plan.type === 'emergency' && !plan.time) Object.assign(plan, earliest());
  paint();
  if (!focus) return;
  $('legend', fields[n - 1]).focus({ preventScroll: true });
  bring();
  say(status, `Step ${n} of ${STEPS.length}: ${STEPS[n - 1]}.`);
}
function pickType(id: AppointmentId) {
  const same = plan.type === id;
  plan.type = id;
  const a = appointments.find((x) => x.id === id)!;
  if (!same) stage.play('book', a.show, pictureOf(a.show));
}
const pictureOf = (show: string) =>
  treatments.find((t) => t.show === show)?.picture ?? 'The model tooth on its plinth.';

form.addEventListener('change', (event) => {
  const el = event.target as HTMLInputElement;
  clearErrors();
  if (el.name === 'been') plan.been = el.value as Plan['been'];
  if (el.name === 'whom') plan.whom = el.value as Plan['whom'];
  if (el.name === 'type') {
    pickType(el.value as AppointmentId);
    if (plan.type !== 'emergency') say(status, `${typeOf(plan)!.name} picked.`);
  }
  if (el.name === 'nervous') plan.nervous = el.checked;
  if (el.name === 'access') plan.access = el.checked;
  if (el.name === 'time') Object.assign(plan, { time: el.value, day: '', slot: '' });
  if (el.name === 'day') Object.assign(plan, { day: el.value, slot: '' });
  if (el.name === 'slot') plan.slot = el.value;
  paint();
});
form.addEventListener('input', (event) => {
  const el = event.target as HTMLInputElement;
  if (el.name === 'patient') plan.patient = tidy(el.value);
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
      if (problem) {
        if (s !== step) goTo(s);
        return complain(s, problem);
      }
    }
    goTo(n);
  }),
);
function restart(from: Partial<Plan> = {}) {
  plan = { ...empty(), ...from };
  reached = 1;
  form.reset();
  const type = plan.type;
  plan.type = '';
  if (type) pickType(type);
  else stage.play('book', 'rest', pictureOf('rest'));
}
$('[data-restart]').addEventListener('click', () => {
  restart();
  goTo(1);
  say(status, 'Cleared. Back to step 1.');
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

// ---- The appointment card, and next time --------------------------------------------------------
let booked: Plan | null = null;
function book() {
  booked = { ...plan };
  const a = typeOf(plan)!;
  const name = patientOf(plan);
  const initials = window.templateIdentity as unknown as { initials: (name: string) => string };
  $('[data-c-ref]').textContent =
    `Ref ${initials.initials(businessName())}-${1000 + Math.floor(Math.random() * 9000)}`;
  $('[data-c-name]').textContent = name;
  $('[data-c-type]').textContent = a.name;
  $('[data-c-when]').textContent = whenLine(plan);
  const notes = [plan.nervous && 'Go slowly', plan.access && 'Step-free access'].filter(
    Boolean,
  ) as string[];
  $('[data-c-notes]').textContent = notes.map((n, i) => (i ? lower(n) : n)).join(', ');
  $('[data-c-notes-row]').hidden = !notes.length;
  $('[data-next-word]').textContent = a.next;
  const time = {
    morning: 'a morning',
    afternoon: 'an afternoon',
    evening: 'an early evening',
    saturday: 'a Saturday morning',
  };
  $('[data-next-kept]').textContent =
    `${name}, ${lower(a.name)}, ${time[plan.time as keyof typeof time]}: it’s all filled in.`;
  remember(plan);
  $('[data-welcome]').hidden = true;
  done.hidden = false;
  stage.polish();
  const card = $('[data-card]');
  card.classList.remove('is-new');
  void card.offsetWidth;
  card.classList.add('is-new');
  card.focus({ preventScroll: true });
  card.scrollIntoView({
    block: 'center',
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  });
}
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'treatments', 'book'],
  focus: {
    top: '#hero-title',
    treatments: '#treatments-title',
    book: '[data-step]:not([hidden]) > legend',
  },
});
// One tap from "Book again" to picking a day.
function again() {
  const last = booked ?? recall();
  if (!last) return different();
  // Kept: who it is for, the appointment and the time of day. A new day is theirs to pick.
  const { whom, patient, name, type, time, nervous, access } = last;
  restart({ been: 'before', whom, patient, name, type, time, nervous, access });
  booked = { ...plan, type, time };
  done.hidden = true;
  $('[data-welcome]').hidden = true;
  reached = 3;
  step = 3;
  paint();
  go('book');
  say(status, `${typeOf(plan)!.name} for ${patientOf(plan)}. Step 3 of 4: pick a day.`);
}
function different() {
  restart();
  done.hidden = true;
  $('[data-welcome]').hidden = true;
  goTo(1, false);
  go('book');
}
$$('[data-again]').forEach((b) => b.addEventListener('click', again));
$$('[data-different]').forEach((b) => b.addEventListener('click', different));
$('[data-forget]').addEventListener('click', () => {
  forget();
  booked = null;
  $('[data-welcome]').hidden = true;
  $<HTMLElement>('#hero-title').focus({ preventScroll: true });
});
// The early script shows the card for anything that looks like a booking. Check it properly.
if (!recall()) $('[data-welcome]').hidden = true;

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
    if (link.dataset.pick) {
      pickType(link.dataset.pick as AppointmentId);
      plan.slot = plan.day = plan.time = '';
    }
    if (link.dataset.nervous !== undefined) plan.nervous = true;
    reached = 1;
    goTo(1, false);
  },
  true,
);
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['treatments', 'practice', 'contact']);
toggleInView($('[data-footer]'), 0.25);
paint();
// A link straight to a section: the pinned scenes above it have just made room.
if (location.hash.length > 1) {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('section')) requestAnimationFrame(() => target.scrollIntoView());
}
