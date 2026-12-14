// Page behaviour for Scribe & Shaving. Everything here works without WebGL:
// the 3D piece (controller.ts) only mirrors what this file decides, and line
// drawings (flat.ts) and posters stand in for it when 3D is off.
import { gsap } from 'gsap';
import { heroPhase, stage, type FlowModel } from './controller';
import { elevation } from './flat';
import type { Options } from './pieces';
import {
  finishes,
  handles,
  layers,
  paints,
  pieces,
  seats,
  woods,
  type FinishId,
  type HandleId,
  type PaintId,
  type PieceId,
  type WoodId,
} from '../../../../../../content/joinery-demo';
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
const assets = $('[data-assets]').dataset.assets!;
const pieceOf = (id: PieceId) => pieces.find((p) => p.id === id)!;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

runLoader(1500);

// Scene changes: a plank sweeps across and the next scene is behind it.
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'make', 'ticket'],
  focus: { top: '#hero-title', make: '#make-title', ticket: '#ticket-title' },
  cover: 380,
  leave: 520,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['work', 'layers', 'make', 'find']);
toggleInView($('[data-footer]'));

// The options a piece is shown with before anyone changes it.
function sampleOptions(id: PieceId): Partial<Options> {
  const p = pieceOf(id);
  return {
    width: p.width[1],
    height: p.height[1],
    handle: id === 'table' || id === 'bookcase' ? 'none' : 'knob',
    ...optionValue(id, p.option.sample),
  };
}
function optionValue(id: PieceId, value: string): Partial<Options> {
  if (id === 'table') return { edge: value as Options['edge'] };
  if (id === 'seat') return { cushion: value === 'yes' };
  if (id === 'wardrobe') return { drawers: Number(value) };
  return { shelves: Number(value) };
}

// HERO: scrolling moves in on one leg of the table as it slides home on its
// tenon. Without 3D, the table's poster gives way to the joint's.
const heroTrack = $('[data-hero-track]');
const heroSlot = $('[data-anchor="hero"]');
const heroStatus = $('[data-hero-status]');
let closeSaid = false;
function heroScroll() {
  const pinned = getComputedStyle(heroTrack).position !== 'static' && heroTrack.offsetHeight > innerHeight * 1.2;
  const p = pinned ? trackProgress(heroTrack) : Math.min(1, Math.max(0, scrollY / Math.max(1, innerHeight * 0.8)) * 0.5);
  const { close } = heroPhase(p);
  heroSlot.style.setProperty('--closeup', close.toFixed(3));
  const near = close > 0.6;
  if (near !== closeSaid) {
    closeSaid = near;
    say(
      near
        ? 'Close up on one leg: it pulls off the rail’s tenon, then slides home.'
        : 'Back to the whole table.',
      heroStatus,
    );
  }
}
addEventListener('scroll', heroScroll, { passive: true });
addEventListener('resize', heroScroll);
heroScroll();

// OUR WORK: picking a piece builds it, board by board.
const workButtons = $$<HTMLButtonElement>('[data-work]');
const workPoster = $<HTMLImageElement>('[data-work-poster]');
const workStatus = $('[data-work-status]');
const skipBuild = $<HTMLButtonElement>('[data-skip-build]');
const layerList = $('[data-layer-list]');
const layersPoster = $<HTMLImageElement>('[data-layers-poster]');
let work: PieceId = 'table';
let skipTimer = 0;
function showWork(id: PieceId, build = true) {
  work = id;
  const p = pieceOf(id);
  workButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.work === id)));
  workPoster.src = `${assets}piece-${id}.webp`;
  workPoster.alt = `${p.label} in oiled oak, on a plinth.`;
  stage.setWork(id, sampleOptions(id), build);
  if (build && stage.live() && !still()) {
    skipBuild.hidden = false;
    clearTimeout(skipTimer);
    skipTimer = window.setTimeout(() => (skipBuild.hidden = true), 2200);
  }
  say(`${p.label}. ${p.line}`, workStatus);
  // How it goes together follows the piece picked here.
  $$('[data-layers-piece]').forEach((n) => (n.textContent = lower(p.label)));
  layersPoster.src = `${assets}layers-${id}.webp`;
  layersPoster.alt = `The ${lower(p.label)} pulled apart into its parts: ${layers[id].map((l) => lower(l.label)).join(', ')}.`;
  layerList.replaceChildren(
    ...layers[id].map((l) => {
      const li = document.createElement('li');
      li.dataset.layer = l.id;
      const strong = document.createElement('strong');
      strong.textContent = l.label;
      const span = document.createElement('span');
      span.textContent = l.line;
      li.append(strong, span);
      return li;
    }),
  );
}
workButtons.forEach((b) => b.addEventListener('click', () => showWork(b.dataset.work as PieceId)));
skipBuild.addEventListener('click', () => {
  stage.skipAssembly();
  skipBuild.hidden = true;
});
addEventListener('keydown', (event) => {
  if (event.key === 'Escape') stage.skipAssembly();
});

// MAKE IT: five steps. Every answer changes the piece straight away.
const form = $<HTMLFormElement>('[data-flow]');
const steps = $$<HTMLFieldSetElement>('[data-step]');
const bar = $$<HTMLButtonElement>('[data-goto]');
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const finish = $<HTMLButtonElement>('[data-finish]');
const flats = $$('[data-flat]');
const sizeW = $<HTMLInputElement>('#size-w');
const sizeH = $<HTMLInputElement>('#size-h');
const LAST = steps.length;
const flow = {
  step: 1,
  reached: 1,
  piece: 'table' as PieceId,
  wood: 'oak' as WoodId,
  paint: 'green' as PaintId,
  width: 180,
  height: 90,
  handle: 'none' as HandleId,
  finish: 'oiled' as FinishId,
  option: 'square',
  joints: false,
};
const value = (name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';
const check = (name: string, v: string) => {
  const input = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${v}"]`);
  if (input) input.checked = true;
};
const paintColour = () => paints.find((p) => p.id === flow.paint)!.colour;
const fillColour = () =>
  flow.wood === 'painted' ? paintColour() : woods.find((w) => w.id === flow.wood)!.swatch;

function model(): FlowModel {
  return {
    step: flow.step,
    piece: flow.piece,
    options: {
      width: flow.width,
      height: flow.height,
      handle: flow.handle,
      ...optionValue(flow.piece, flow.option),
    },
    species: flow.wood === 'painted' ? 'oak' : flow.wood,
    paint: flow.wood === 'painted' ? paintColour() : null,
    finish: flow.finish,
    joints: flow.joints,
  };
}
function drawing(pencil = false) {
  return elevation(
    {
      piece: flow.piece,
      width: flow.width,
      height: flow.height,
      option: flow.option,
      handle: flow.handle,
      fill: fillColour(),
    },
    { pencil },
  );
}
function sync(assemble = false) {
  stage.setFlow(model(), assemble);
  const d = drawing();
  for (const box of flats) {
    box.innerHTML = d.svg;
    box.setAttribute('aria-label', `Your ${lower(pieceOf(flow.piece).label)}, drawn from the front: ${d.label}.`);
  }
}

// Step 1. The piece: its sizes, handles and its own option follow it.
const optionBox = $('[data-option-choices]');
const handlesBox = $('[data-handles]');
const handlesNone = $('[data-handles-none]');
const seatsBox = $('[data-seats]');
function setPiece(id: PieceId, quiet = false) {
  const p = pieceOf(id);
  flow.piece = id;
  check('piece', id);
  const s = sampleOptions(id);
  flow.width = s.width!;
  flow.height = s.height!;
  flow.handle = s.handle as HandleId;
  flow.option = p.option.sample;
  for (const [input, range, label, out] of [
    [sizeW, p.width, p.sizes[0], 'w'],
    [sizeH, p.height, p.sizes[1], 'h'],
  ] as const) {
    input.min = String(range[0]);
    input.max = String(range[2]);
    input.value = String(range[1]);
    $(`[data-size-label="${out}"]`).textContent = label;
    $(`[data-out-${out}]`).textContent = `${range[1]} cm`;
    $(`[data-range-${out}]`).textContent = `${range[0]} to ${range[2]} cm`;
  }
  seatsBox.hidden = id !== 'table';
  if (id === 'table') check('seats', '6');
  // Tables and bookcases have no doors, drawers or lids to pull.
  const pulls = id !== 'table' && id !== 'bookcase';
  handlesBox.hidden = !pulls;
  handlesNone.hidden = pulls;
  handlesNone.textContent = `No doors or drawers on a ${lower(p.label)}, so no handles to choose.`;
  check('handle', flow.handle);
  $('[data-option-label]').textContent = p.option.label;
  optionBox.replaceChildren(
    ...p.option.choices.map(([v, label]) => {
      const l = document.createElement('label');
      l.className = 'chip';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'option';
      input.value = v;
      input.checked = v === flow.option;
      const span = document.createElement('span');
      span.textContent = label;
      l.append(input, span);
      return l;
    }),
  );
  if (!quiet) {
    sync(true);
    say(`${p.label}. ${p.line}`);
  }
}
$$<HTMLInputElement>('input[name="piece"]').forEach((input) =>
  input.addEventListener('change', () => setPiece(input.value as PieceId)),
);

// Step 2. Wood, and paint over it.
const paintsBox = $('[data-paints]');
function setWood(id: WoodId, quiet = false) {
  flow.wood = id;
  paintsBox.hidden = id !== 'painted';
  if (id === 'painted') {
    flow.finish = 'painted';
    check('paint', flow.paint);
  } else if (flow.finish === 'painted') flow.finish = 'oiled';
  check('finish', flow.finish);
  if (quiet) return;
  sync();
  const w = woods.find((x) => x.id === id)!;
  say(
    id === 'painted'
      ? `Painted, ${paints.find((p) => p.id === flow.paint)!.label.toLowerCase()}. ${w.line}`
      : `${w.label}. ${w.line}`,
  );
}
$$<HTMLInputElement>('input[name="wood"]').forEach((input) =>
  input.addEventListener('change', () => setWood(input.value as WoodId)),
);
$$<HTMLInputElement>('input[name="paint"]').forEach((input) =>
  input.addEventListener('change', () => {
    flow.paint = input.value as PaintId;
    sync();
    say(`Painted ${paints.find((p) => p.id === flow.paint)!.label.toLowerCase()}.`);
  }),
);

// Step 3. Size. The piece is rebuilt at the new size, never stretched.
let sizeFrame = 0;
function sizeChanged() {
  flow.width = Number(sizeW.value);
  flow.height = Number(sizeH.value);
  $('[data-out-w]').textContent = `${flow.width} cm`;
  $('[data-out-h]').textContent = `${flow.height} cm`;
  if (flow.piece === 'table') {
    const near = seats.reduce((a, s) => (Math.abs(s.length - flow.width) < Math.abs(a.length - flow.width) ? s : a));
    check('seats', String(near.n));
  }
  cancelAnimationFrame(sizeFrame);
  sizeFrame = requestAnimationFrame(() => sync());
}
for (const input of [sizeW, sizeH]) {
  input.addEventListener('input', sizeChanged);
  input.addEventListener('change', () => {
    const p = pieceOf(flow.piece);
    say(`${p.sizes[0]} ${flow.width} cm, ${lower(p.sizes[1])} ${flow.height} cm.`);
  });
}
$$<HTMLInputElement>('input[name="seats"]').forEach((input) =>
  input.addEventListener('change', () => {
    const s = seats.find((x) => String(x.n) === input.value)!;
    sizeW.value = String(s.length);
    sizeChanged();
    say(`Seats ${s.n}: about ${s.length} cm long.`);
  }),
);

// Step 4. Details.
form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.name === 'handle') {
    flow.handle = input.value as HandleId;
    sync();
    say(`Handles: ${handles.find((h) => h.id === flow.handle)!.label.toLowerCase()}. ${handles.find((h) => h.id === flow.handle)!.line}`);
  } else if (input.name === 'finish') {
    flow.finish = input.value as FinishId;
    if (flow.finish === 'painted' && flow.wood !== 'painted') {
      check('wood', 'painted');
      setWood('painted', true);
    } else if (flow.finish !== 'painted' && flow.wood === 'painted') {
      check('wood', 'oak');
      setWood('oak', true);
      flow.finish = input.value as FinishId;
      check('finish', flow.finish);
    }
    sync();
    const f = finishes.find((x) => x.id === flow.finish)!;
    say(`${f.label}. ${f.line}`);
  } else if (input.name === 'option') {
    flow.option = input.value;
    sync();
    say(`${pieceOf(flow.piece).option.label}: ${input.parentElement!.textContent!.trim().toLowerCase()}.`);
  } else if (input.id === 'show-joints') {
    flow.joints = input.checked;
    sync();
    say(input.checked ? 'Joints shown: the piece eases apart and every joint is marked in red.' : 'Joints hidden.');
  }
});

// Step 5. The visit, and a photo that never leaves the device.
const postcode = $<HTMLInputElement>('#postcode');
const photo = $<HTMLInputElement>('#visit-photo');
const photoPreview = $<HTMLImageElement>('[data-photo-preview]');
const photoClear = $<HTMLButtonElement>('[data-photo-clear]');
let photoURL = '';
const tidyPostcode = (raw: string) => {
  const v = raw.toUpperCase().replace(/\s+/g, '');
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(v) ? v.slice(0, -3) + ' ' + v.slice(-3) : '';
};
photo.addEventListener('change', () => {
  if (photoURL) URL.revokeObjectURL(photoURL);
  const file = photo.files?.[0];
  photoURL = file && file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
  photoPreview.src = photoURL;
  photoPreview.hidden = !photoURL;
  photoClear.hidden = !photoURL;
  say(photoURL ? 'Photo added. It stays on this device.' : 'No photo.');
});
photoClear.addEventListener('click', () => {
  photo.value = '';
  photo.dispatchEvent(new Event('change'));
  photo.focus();
});

function problem(step: number) {
  if (step === 1) return value('piece') ? '' : 'Pick the piece you’re after.';
  if (step === 2) return value('wood') ? '' : 'Pick a timber, or paint.';
  if (step < LAST) return '';
  if (!value('day') || !value('time')) return 'Pick a day, and morning or afternoon.';
  if (!tidyPostcode(postcode.value)) return 'Add your postcode, like HX7 8AD, so we know where we’re going.';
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
  next.hidden = n === LAST;
  finish.hidden = n !== LAST;
  $$('.step-error').forEach((e) => (e.textContent = ''));
  const current = steps[n - 1];
  if (focus) current.querySelector<HTMLElement>('legend')?.focus({ preventScroll: true });
  if (!still() && from !== n)
    gsap.fromTo(
      current,
      { opacity: 0, x: n > from ? 28 : -28 },
      { opacity: 1, x: 0, duration: 0.4, ease: 'power3.out', clearProps: 'opacity,transform' },
    );
  if (focus && innerWidth <= 900) form.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' });
  sync();
}
function advance() {
  const p = problem(flow.step);
  if (p) {
    $('.step-error', steps[flow.step - 1]).textContent = p;
    const bad =
      flow.step === LAST && value('day') && value('time')
        ? postcode
        : steps[flow.step - 1].querySelector<HTMLInputElement>('input');
    bad?.focus();
    return false;
  }
  if (flow.step < LAST) showStep(flow.step + 1);
  return true;
}
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(Math.max(1, flow.step - 1)));
bar.forEach((b) => b.addEventListener('click', () => showStep(Number(b.dataset.goto))));

// THE JOB TICKET
const ticket = $('[data-ticket]');
const ticketEmpty = $('[data-ticket-empty]');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (flow.step < LAST || problem(LAST)) return void advance();
  fillTicket();
  say('Done. Your job ticket is written up.');
  setTimeout(
    () => {
      go('ticket');
      setTimeout(
        () => {
          ticket.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' });
          ticket.focus({ preventScroll: true });
          if (!still())
            gsap.fromTo(
              ticket,
              { opacity: 0, y: 30, rotate: -4 },
              { opacity: 1, y: 0, rotate: -1.2, duration: 0.65, ease: 'back.out(1.4)', clearProps: 'opacity' },
            );
        },
        still() ? 0 : 480,
      );
    },
    still() ? 0 : 420,
  );
});

function fillTicket() {
  const initials = $('[data-ticket] [data-monogram]').textContent || 'SS';
  $('[data-t-ref]').textContent = `${initials}-${1000 + Math.floor(Math.random() * 9000)}`;
  const p = pieceOf(flow.piece);
  $('[data-t-piece]').textContent = p.label;
  const w = woods.find((x) => x.id === flow.wood)!;
  $('[data-t-wood]').textContent =
    flow.wood === 'painted' ? `Painted, ${paints.find((x) => x.id === flow.paint)!.label.toLowerCase()}` : w.label;
  $('[data-t-size]').textContent =
    flow.piece === 'table'
      ? `${flow.width} long × ${flow.height} wide, 75 high`
      : `${flow.width} wide × ${flow.height} high`;
  const details = [
    flow.piece === 'table' || flow.piece === 'bookcase'
      ? ''
      : `${handles.find((h) => h.id === flow.handle)!.label} handles`.replace('None handles', 'Push to open'),
    finishes.find((f) => f.id === flow.finish)!.label,
    `${p.option.label.toLowerCase()}: ${p.option.choices.find(([v]) => v === flow.option)![1].toLowerCase()}`,
  ].filter(Boolean);
  $('[data-t-details]').textContent = details.join(', ');
  $('[data-t-visit]').textContent = `${value('day')} ${value('time').toLowerCase()}`;
  $('[data-t-postcode]').textContent = tidyPostcode(postcode.value);
  const note = $<HTMLInputElement>('#visit-note').value.trim();
  $('[data-t-note-row]').hidden = !note;
  $('[data-t-note]').textContent = note ? `“${note}”` : '';
  $('[data-t-photo-row]').hidden = !photoURL;
  $('[data-t-drawing]').innerHTML = drawing(true).svg;
  ticket.hidden = false;
  ticketEmpty.hidden = true;
  $('[data-ticket-actions]').hidden = false;
}

// Start again: everything back to how it was.
function restart() {
  form.reset();
  if (photoURL) URL.revokeObjectURL(photoURL);
  photoURL = '';
  photoPreview.hidden = photoClear.hidden = true;
  Object.assign(flow, { step: 1, reached: 1, wood: 'oak', paint: 'green', finish: 'oiled', joints: false });
  setPiece(work, true);
  setWood('oak', true);
  ticket.hidden = true;
  ticketEmpty.hidden = false;
  $('[data-ticket-actions]').hidden = true;
  showStep(1, false);
  say('Started again. Back to step 1.');
}
$$('[data-restart]').forEach((b) =>
  b.addEventListener('click', () => {
    restart();
    if (b.closest('#ticket')) go('make');
    else $<HTMLElement>('#make-title').focus();
  }),
);

// Every booking button opens the flow. "Make one like this" starts it with
// the piece from Our work.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-book]');
    if (!link) return;
    if (link.hasAttribute('data-make-work')) {
      setPiece(work, true);
      sync(true);
      showStep(1, false);
    } else if (flow.reached < 2) showStep(1, false);
  },
  true,
);

// The ticket and the flat drawings follow the business name too.
new MutationObserver(() => sync()).observe(nameNode, { childList: true, characterData: true, subtree: true });

setPiece('table', true);
setWood('oak', true);
showWork('table', false);
root.dataset.flow = 'ready';
showStep(1, false);
