// Page behaviour for Kern & Cut. Everything here works without WebGL: the 3D
// block (controller.ts) only shows the canvases the studio engine paints,
// and the flat 2×3 grid (flat.ts) shows the same canvases when 3D is off.
import { gsap } from 'gsap';
import { services } from '../../../../../../content/design-demo';
import {
  bizInfo,
  palettes,
  personalityWords,
  typeStyles,
  type Biz,
  type Brand,
  type TypeId,
} from './brand';
import { brandAlt, briefPNG, fillBrief, paceWord, type Chat } from './brief';
import { stage, startStage } from './controller';
import { createFlat } from './flat';
import { loadBase, loadType } from './fonts';
import type { FaceId } from './paint';
import { createStudio } from './studio';
import { createTimeline } from './timeline';
import {
  bindSceneLinks,
  phone,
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
const status = $('[data-status]');
const say = (text: string) => {
  status.textContent = '';
  requestAnimationFrame(() => (status.textContent = text));
};
const assets = $('[data-assets]').dataset.assets!;
const DEFAULT_NAME = 'Your Business';

runLoader(1500);
bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['work', 'shape', 'talk'],
  focus: { work: '#hero-title', shape: '#shape-title', talk: '#talk-title' },
  cover: 360,
  leave: 460,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['work', 'shape', 'talk']);
toggleInView($('[data-footer]'), 0.3);

// ------------------------------------------------------------ studio
const studio = createStudio(assets, { phone: phone.matches });
const flatOn = () => root.dataset.three !== 'live';
const flat = createFlat(studio, flatOn, () => syncPlay());
const timelines = $$('[data-timeline]').map(createTimeline);
const drawTimelines = () =>
  timelines.forEach((t) => (t.render(studio.edit, studio.brand), t.seek(studio.time)));
studio.on({
  brand: (_b, changed) => {
    if (changed.includes('video') || changed.includes('palette')) drawTimelines();
    describe();
  },
  paint: (faces) => stage.refresh(faces),
  frame: (t) => {
    timelines.forEach((tl) => tl.seek(t));
    stage.refresh(['video']);
  },
});
drawTimelines();
// Paint when the canvas fonts are in (or have failed), one face per frame.
void Promise.all([loadBase(assets), loadType(assets, studio.brand.type)])
  .then(() => studio.paintSoon())
  .then(() => {
    if (!studio.playing) studio.still();
  });

// ------------------------------------------------------------ video playback
// The clip runs only when its face can be seen, the tab is visible and the
// visitor hasn't paused it. With reduced motion it starts paused on a still.
const playButton = $<HTMLButtonElement>('[data-play]');
let paused = reducedMotion.matches;
let videoSeen = 0;
function syncPlay() {
  if (!playButton) return;
  const seen = stage.live() ? videoSeen > 0.12 : flat.videoSeen();
  studio.want(!paused && seen);
  playButton.setAttribute('aria-pressed', String(!paused));
  $('span', playButton).textContent = paused ? 'Play video' : 'Pause video';
  $('use', playButton).setAttribute('href', paused ? '#i-play' : '#i-pause');
}
playButton.addEventListener('click', () => {
  paused = !paused;
  if (paused) say('Video paused.');
  syncPlay();
});
stage.on('video', ((v: number) => {
  const was = videoSeen > 0.12;
  videoSeen = v;
  if (was !== v > 0.12) syncPlay();
}) as never);
stage.on('mode', (() => {
  flat.refresh();
  syncPlay();
}) as never);
reducedMotion.addEventListener('change', () => {
  paused = reducedMotion.matches;
  syncPlay();
});
if (paused) studio.still();
syncPlay();

// ------------------------------------------------------------ descriptions
const blockAlts = $$('[data-block-alt]');
const heroBlock = $('[data-anchor="hero"]');
const wipe = $('[data-wipe-layer]');
function describe() {
  const b = studio.brand;
  const alt = brandAlt(b);
  blockAlts.forEach((el) =>
    el.setAttribute('aria-label', alt + ' Drag, swipe or use the arrow keys to turn it.'),
  );
  heroBlock.setAttribute(
    'aria-label',
    `A 3D brand block for ${b.name}: a logo on the front and a short video playing on the side. Drag, swipe or use the arrow keys to turn it.`,
  );
  $('[data-brand-line]').textContent =
    `${b.name} · ${bizInfo[b.biz].label} · ${personalityWords(b).join(', ')}`;
  wipe.style.setProperty('--wipe', palettes[b.palette].main.hex);
  wipe.style.setProperty('--wipe-2', palettes[b.palette].second.hex);
  stage.setCore(palettes[b.palette].pop.hex);
}
describe();

// ------------------------------------------------------------ What I do
// The service at the reading line is the one on the block: scrolling down the
// list turns the block to each in turn, and a tap picks one straight away.
// Video services change the clip only while this section is on screen; the
// visitor's own video choices come back when they leave it.
const nowName = $('[data-now]');
const servicesSection = $('.services');
const servicesSide = $('.services-side');
const serviceButtons = $$<HTMLButtonElement>('[data-service]');
const allServices = [...services.design, ...services.video];
let activeService = serviceButtons[0];
let ownVideo: Brand['video'] | null = null;
let tappedAt = 0;
function showService(button: HTMLButtonElement, again = false) {
  if (button === activeService && !again) return;
  activeService = button;
  const s = allServices.find((x) => x.id === button.dataset.service)!;
  serviceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  nowName.textContent = s.label;
  if (s.video) {
    ownVideo ??= { ...studio.brand.video };
    studio.set({ video: { ...ownVideo, ...s.video } });
  } else if (ownVideo) studio.set({ video: ownVideo });
  stage.turnTo('services', s.face);
  flat.focus(s.face, 'services');
}
function restoreOwnVideo() {
  if (!ownVideo) return;
  studio.set({ video: ownVideo });
  ownVideo = null;
}
serviceButtons.forEach((button) =>
  button.addEventListener('click', () => {
    tappedAt = performance.now();
    showService(button, true);
  }),
);
// The reading line: a little above the middle of the screen, or just under
// the block where it is pinned to the top (phones and tablets).
function readingLine() {
  const side = servicesSide.getBoundingClientRect();
  const pinned = getComputedStyle(servicesSide).order === '-1';
  return pinned
    ? side.bottom + Math.min(140, (innerHeight - side.bottom) * 0.3)
    : innerHeight * 0.42;
}
let servicesSeen = false,
  scrollFrame = 0;
function followScroll() {
  scrollFrame = 0;
  // A tap wins over the scroll that follows it for a moment.
  if (!servicesSeen || performance.now() - tappedAt < 900) return;
  const line = readingLine();
  let best = serviceButtons[0];
  for (const button of serviceButtons)
    if (button.getBoundingClientRect().top <= line) best = button;
  showService(best);
}
addEventListener('scroll', () => (scrollFrame ||= requestAnimationFrame(followScroll)), {
  passive: true,
});
new IntersectionObserver(([entry]) => {
  servicesSeen = entry.isIntersecting;
  if (servicesSeen) followScroll();
  else restoreOwnVideo();
}).observe(servicesSection);

// ------------------------------------------------------------ Shape your brand
const form = $<HTMLFormElement>('[data-shaper]');
const stepEls = $$('[data-step]', form).filter((el) => el.tagName === 'FIELDSET');
const stepButtons = $$<HTMLButtonElement>('[data-goto]');
const prev = $<HTMLButtonElement>('[data-prev]');
const next = $<HTMLButtonElement>('[data-next]');
const finish = $<HTMLButtonElement>('[data-finish]');
const brief = $('[data-brief]');
const briefActions = $('[data-brief-actions]');
const stepFace: FaceId[] = ['sign', 'logo', 'palette', 'type', 'video', 'pack'];
const stepNames = ['Business', 'Personality', 'Colour', 'Type', 'Video', 'Chat'];
let step = 1,
  reached = 1,
  skipped = false;

function showStep(n: number, focus = true) {
  step = Math.min(6, Math.max(1, n));
  reached = Math.max(reached, step);
  stepEls.forEach((el, i) => (el.hidden = i + 1 !== step));
  stepButtons.forEach((b, i) => {
    if (i + 1 === step) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
    b.disabled = i + 1 > reached;
  });
  prev.disabled = step === 1;
  next.hidden = step === 6;
  finish.hidden = step !== 6;
  const face = stepFace[step - 1];
  stage.turnTo('shape', face);
  flat.focus(face, 'shape');
  if (focus) {
    const legend = stepEls[step - 1];
    legend.setAttribute('tabindex', '-1');
    legend.focus({ preventScroll: true });
    if (!reducedMotion.matches)
      gsap.fromTo(
        legend,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out' },
      );
    say(`Step ${step} of 6: ${stepNames[step - 1]}.`);
  }
}
prev.addEventListener('click', () => showStep(step - 1));
next.addEventListener('click', () => showStep(step + 1));
stepButtons.forEach((b, i) => b.addEventListener('click', () => showStep(i + 1)));

const value = (name: string) =>
  (form.elements.namedItem(name) as RadioNodeList | HTMLInputElement).value;
const slider = (name: string) => Number(value(name)) / 100;
function setValueText(input: HTMLInputElement) {
  const v = Number(input.value) / 100;
  const words: Record<string, [string, string]> = {
    serious: ['playful', 'serious'],
    calm: ['bold', 'calm'],
    modern: ['classic', 'modern'],
    pace: ['calm', 'punchy'],
  };
  const [lo, hi] = words[input.name];
  const word =
    input.name === 'pace'
      ? paceWord(v).toLowerCase()
      : personalityWords({ serious: v, calm: v, modern: v })[
          ['serious', 'calm', 'modern'].indexOf(input.name)
        ];
  input.setAttribute(
    'aria-valuetext',
    `${Math.round(v * 100)} out of 100, ${word} (${lo} to ${hi})`,
  );
}

let nameTimer = 0;
form.addEventListener('input', (event) => {
  const el = event.target as HTMLInputElement;
  studio.finish();
  switch (el.name) {
    case 'visitorName':
      clearTimeout(nameTimer);
      nameTimer = window.setTimeout(
        () => studio.set({ name: el.value.trim() || DEFAULT_NAME }),
        160,
      );
      break;
    case 'biz': {
      const info = bizInfo[el.value as Biz];
      studio.set({ biz: el.value as Biz });
      $('[data-biz-hint]').textContent =
        `Faces 5 and 6 show a ${info.signLabel.toLowerCase()} and ${info.packLabel.toLowerCase()}.`;
      break;
    }
    case 'serious':
    case 'calm':
    case 'modern':
      setValueText(el);
      studio.set({ [el.name]: slider(el.name) });
      break;
    case 'palette':
      studio.set({ palette: Number(el.value) });
      say(`Palette: ${palettes[Number(el.value)].name}.`);
      break;
    case 'type':
      studio.set({ type: el.value as TypeId });
      say(`Type style: ${typeStyles[el.value as TypeId].label}.`);
      break;
    case 'kind':
    case 'ratio':
    case 'mood':
      ownVideo = null;
      skipped = false;
      studio.set({ video: { [el.name]: el.value } as Partial<Brand['video']> });
      break;
    case 'pace':
      ownVideo = null;
      skipped = false;
      setValueText(el);
      studio.set({ video: { pace: slider('pace') } });
      break;
    case 'captions':
      ownVideo = null;
      skipped = false;
      studio.set({ video: { captions: el.checked } });
      $('span', el.parentElement!).textContent = el.checked ? 'Captions on' : 'Captions off';
      break;
  }
});
$$<HTMLInputElement>('input[type="range"]', form).forEach(setValueText);
// Type samples in the type step use the real faces, loaded on demand.
$$('[data-type-sample]').forEach((el) => {
  const id = el.dataset.typeSample as TypeId;
  el.style.fontFamily = `"${typeStyles[id].family}", var(--text)`;
});
const loadTypeSamples = () =>
  (Object.keys(typeStyles) as TypeId[]).forEach((id) => void loadType(assets, id));
new IntersectionObserver(
  ([e], o) => {
    if (!e.isIntersecting) return;
    loadTypeSamples();
    o.disconnect();
  },
  { rootMargin: '400px' },
).observe(form);

$('[data-surprise]').addEventListener('click', () => {
  const current = studio.brand.palette;
  let n = current;
  while (n === current) n = Math.floor(Math.random() * palettes.length);
  $<HTMLInputElement>(`input[name="palette"][value="${n}"]`).checked = true;
  studio.set({ palette: n });
  say(`Surprise: ${palettes[n].name}.`);
});
$('[data-skip-video]').addEventListener('click', () => {
  skipped = true;
  say('Video skipped. Design only for now.');
  showStep(6);
});

function chat(): Chat {
  return {
    need: value('need'),
    day: value('day'),
    time: value('time'),
    way: value('way'),
    note: value('note').trim(),
  };
}
form.addEventListener('submit', (event) => {
  event.preventDefault();
  studio.finish();
  fillBrief(brief, studio, chat(), skipped);
  brief.hidden = false;
  briefActions.hidden = false;
  brief.focus({ preventScroll: true });
  brief.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  if (!reducedMotion.matches)
    gsap.fromTo(
      brief,
      { opacity: 0, y: 32, rotate: -1 },
      { opacity: 1, y: 0, rotate: 0, duration: 0.5, ease: 'back.out(1.4)' },
    );
  say(`Your mini brief for ${studio.brand.name} is ready below. Demo: nothing is booked or sent.`);
});

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'brand';
$('[data-download]').addEventListener('click', async () => {
  const designer = $('.brand [data-business]').textContent?.trim() || 'Kern & Cut';
  const blob = await briefPNG(studio, chat(), skipped, designer);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `brief-${slug(studio.brand.name)}.png`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  say('Brief downloaded as a PNG image.');
});

function restart() {
  form.reset();
  $$<HTMLInputElement>('input[type="range"]', form).forEach(setValueText);
  $('[data-biz-hint]').textContent = 'Faces 5 and 6 show a shop fascia and a cup sleeve.';
  $('span', $<HTMLInputElement>('input[name="captions"]').parentElement!).textContent =
    'Captions on';
  skipped = false;
  reached = 1;
  studio.set({
    name: DEFAULT_NAME,
    biz: 'cafe',
    serious: 0.3,
    calm: 0.35,
    modern: 0.6,
    palette: 0,
    type: 'rounded',
    video: { kind: 'reel', ratio: '9:16', pace: 0.55, captions: true, mood: 'upbeat' },
  });
  brief.hidden = true;
  briefActions.hidden = true;
  showStep(1, false);
  say('Started again. Back to step 1.');
}
$('[data-restart]').addEventListener('click', () => {
  restart();
  $('#shape-title').focus();
});

// Every booking button opens the flow: "Book a creative chat" at step 6,
// "Shape another brand" from the start, the rest where the visitor left off.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-book]');
    if (!link) return;
    const n = Number(link.dataset.step || 0);
    if (n === 1) restart();
    else if (n) {
      reached = Math.max(reached, n);
      showStep(n, false);
    }
  },
  true,
);
// Any key or click finishes a redraw that is still building.
addEventListener('pointerdown', () => studio.finish(), { passive: true });

startStage(studio);
showStep(1, false);
root.dataset.flow = 'ready';
