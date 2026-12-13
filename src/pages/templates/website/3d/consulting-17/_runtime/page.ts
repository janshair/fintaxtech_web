// Page behaviour for Hartley & Lane. Everything here works without WebGL: the
// 3D blocks (controller.ts) only mirror what this file decides.
import { gsap } from 'gsap';
import { stage, type StageId } from './controller';
import type { Shape } from './scene';
import {
  areas,
  callTypes,
  consultingDemo as c,
  stages,
  ways,
  type AreaId,
} from '../../../../../../content/consulting-demo';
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
const status = $('[data-flow-status]');
const say = (text: string) => {
  status.textContent = '';
  requestAnimationFrame(() => (status.textContent = text));
};
const still = () => reducedMotion.matches;
const area = (id: string) => areas.find((a) => a.id === id)!;
const shapeOf = (id: string) => area(id).shape as Shape;

runLoader(1500);

// Scene changes: a coloured slab sweeps across and pulls the next scene in.
const wipe = $('[data-wipe-layer]');
const wipeColours = areas.map((a) => a.colour);
let wipeTurn = 0;
document.addEventListener(
  'click',
  (event) => {
    if ((event.target as Element).closest('a[data-wipe]'))
      wipe.style.setProperty('--wipe', wipeColours[wipeTurn++ % wipeColours.length]);
  },
  true,
);
const go = bindSceneLinks({
  layer: wipe,
  scenes: ['help', 'sort', 'book'],
  focus: { help: '#hero-title', sort: '#sort-title', book: '#book-title' },
  cover: 420,
  leave: 520,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['areas', 'work', 'sort', 'about']);
toggleInView($('[data-footer]'));

// HOW WE HELP: hovering, focusing or tapping an area lifts its block.
const helpStatus = $('[data-help-status]');
const areaButtons = $$<HTMLButtonElement>('[data-area-id]');
let helping = '';
function lift(id: string) {
  helping = id;
  areaButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.areaId === id)));
  stage.setHelp(id ? shapeOf(id) : '');
  helpStatus.textContent = id
    ? `${area(id).label}: its block lifts out of the pile.`
    : 'Tap an area to lift its block out of the pile.';
}
areaButtons.forEach((button) => {
  const id = button.dataset.areaId!;
  // Focus already lifts the block, so a click (which focuses first) only ever lifts.
  button.addEventListener('click', () => lift(id));
  button.addEventListener('focus', () => lift(id));
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') lift(id);
  });
});

// SORT IT OUT: four steps. Every answer moves the blocks straight away.
const form = $<HTMLFormElement>('[data-flow]');
const steps = $$<HTMLFieldSetElement>('[data-step]');
const bar = $$<HTMLButtonElement>('[data-goto]');
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const finish = $<HTMLButtonElement>('[data-finish]');
const showMe = $<HTMLButtonElement>('[data-show-me]');
const knots = $$<HTMLInputElement>('input[name="knots"]');
const sortPoster = $<HTMLImageElement>('[data-sort-poster]');
const flow = {
  step: 1,
  reached: 1,
  stage: '' as StageId | '',
  chosen: [] as AreaId[],
  show: false,
  done: false,
};
const value = (name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';

function sync() {
  stage.setFlow({
    stage: flow.stage,
    chosen: flow.chosen.map(shapeOf),
    show: flow.show,
    done: flow.done,
  });
  sortPoster.src = c.route + (flow.done ? 'stack.webp' : 'pile.webp');
  sortPoster.alt = flow.done
    ? 'The five blocks settled into a neat stack, cash flow at the bottom and direction on top.'
    : 'Five wooden blocks in a jumbled pile.';
}

const errors: Record<number, string> = {
  1: 'Pick the one that sounds most like you.',
  2: 'Pick at least one thing that’s stuck.',
  3: 'Pick how you’d like to work, or “not sure yet”.',
  4: 'Pick a day, a time and how you’d like to talk.',
};
function valid(step: number) {
  if (step === 1) return !!flow.stage;
  if (step === 2) return flow.chosen.length > 0;
  if (step === 3) return !!value('way');
  return !!value('day') && !!value('time') && !!value('type');
}
function showStep(n: number, focus = true) {
  const from = flow.step;
  flow.step = n;
  flow.reached = Math.max(flow.reached, n);
  steps.forEach((fs) => (fs.hidden = Number(fs.dataset.step) !== n));
  bar.forEach((b) => {
    const i = Number(b.dataset.goto);
    b.toggleAttribute('aria-current', i === n);
    if (i === n) b.setAttribute('aria-current', 'step');
    b.disabled = i > flow.reached;
    b.closest('li')!.dataset.state = i < n ? 'done' : i === n ? 'now' : 'later';
  });
  back.hidden = n === 1;
  next.hidden = n === 4;
  finish.hidden = n !== 4;
  $$('.step-error').forEach((e) => (e.textContent = ''));
  const current = steps[n - 1];
  // Focus first: the step fades in with opacity only, so it is focusable throughout.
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
  if (!valid(flow.step)) {
    const box = $('.step-error', steps[flow.step - 1]);
    box.textContent = errors[flow.step];
    steps[flow.step - 1].querySelector<HTMLInputElement>('input')?.focus();
    return;
  }
  showStep(flow.step + 1);
}
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(Math.max(1, flow.step - 1)));
bar.forEach((b) => b.addEventListener('click', () => showStep(Number(b.dataset.goto))));

// 1. Stage of business: the pile changes shape.
$$<HTMLInputElement>('input[name="stage"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.stage = input.value as StageId;
    sync();
    say(`${stages.find((s) => s.id === flow.stage)!.label}. The pile changes shape.`);
  }),
);

// 2. What's stuck: one to three blocks lift out and glow.
const knotCount = $('[data-knot-count]');
knots.forEach((input) =>
  input.addEventListener('change', () => {
    if (input.checked && flow.chosen.length >= 3) {
      input.checked = false;
      $('.step-error', steps[1]).textContent = 'Three is plenty for a first call. Untick one to swap.';
      return;
    }
    $('.step-error', steps[1]).textContent = '';
    const id = input.value as AreaId;
    flow.chosen = input.checked
      ? [...flow.chosen, id]
      : flow.chosen.filter((x) => x !== id);
    if (!flow.chosen.length) setShow(false);
    showMe.disabled = !flow.chosen.length;
    knotCount.textContent = `${flow.chosen.length} of 3`;
    sync();
    say(
      input.checked
        ? `${area(id).label} lifts out of the pile.`
        : `${area(id).label} goes back in the pile.`,
    );
  }),
);
function setShow(on: boolean) {
  flow.show = on;
  showMe.setAttribute('aria-pressed', String(on));
  $('span', showMe).textContent = on ? 'Put them back' : 'Show me';
}
showMe.addEventListener('click', () => {
  setShow(!flow.show);
  sync();
  say(
    flow.show
      ? 'Your blocks settle into their own small stack, in order.'
      : 'Your blocks lift back out of the pile.',
  );
});

// 3. Way of working: the twelve-week strip shows the rhythm.
const rhythm = $('[data-rhythm]');
const cells = $$('i', rhythm);
const rhythmText = $('[data-rhythm-text]');
$$<HTMLInputElement>('input[name="way"]').forEach((input) =>
  input.addEventListener('change', () => {
    const way = ways.find((w) => w.id === input.value)!;
    const on = new Set<number>(way.rhythm);
    cells.forEach((cell, i) => cell.toggleAttribute('data-on', on.has(i + 1)));
    rhythm.dataset.way = way.id;
    rhythmText.textContent = way.summary;
    if (!still())
      gsap.fromTo(
        cells.filter((cell) => cell.hasAttribute('data-on')),
        { scale: 0.4, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.36, ease: 'back.out(2.2)', stagger: 0.05, clearProps: 'all' },
      );
    sync();
  }),
);

// 4. The call. Finishing settles every block into the stack.
const card = $('[data-card]');
const cardEmpty = $('[data-card-empty]');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (flow.step < 4) return advance();
  if (!valid(4)) return advance();
  flow.done = true;
  fillCard();
  sync();
  say('Done. All five blocks settle into one neat stack. Your call card is ready.');
  // Let the blocks land, then pull the card into view.
  setTimeout(
    () => {
      go('book');
      setTimeout(() => {
        card.focus({ preventScroll: true });
        if (!still())
          gsap.fromTo(
            card,
            { opacity: 0, y: 24, rotate: -1.2 },
            { opacity: 1, y: 0, rotate: 0, duration: 0.6, ease: 'power3.out', clearProps: 'opacity,transform' },
          );
      }, 480);
    },
    still() ? 0 : 1300,
  );
});

function fillCard() {
  const day = value('day'),
    time = value('time'),
    type = callTypes.find((t) => t.id === value('type'))!,
    way = ways.find((w) => w.id === value('way'))!,
    st = stages.find((s) => s.id === flow.stage)!;
  $('[data-card-when]').textContent = `${day} at ${time}`;
  $('[data-card-type]').textContent = type.label;
  $('[data-card-way]').textContent = `${way.label.replace(/,.*$/, '')}. ${way.summary}.`;
  $('[data-card-stage]').textContent = st.label;
  const list = $('[data-card-knots]');
  list.replaceChildren(
    ...flow.chosen.map((id) => {
      const a = area(id);
      const li = document.createElement('li');
      li.style.setProperty('--c', a.colour);
      li.style.setProperty('--ci', a.ink);
      li.innerHTML = `<svg aria-hidden="true"><use href="#s-${a.shape}"></use></svg>`;
      li.append(a.label);
      return li;
    }),
  );
  const note = ($<HTMLInputElement>('#call-note').value || '').trim();
  const noteRow = $('[data-card-note-row]');
  noteRow.hidden = !note;
  $('[data-card-note]').textContent = note ? `“${note}”` : '';
  card.hidden = false;
  cardEmpty.hidden = true;
  $('[data-card-actions]').hidden = false;
}

// Start again: everything back in the pile.
function restart() {
  form.reset();
  Object.assign(flow, { step: 1, reached: 1, stage: '', chosen: [], show: false, done: false });
  setShow(false);
  showMe.disabled = true;
  knotCount.textContent = '0 of 3';
  cells.forEach((cell) => cell.removeAttribute('data-on'));
  rhythmText.textContent = 'Pick one to see the rhythm.';
  card.hidden = true;
  cardEmpty.hidden = false;
  $('[data-card-actions]').hidden = true;
  sync();
  showStep(1, false);
  say('Started again. The blocks are back in a pile.');
}
$$('[data-restart]').forEach((b) =>
  b.addEventListener('click', () => {
    restart();
    if (b.closest('#book')) go('sort');
    else $<HTMLElement>('#sort-title').focus();
  }),
);

showStep(1, false);
showMe.disabled = true;
sync();
