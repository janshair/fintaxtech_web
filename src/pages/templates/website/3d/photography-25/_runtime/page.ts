// The page itself: portfolio groups, the booking steps, the contact sheet and
// "same again". All plain HTML, so it works the same with or without 3D.
import { lenses, photos, shoots, type Choice } from '../../../../../../content/photography-demo';
import {
  bindSceneLinks,
  reducedMotion,
  runLoader,
  toggleInView,
} from '../../../../../../lib/three-template/runtime';
import { stage } from './controller';
import { forget, recall, remember } from './memory';
import {
  empty,
  frames,
  golden,
  lookLine,
  lookOf,
  missing,
  outdoors,
  photoFor,
  shootLine,
  shootOf,
  tidy,
  today,
  whenLine,
  whereLine,
  type Plan,
} from './plan';
import { bindSound } from './sound';

const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) =>
  from.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) => [
  ...from.querySelectorAll<T>(s),
];
const text = (s: string, value: string) => $$(s).forEach((n) => (n.textContent = value));
const assets = $('[data-stage]').dataset.assets!;

// 1.05 s, plus a .45 s fade: gone by 1.5 s.
runLoader(1050);
bindSound($$<HTMLButtonElement>('[data-sound]'));
toggleInView($('[data-footer]'), 0.2);

// ---- Scene changes: the shutter closes, the page moves, the shutter opens ---------------
const focus: Record<string, string> = {
  top: '#hero-title',
  work: '#work-title',
  plan: '#plan-title',
  done: '[data-sheet]',
};
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'work', 'plan'],
  focus,
  cover: 340,
  leave: 420,
});

// ---- The work ---------------------------------------------------------------------------
const tabs = $$<HTMLButtonElement>('[data-group]');
const spreads = $$('[data-spread]');
function showGroup(id: string, say = true) {
  for (const tab of tabs) {
    const on = tab.dataset.group === id;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  }
  for (const s of spreads) s.toggleAttribute('data-off', s.dataset.spread !== id);
  const shoot = shoots.find((s) => s.id === id)!;
  $('[data-spreads]').dataset.lens = shoot.lens;
  stage.wear('work', shoot.lens);
  if (say)
    text('[data-work-status]', `${shoot.name}. The camera now has ${lenses[shoot.lens].name} on.`);
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => showGroup(tab.dataset.group!));
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    const next = step
      ? tabs[(i + step + tabs.length) % tabs.length]
      : e.key === 'Home'
        ? tabs[0]
        : e.key === 'End'
          ? tabs.at(-1)!
          : undefined;
    if (!next) return;
    e.preventDefault();
    next.focus();
    showGroup(next.dataset.group!);
  });
});

// ---- Plan your shoot ------------------------------------------------------------------
let plan: Plan = empty();
let step = 1;
let latest: Choice | undefined; // the last answer, for the picture and the readout
let word = '';
const form = $<HTMLFormElement>('[data-flow]');
const stepBoxes = $$('[data-step]');
const stepButtons = $$<HTMLButtonElement>('[data-goto]');
const backdrop = $('[data-backdrop]');
const readout = $('[data-readout]');
const done = $('[data-done]');
const dateInput = $<HTMLInputElement>('#date');
const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | RadioNodeList;

// The photo behind the camera. A new one fades in over the last.
let behind = '';
function hang() {
  const id = photoFor(plan, latest) ?? 'wheat';
  const look = lookOf(plan)?.id ?? 'clean',
    gold = golden(plan);
  const key = [id, look, gold].join();
  if (key === behind) return;
  behind = key;
  const image = document.createElement('img');
  image.alt = '';
  image.src = `${assets}photos/${id}-s.webp`;
  image.style.objectPosition = photos[id].at;
  image.style.setProperty('--grade', `url(#look-${look}${gold ? '-gold' : ''})`);
  const old = [...backdrop.children];
  const show = () => {
    if (behind !== key) return image.remove();
    backdrop.append(image);
    setTimeout(() => old.forEach((o) => o.remove()), reducedMotion.matches ? 0 : 520);
  };
  image.decode().then(show, show);
  $('[data-flare]').toggleAttribute('data-on', gold);
  stage.plan({ screen: { photo: id, look, gold } });
  for (const mood of $$('[data-mood]')) {
    mood.style.backgroundImage = `url(${image.src})`;
    mood.style.backgroundPosition = photos[id].at;
    const own = mood.closest('label')!.querySelector('input')!.value;
    mood.style.filter = `url(#look-${own}${gold ? '-gold' : ''})`;
  }
}

// Everything on screen follows from the plan and the step.
function draw() {
  const shoot = shootOf(plan);
  form.dataset.at = String(step);
  stepBoxes.forEach((box, i) => (box.hidden = i + 1 !== step));
  stepButtons.forEach((button, i) => {
    const n = i + 1;
    const open = n <= step || [1, 2, 3, 4].slice(0, i).every((k) => !missing(plan, k));
    button.disabled = !open;
    button.toggleAttribute('data-ticked', n !== step && open && !missing(plan, n));
    if (n === step) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  $('[data-back]').hidden = step === 1;
  $('[data-next]').hidden = step === 4;
  $('[data-finish]').hidden = step !== 4;
  $$('[data-for]').forEach((box) => (box.hidden = box.dataset.for !== plan.shoot));
  $('[data-golden-row]').hidden = !outdoors(plan);
  $<HTMLInputElement>('[name="golden"]').checked = golden(plan);
  dateInput.disabled = plan.flexible;
  if (lookOf(plan)) text('[data-mood-line]', lookOf(plan)!.line);
  text('[data-kept]', [shoot?.name, lookOf(plan)?.name].filter(Boolean).join(', ') + '.');
  readout.textContent = word;
  if (shoot) stage.wear('plan', shoot.lens);
  hang();
}
// Put the plan's answers back into the form.
function fill() {
  for (const input of $$<HTMLInputElement>('input', form)) {
    if (input.type === 'radio') {
      const q = input.dataset.question;
      const value = q
        ? input.name === `${plan.shoot}-${q}` && plan.answers[q]
        : { shoot: plan.shoot, look: plan.look, time: plan.time }[input.name];
      input.checked = value === input.value;
    } else if (input.type !== 'checkbox') input.value = String(plan[input.name as 'date']);
  }
  $<HTMLInputElement>('[name="flexible"]').checked = plan.flexible;
}
const pose = () => stage.plan({ face: step === 1 ? 'front' : 'back', open: 1 });
function complain(message: string) {
  stepBoxes.forEach(
    (box, i) => ($('.step-error', box).textContent = i + 1 === step ? message : ''),
  );
}
function toStep(n: number, move = true) {
  step = n;
  latest = undefined;
  word =
    n === 1
      ? shootOf(plan)
        ? lenses[shootOf(plan)!.lens].line
        : ''
      : n === 2
        ? (lookOf(plan)?.line ?? '')
        : '';
  complain('');
  pose();
  draw();
  if (!move) return;
  const legend = $('legend', stepBoxes[n - 1]);
  legend.focus({ preventScroll: true });
  const bar = $('.stepbar').getBoundingClientRect();
  const top = innerWidth <= 900 ? $('[data-pin]').getBoundingClientRect().bottom : 0;
  if (bar.top < top || bar.top > innerHeight * 0.6)
    scrollTo({
      top: scrollY + bar.top - top - 14,
      behavior: reducedMotion.matches ? 'auto' : 'smooth',
    });
  text('[data-flow-status]', `Step ${n} of 4. ${legend.textContent}`);
}
// The first step that still needs something, up to the one asked for.
const reach = (wanted: number) => [1, 2, 3].find((n) => n < wanted && missing(plan, n)) ?? wanted;

form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  const { name, value, dataset } = input;
  complain('');
  if (name === 'shoot') {
    if (plan.shoot !== value) plan.answers = {};
    plan.shoot = value;
    latest = undefined;
    fill();
    word = lenses[shootOf(plan)!.lens].line;
    text(
      '[data-flow-status]',
      `${shootOf(plan)!.name}. The camera now has ${lenses[shootOf(plan)!.lens].name} on.`,
    );
  } else if (name === 'look') {
    plan.look = value as Plan['look'];
    word = lookOf(plan)!.line;
    stage.shoot();
  } else if (dataset.question) {
    plan.answers[dataset.question] = value;
    const choice = shootOf(plan)!
      .questions.find((q) => q.id === dataset.question)!
      .choices.find((o) => o.id === value)!;
    word = choice.note;
    if (choice.photo) latest = choice;
    if (!outdoors(plan) && golden(plan) && step === 3) plan.time = '';
    // Answers about how many change the aperture, so turn round and show it.
    stage.plan(
      choice.open && !choice.photo
        ? { face: 'blades', open: choice.open }
        : { face: 'back', open: choice.open ?? 1 },
    );
  } else if (name === 'golden') {
    plan.time = input.checked ? 'golden' : '';
    word = input.checked
      ? 'Low sun, long shadows. Bring sunglasses for in between.'
      : 'Back to ordinary daylight. Also fine.';
    stage.plan({ face: 'back', open: 1 });
    fill();
  } else if (name === 'time') {
    plan.time = value;
    word = {
      morning: 'Soft light and fresh faces, after coffee.',
      afternoon: 'Steady light. Nobody’s in a hurry.',
      golden: 'Low sun, long shadows. Bring sunglasses for in between.',
    }[value]!;
  } else if (name === 'flexible') {
    plan.flexible = input.checked;
    word = input.checked ? 'Then I’ll suggest the day with the best light.' : '';
  } else if (name === 'date') {
    plan.date = value;
    word =
      value >= today()
        ? `${whenLine({ ...plan, flexible: false, time: '' })}. Pencilled in, in my head.`
        : '';
  }
  draw();
});
form.addEventListener('input', (event) => {
  const { name, value } = event.target as HTMLInputElement;
  if (name === 'place' || name === 'client') plan[name] = tidy(value, 40);
  if (name === 'note') plan.note = tidy(value, 90);
});
function next() {
  const message = missing(plan, step);
  if (message) {
    complain(message);
    // Put the cursor where the answer goes.
    const open =
      step < 4
        ? $$<HTMLInputElement>('input[type=radio]', stepBoxes[step - 1]).find(
            (i) => i.offsetParent && !form.querySelector(`[name="${i.name}"]:checked`),
          )
        : (field(
            message.includes('date')
              ? 'date'
              : message.includes('time')
                ? 'time'
                : message.includes('area')
                  ? 'place'
                  : 'client',
          ) as HTMLInputElement);
    if (open instanceof RadioNodeList) (open[0] as HTMLInputElement).focus();
    else open?.focus();
    return;
  }
  if (step < 4) return toStep(step + 1);
  finish();
}
form.addEventListener('submit', (event) => {
  event.preventDefault();
  next();
});
$('[data-next]').addEventListener('click', next);
$('[data-back]').addEventListener('click', () => toStep(step - 1));
stepButtons.forEach((b) =>
  b.addEventListener('click', () => toStep(reach(Number(b.dataset.goto)))),
);
$('[data-restart]').addEventListener('click', () => {
  plan = empty();
  fill();
  toStep(1);
});

// ---- The contact sheet -------------------------------------------------------------------
function finish() {
  const { client, note } = plan;
  text('[data-c-client]', client);
  text('[data-c-ref]', `${monogram()}-${1000 + Math.floor(Math.random() * 9000)}`);
  text('[data-c-shoot]', shootLine(plan));
  text('[data-c-look]', lookLine(plan));
  text('[data-c-where]', whereLine(plan));
  text('[data-c-when]', whenLine(plan));
  text('[data-c-note]', note);
  $('[data-c-note-row]').hidden = !note;
  const row = $('[data-c-photos]');
  row.replaceChildren(
    ...frames(plan).map(({ id, close }, i) => {
      const figure = document.createElement('figure');
      const image = document.createElement('img');
      image.src = `${assets}photos/${id}-s.webp`;
      image.alt = i === 1 ? `Your sample photo: ${photos[id].alt}` : '';
      image.style.objectPosition = photos[id].at;
      image.style.filter = `url(#look-${plan.look}${golden(plan) ? '-gold' : ''})`;
      figure.toggleAttribute('data-close', close);
      const count = document.createElement('figcaption');
      count.textContent = `${12 + i}`;
      count.setAttribute('aria-hidden', 'true');
      const crop = document.createElement('span');
      crop.append(image);
      figure.append(crop, count);
      return figure;
    }),
  );
  remember(plan);
  text('[data-next-line]', shootOf(plan)!.next);
  text('[data-next-kept]', keptLine(plan));
  done.hidden = false;
  $('[data-sheet]').setAttribute('data-drawn', '');
  $('[data-welcome]').hidden = true;
  stage.shoot();
  setTimeout(
    () => {
      go('done');
      // The sheet isn't a page of its own, so leave the address as it was.
      setTimeout(() => {
        const url = new URL(location.href);
        url.hash = '';
        history.replaceState(history.state, '', url);
      }, 900);
    },
    reducedMotion.matches ? 0 : 360,
  );
}
const monogram = () => {
  const name = window.templateIdentity.read().name || window.templateIdentity.sample;
  return (name.match(/[\p{L}\p{N}]+/gu) ?? ['X'])
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join('');
};
const keptLine = (p: Plan) => [shootOf(p)!.name, lookOf(p)!.name, whereLine(p)].join(' · ');

// ---- Same again ------------------------------------------------------------------------
const welcome = $('[data-welcome]');
const last = recall();
if (last) {
  text('[data-welcome-name]', last.client);
  text(
    '[data-welcome-line]',
    `${keptLine(last)}. No email ping-pong. Pick a date and you’re booked in.`,
  );
} else welcome.hidden = true;

// Prefilled from last time, straight to the Book step.
const kept = () =>
  recall() ??
  (plan.client
    ? { ...plan, answers: { ...plan.answers }, date: '', flexible: false, note: '' }
    : last);
function open(n: number) {
  toStep(n, false);
  focus.plan = `[data-step="${n}"] > legend`;
}
document.addEventListener('click', (event) => {
  const target = event.target as Element;
  if (target.closest('[data-again]')) {
    plan = { ...empty(), ...kept() };
    fill();
    open(4);
    word = `Same as last time, ${plan.client}. Just pick a date.`;
    draw();
    go('plan');
  } else if (target.closest('[data-different]')) {
    const before = kept();
    plan = { ...empty(), client: before?.client ?? '', place: before?.place ?? '' };
    fill();
    open(1);
    go('plan');
  } else if (target.closest('[data-forget]')) {
    forget();
    welcome.hidden = true;
    $('.bar .brand').focus({ preventScroll: true });
  }
});
// Every "Plan a shoot" and "Book" opens the same steps.
for (const link of $$('[data-book]'))
  link.addEventListener('click', () => {
    // After a finished booking, start a fresh one.
    if (!done.hidden && !missing(plan, 4)) {
      plan = { ...empty(), client: plan.client, place: plan.place };
      step = 1;
    }
    const pick = link.dataset.pick;
    if (pick) {
      if (plan.shoot !== pick) plan.answers = {};
      plan.shoot = pick;
    }
    fill();
    open(pick ? 2 : link.dataset.book ? reach(Number(link.dataset.book)) : step);
  });

// ---- First view --------------------------------------------------------------------------
dateInput.min = today();
form.reset();
fill();
showGroup(shoots[0].id, false);
// The plan's photo is only fetched as the section comes near.
new IntersectionObserver(
  ([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    // A keyboard user may have already triggered validation before this first paint.
    // Render the photo without resetting the active step or its error message.
    pose();
    draw();
  },
  { rootMargin: '100% 0px' },
).observe($('#plan'));
stepBoxes.forEach((box, i) => (box.hidden = i !== 0));
