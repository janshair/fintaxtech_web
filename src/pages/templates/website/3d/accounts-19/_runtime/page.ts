// Page behaviour for Kettle & Ledger. Everything here works without WebGL: the
// 3D binder (controller.ts) only mirrors what this file decides, and the flat
// binder (flat.ts) stands in for it when 3D is off.
import { gsap } from 'gsap';
import { stage, type FlowModel } from './controller';
import { drawFlat } from './flat';
import {
  accountsDemo as c,
  callTypes,
  people,
  records,
  services,
  tabs,
  type PersonId,
  type RecordsId,
  type ServiceId,
} from '../../../../../../content/accounts-demo';
import {
  bindSceneLinks,
  reducedMotion,
  root,
  runLoader,
  toggleInView,
  trackProgress,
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
const nameNode = $('.brand [data-business]');
const businessName = () => nameNode.textContent?.trim() || c.name;

runLoader(1500);

// Scene changes: one sheet of paper slides across and tucks the next scene in.
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'sort', 'call'],
  focus: { top: '#hero-title', sort: '#sort-title', call: '#call-title' },
  cover: 380,
  leave: 520,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['what', 'layers', 'sort', 'find']);
toggleInView($('[data-footer]'));

// HERO: scrolling sorts the papers and shuts the binder. Without 3D the storm
// poster gives way to the tidy one over the same stretch of scroll.
const heroTrack = $('[data-hero-track]');
const heroSlot = $('[data-anchor="hero"]');
const heroStatus = $('[data-hero-status]');
let sortedSaid = false;
function heroScroll() {
  const pinned = getComputedStyle(heroTrack).position !== 'static' && heroTrack.offsetHeight > innerHeight * 1.2;
  const p = pinned
    ? trackProgress(heroTrack)
    : Math.min(1, Math.max(0, scrollY / Math.max(1, innerHeight * 0.6)));
  const sorted = Math.min(1, Math.max(0, (p - 0.3) / 0.45));
  heroSlot.style.setProperty('--sorted', sorted.toFixed(3));
  const done = p > 0.72;
  if (done !== sortedSaid) {
    sortedSaid = done;
    say(
      done
        ? `Sorted: every paper filed behind its tab, and the binder shut with ${businessName()} on the spine.`
        : 'Back to the storm of loose paperwork.',
      heroStatus,
    );
  }
}
addEventListener('scroll', heroScroll, { passive: true });
addEventListener('resize', heroScroll);
heroScroll();

// WHAT WE DO: pointing at a service pulls its tab out of the binder.
const serviceButtons = $$<HTMLButtonElement>('[data-service]');
const serviceStatus = $('[data-service-status]');
function point(id: ServiceId | '') {
  const s = services.find((x) => x.id === id);
  serviceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.service === id)));
  stage.setPull(id);
  const tab = tabs.find((t) => t.id === s?.tab);
  serviceStatus.textContent = !s
    ? 'Tap a service to pull out its tab.'
    : tab
      ? `${s.label}: kept behind the ${tab.label} tab.`
      : `${s.label}: we take over the whole binder, every tab of it.`;
}
serviceButtons.forEach((button) => {
  const id = button.dataset.service as ServiceId;
  button.addEventListener('click', () => point(id));
  button.addEventListener('focus', () => point(id));
  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') point(id);
  });
});

// SORT IT: four steps. Every answer changes the binder straight away.
const form = $<HTMLFormElement>('[data-flow]');
const steps = $$<HTMLFieldSetElement>('[data-step]');
const bar = $$<HTMLButtonElement>('[data-goto]');
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const finish = $<HTMLButtonElement>('[data-finish]');
const flats = $$('[data-flat]');
const recordsLine = $('[data-records-line]');
const flow = {
  step: 1,
  reached: 1,
  who: '' as PersonId | '',
  help: [] as ServiceId[],
  records: '' as RecordsId | '',
};
const value = (name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';

function model(): FlowModel {
  return { step: flow.step, who: flow.who, help: [...flow.help], records: flow.records };
}
function sync() {
  stage.setFlow(model());
  const who = people.find((p) => p.id === flow.who);
  for (const box of flats)
    drawFlat(box, {
      name: businessName(),
      who: who?.label ?? '',
      spine: who?.spine ?? 'var(--brand)',
      help: flow.help,
      records: flow.records,
    });
}
// The flat binders follow the business name too.
new MutationObserver(sync).observe(nameNode, { childList: true, characterData: true, subtree: true });

function problem(step: number) {
  if (step === 1) return flow.who ? '' : 'Pick the one that sounds most like you.';
  if (step === 2) return flow.help.length ? '' : 'Pick at least one thing you’d like a hand with.';
  if (step === 3) return flow.records ? '' : 'Pick the closest. Any answer is fine.';
  if (!value('day') || !value('time')) return 'Pick a day and a time that suit you.';
  if (!value('how')) return 'How would you like to talk: video, phone or in person?';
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
      { opacity: 1, x: 0, duration: 0.4, ease: 'power3.out', clearProps: 'opacity,transform' },
    );
  if (focus && innerWidth <= 900)
    form.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
  sync();
}
function advance() {
  const p = problem(flow.step);
  if (p) {
    $('.step-error', steps[flow.step - 1]).textContent = p;
    steps[flow.step - 1].querySelector<HTMLInputElement>('input')?.focus();
    return false;
  }
  if (flow.step < 4) showStep(flow.step + 1);
  return true;
}
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(Math.max(1, flow.step - 1)));
bar.forEach((b) => b.addEventListener('click', () => showStep(Number(b.dataset.goto))));

// 1. Who you are: the spine changes colour and gets a second line.
$$<HTMLInputElement>('input[name="who"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.who = input.value as PersonId;
    sync();
    const p = people.find((x) => x.id === flow.who)!;
    say(`${p.label}. The spine now reads ${businessName()}, ${p.label.toLowerCase()}.`);
  }),
);

// 2. Help: each pick slots its own coloured tab into the binder.
$$<HTMLInputElement>('input[name="help"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.help = $$<HTMLInputElement>('input[name="help"]:checked').map((i) => i.value as ServiceId);
    sync();
    const s = services.find((x) => x.id === input.value)!;
    say(input.checked ? `${s.label}: a ${s.short} tab slots in.` : `${s.label}: tab taken out.`);
  }),
);

// 3. Records now: the paper becomes a shoebox, a stack, a tablet or one lone
// receipt, then sorts itself into the binder.
$$<HTMLInputElement>('input[name="records"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.records = input.value as RecordsId;
    sync();
    const r = records.find((x) => x.id === flow.records)!;
    recordsLine.textContent = r.line;
  }),
);

// THE CALL CARD
const card = $('[data-card]');
const cardEmpty = $('[data-card-empty]');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (flow.step < 4 || problem(4)) return void advance();
  fillCard();
  say('Done. Your call card is ready.');
  setTimeout(
    () => {
      go('call');
      setTimeout(
        () => {
          card.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
          card.focus({ preventScroll: true });
          if (!still())
            gsap.fromTo(
              card,
              { opacity: 0, y: 26, rotate: -2.5 },
              { opacity: 1, y: 0, rotate: -0.6, duration: 0.6, ease: 'power3.out', clearProps: 'opacity' },
            );
        },
        still() ? 0 : 480,
      );
    },
    still() ? 0 : 420,
  );
});

function fillCard() {
  const initials = $('[data-card] [data-monogram]').textContent || c.monogram;
  $('[data-card-ref]').textContent = `Ref ${initials}-${1000 + Math.floor(Math.random() * 9000)}`;
  const how = callTypes.find((t) => t.id === value('how'))!;
  $('[data-card-when]').textContent = `${value('day')}, ${value('time')}`;
  $('[data-card-how]').textContent = how.label;
  $('[data-card-who]').textContent = people.find((p) => p.id === flow.who)!.label;
  const list = $('[data-card-help]');
  list.replaceChildren(
    ...services
      .filter((s) => flow.help.includes(s.id))
      .map((s) => {
        const li = document.createElement('li');
        li.textContent = s.label;
        li.style.setProperty('--c', tabs.find((t) => t.id === s.tab)?.colour ?? '#b9b4a6');
        return li;
      }),
  );
  $('[data-card-records]').textContent = records.find((r) => r.id === flow.records)!.label;
  const note = $<HTMLInputElement>('#call-note').value.trim();
  $('[data-card-note-row]').hidden = !note;
  $('[data-card-note]').textContent = note ? `“${note}”` : '';
  card.hidden = false;
  cardEmpty.hidden = true;
  $('[data-card-actions]').hidden = false;
  // The binder by the card shuts with the clap.
  flow.step = 4;
  sync();
}

// Start again: everything back to how it was.
function restart() {
  form.reset();
  Object.assign(flow, { step: 1, reached: 1, who: '', help: [], records: '' });
  recordsLine.textContent = '';
  card.hidden = true;
  cardEmpty.hidden = false;
  $('[data-card-actions]').hidden = true;
  showStep(1, false);
  say('Started again. The binder’s empty.');
}
$$('[data-restart]').forEach((b) =>
  b.addEventListener('click', () => {
    restart();
    if (b.closest('#call')) go('sort');
    else $<HTMLElement>('#sort-title').focus();
  }),
);

// Every book or contact button opens the flow.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest('[data-book]');
    if (link && flow.reached < 2) showStep(1, false);
  },
  true,
);

root.dataset.flow = 'ready';
showStep(1, false);
