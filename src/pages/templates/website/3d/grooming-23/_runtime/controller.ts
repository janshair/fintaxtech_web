// Runs the single WebGL canvas. The dog follows whichever [data-anchor] box is
// most in view, so HTML layout decides where the 3D goes. Nothing here hides
// content: stills stay in the page until 3D is live, and every control works
// without it. The loop, guards and input helpers are shared with the other 3D
// templates.
import type { CoatType, ColourId } from './fur';
import type { Size } from './dog';
import type { DogScene, Drive, Focus, Wear } from './scene';
import { FIT, VIEWS, type StillName, type ViewName } from './views';
import { stages } from '../../../../../../content/grooming-demo';
import {
  createRenderLoop,
  onDrag,
  phone,
  pickAnchor,
  pixelRatio,
  reducedMotion,
  root,
  startWhenIdle,
  trackProgress,
  webgl2,
} from '../../../../../../lib/three-template/runtime';

export type Mode = 'hero' | 'grooms' | 'included' | 'book' | 'peek';
// The dog the page wants in one of its boxes, and how it is looked at.
export type Show = {
  size: Size;
  coat: CoatType;
  colour: ColourId;
  knots: number; // 0 tidy, 1 a bit tangled, 2 very knotted
  wear: Wear;
  ribbon: string; // hex
  words: string; // on the bandana; empty means the business name
  view: ViewName;
  focus: Focus;
  still: StillName;
};

const layer = document.querySelector<HTMLElement>('[data-stage]')!;
const assets = layer.dataset.assets!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const slotOf = (m: Mode) => anchors.find((a) => a.dataset.anchor === m)!;
const heroTrack = document.querySelector<HTMLElement>('[data-hero]')!;
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.included-pin')!;
const leaders = layersTrack.querySelector<SVGSVGElement>('[data-leaders]')!;
const labels = [...layersPin.querySelectorAll<HTMLElement>('[data-stage-of]')];
const peek = document.querySelector<HTMLElement>('[data-peek]')!;
const nameNode = document.querySelector<HTMLElement>('.brand [data-business]')!;
const cssVar = (name: string) => getComputedStyle(root).getPropertyValue(name).trim();
const accent = cssVar('--accent') || '#c2301f';

const rest = (): Drive => ({
  g: 0,
  tidy: 0,
  shed: 0,
  nails: 0,
  shake: 0,
  worn: 0,
  spritz: 0,
  tool: 'clipper',
});
const plain: Show = {
  size: 'medium',
  coat: 'double',
  colour: 'oat',
  knots: 1,
  wear: 'bandana',
  ribbon: accent,
  words: '',
  view: 'whole',
  focus: '',
  still: 'double-scruffy',
};
const shows: Record<Mode, Show> = {
  hero: { ...plain },
  grooms: { ...plain, still: 'double-groomed' },
  included: { ...plain, still: 'trim' },
  book: { ...plain },
  peek: { ...plain, view: 'peek', still: 'peek' },
};
const drives: Record<Mode, Drive> = {
  hero: rest(),
  grooms: { ...rest(), g: 1 },
  included: rest(),
  book: { ...rest(), worn: 1 },
  peek: { ...rest(), g: 1 },
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

let scene: DogScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let ready = false,
  mode: Mode | '' = '',
  applied: Show | undefined,
  painted = '',
  userYaw = 0,
  velocity = 0,
  lastDrag = -1e9,
  hello = 0, // until when the dog tilts its head at you
  heroPlayed = 0, // 1 once "Play the groom" has run, until the dog is out of sight
  heroPlaying = -1, // where it is while it runs
  heroNow = 0,
  // Where the picture sits on screen, easing between two boxes on a change.
  from: DOMRect | undefined,
  moved = 1,
  // 1 while a close-up is on: its edges fade out instead of running under text.
  vignette = 0,
  heavyFrames = 0;
let onHero: ((g: number) => void) | undefined;

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow: () => easeOff(true),
});

// ---- Asking less of a slow device --------------------------------------------
// Fewer shells first, then fewer pixels, and only then the stills.
const floor = () => (phone.matches ? 6 : 10);
let level = 0,
  frames = 0,
  since = 0,
  before = 0; // the frame rate the last cut was made at
function measure(now: number) {
  if (!since || now - since > 2500) {
    since = now;
    frames = 0;
    return;
  }
  frames++;
  if (now - since < 1200) return;
  const fps = (frames * 1000) / (now - since);
  since = now;
  frames = 0;
  canvas!.dataset.rate = fps.toFixed(0);
  if (fps >= 42) return;
  // A phone in battery saver draws 30 a second whatever we do: stop cutting
  // once a cut stops helping.
  if (before && fps < before * 1.06 && fps > 26) return;
  before = fps;
  easeOff(fps < 20);
}
function easeOff(hard: boolean) {
  if (!scene) return;
  heavyFrames = 0;
  if (scene.shells > floor()) {
    scene.setShells(Math.max(floor(), scene.shells - (hard ? 6 : 2)));
  } else if (level === 0) {
    level = 1;
    scene.resize(innerWidth, innerHeight, 1);
  } else if (hard) return fallback('low-frame-rate');
  canvas!.dataset.shells = String(scene.shells);
  since = 0;
  loop.kick(1000);
}

export const stage = {
  live: () => ready,
  drives,
  plain,
  // Change what one box shows. Anything left out stays as it was.
  show(m: Mode, next: Partial<Show>) {
    shows[m] = { ...shows[m], ...next };
    if (ready && m === mode) apply();
    still(m);
    loop.kick(1200);
  },
  kick: (ms = 200) => loop.kick(ms),
  // "Play the groom" takes over from the scroll, then leaves the dog groomed.
  heroPlay(g: number) {
    heroPlaying = g < 1 ? g : -1;
    if (g >= 1) heroPlayed = 1;
    loop.kick(300);
  },
  heroAt: () => (heroPlaying >= 0 ? heroPlaying : Math.max(heroPlayed, heroScroll())),
  // Change the state of the groom without playing it: the coat shrinks away
  // and grows back in its new state.
  jump(m: Mode, to: Partial<Drive>) {
    const set = () => Object.assign(drives[m], rest(), to);
    if (ready && scene && m === mode) scene.morph(set);
    else set();
    loop.kick(1200);
  },
  onHero(callback: (g: number) => void) {
    onHero = callback;
  },
};
const heroScroll = () => clamp((trackProgress(heroTrack) - 0.03) / 0.87);

// ---- Stills --------------------------------------------------------------------
const ALT: Record<StillName, string> = {
  'smooth-scruffy': 'A smooth-coated dog before its groom, the coat long and uneven.',
  'smooth-groomed': 'A smooth-coated dog, groomed: a short, sleek coat and a red bandana.',
  'double-scruffy':
    'A scruffy little dog on a round grooming table, long uneven fur everywhere and a leaf stuck behind one ear.',
  'double-groomed': 'The same dog after a groom: short, even coat and a tomato red bandana.',
  'curly-scruffy': 'A curly dog before its groom, the curls long and tangled.',
  'curly-groomed': 'A curly dog, groomed: tight, even curls and a red bandana.',
  'wiry-scruffy': 'A wiry dog before its groom, hair sticking out in all directions.',
  'wiry-groomed': 'A wiry dog, groomed: a short, rough coat and a red bandana.',
  knotted: 'The dog with a very knotted coat, full of lumps, burrs and one leaf.',
  bath: 'The dog in the bath, covered in suds and bubbles.',
  dry: 'The dog being dried, fluffed up to twice its size.',
  trim: 'The dog part way through a trim, with the clippers at work along its back.',
  nails: 'A close look at the front paws, with nail clippers at one claw.',
  ears: 'A close look at the ears, brushed out and neat.',
  tidy: 'The dog having its face, feet and bottom tidied.',
  shed: 'A comb pulling loose hair out of the dog’s coat.',
  puppy: 'A small dog having its first bath, covered in bubbles.',
  strip: 'A wiry grey dog having old hair combed out along its back.',
  peek: 'The groomed dog, looking over the edge of the footer.',
};
function still(m: Mode) {
  const img = slotOf(m).querySelector<HTMLImageElement>('.poster')!;
  img.alt = ALT[shows[m].still];
  // While 3D is live the pictures are hidden, so there is no need to fetch them.
  if (ready) return;
  const src = `${assets}${shows[m].still}.webp`;
  if (!img.src.endsWith(src)) {
    img.removeAttribute('srcset');
    img.src = src;
  }
}

// ---- Live ------------------------------------------------------------------------
function apply() {
  if (!scene || !mode) return;
  const s = shows[mode],
    first = !applied;
  scene.setCoat(s.coat, s.knots, first);
  if (first || s.colour !== applied!.colour) scene.setColour(s.colour, first);
  scene.setWear(s.wear);
  void scene.setSize(s.size, first).then(() => loop.kick(900));
  paint();
  applied = s;
}
// The bandana says the business name until the dog has one of its own.
function paint() {
  if (!mode || !scene) return;
  const s = shows[mode],
    words = s.words || nameNode.textContent?.trim() || '';
  const key = words + '|' + s.ribbon;
  if (key === painted) return;
  painted = key;
  scene.setBandana(s.ribbon);
  scene.setWords(words);
}
function frameBox(r: DOMRect) {
  if (!from || moved >= 1) return r;
  const t = ease(moved);
  return {
    left: mix(from.left, r.left, t),
    top: mix(from.top, r.top, t),
    width: mix(from.width, r.width, t),
    height: mix(from.height, r.height, t),
  };
}

// The layers: one scroll, six stages, each with its own part of the groom.
const INCLUDED: ((t: number) => Partial<Drive>)[] = [
  (t) => ({ g: mix(0, 0.3, t) }),
  (t) => ({ g: mix(0.3, 0.56, t) }),
  (t) => ({ g: mix(0.56, 0.84, t) }),
  (t) => ({ g: 0.84, nails: t }),
  () => ({ g: 0.84, nails: 1 }),
  (t) => ({ g: mix(0.84, 1, t), nails: 1 }),
];
const STAGE_VIEW: ViewName[] = ['whole', 'whole', 'work', 'paws', 'ears', 'whole'];
let active = -1;
function layersAt(p: number) {
  const x = clamp((p - 0.02) / 0.94) * stages.length,
    i = Math.min(stages.length - 1, Math.floor(x));
  Object.assign(drives.included, rest(), INCLUDED[i](clamp((x - i - 0.08) / 0.8)));
  if (i !== active) {
    active = i;
    shows.included.view = STAGE_VIEW[i];
    shows.included.focus = i === 3 ? 'paws' : i === 4 ? 'ears' : '';
    labels.forEach((li, k) => li.toggleAttribute('data-active', k === i));
  }
}

function tick(now: number, dt: number) {
  measure(now);
  const best = pickAnchor(anchors, 0.2);
  if (!best || !scene) {
    if (canvas) canvas.style.opacity = '0';
    return false;
  }
  canvas!.style.opacity = '';
  const next = best.dataset.anchor as Mode;
  const r = best.getBoundingClientRect();
  if (next !== mode) {
    from = mode ? slotOf(mode).getBoundingClientRect() : undefined;
    // Too far apart to glide between: just be there.
    if (from && (from.bottom < -200 || from.top > innerHeight + 200)) from = undefined;
    moved = from ? 0 : 1;
    if (mode === 'hero') heroPlayed = 0;
    mode = next;
    userYaw = velocity = 0;
    layer.dataset.mode = mode;
    apply();
  }
  paint();
  moved = Math.min(1, moved + dt / 0.7);

  if (mode === 'hero') {
    const want = stage.heroAt();
    heroNow =
      heroPlaying >= 0 || Math.abs(want - heroNow) < 0.0006
        ? want
        : mix(heroNow, want, 1 - Math.exp(-dt * 9));
    drives.hero.g = heroNow;
    onHero?.(heroNow);
  }
  if (mode === 'included') layersAt(trackProgress(layersTrack));
  const s = shows[mode],
    d = drives[mode],
    v = VIEWS[s.view],
    fit = FIT[s.size];
  Object.assign(scene.drive, d);
  scene.setFocus(s.focus);

  // Camera.
  if (!drag.some((z) => z.dragging())) {
    userYaw += velocity;
    velocity *= 0.92;
    if (now - lastDrag > 4200)
      userYaw +=
        (Math.round(userYaw / (2 * Math.PI)) * 2 * Math.PI - userYaw) * Math.min(1, dt * 1.6);
  }
  const close = s.view === 'paws' || s.view === 'ears';
  const sway = close || now < lastDrag + 3000 ? 0 : Math.sin(now * 0.00035) * 0.07;
  scene.goal.yaw = v.yaw + sway;
  scene.goal.pitch = v.pitch;
  scene.goal.distance = v.distance * (close ? 1 : fit.back);
  scene.goal.target.set(
    v.target[0],
    v.target[1] * (close ? HEIGHT[s.size] : 1) + (close ? 0 : fit.up),
    v.target[2],
  );
  scene.mood.look = v.look;
  scene.mood.tiltGoal = now < hello ? 0.3 : 0;
  scene.mood.wag = now < hello + 900 || mode === 'peek' ? 1.5 : d.g >= 1 || d.worn ? 1.05 : 0.7;
  if (!applied || !eased) {
    eased = true;
    Object.assign(scene.pose, {
      yaw: scene.goal.yaw,
      pitch: v.pitch,
      distance: scene.goal.distance,
    });
    scene.pose.target.copy(scene.goal.target);
  }
  scene.spin = userYaw;
  scene.update(dt, 5);

  const box = frameBox(r);
  scene.frameTo(box, innerWidth, innerHeight);
  // On phones the booking controls scroll under the pinned dog, and at the end
  // of the page the dog stands behind the footer.
  const pinned =
    mode === 'book' &&
    innerWidth <= 900 &&
    getComputedStyle(best.parentElement!).position === 'sticky';
  const edge =
    mode === 'peek'
      ? peek.getBoundingClientRect().bottom
      : pinned
        ? best.parentElement!.getBoundingClientRect().bottom
        : 0;
  canvas!.style.clipPath = edge ? `inset(0 0 ${Math.max(0, innerHeight - edge)}px 0)` : '';
  const wantVignette = close ? 1 : 0;
  vignette =
    Math.abs(wantVignette - vignette) < 0.01
      ? wantVignette
      : mix(vignette, wantVignette, 1 - Math.exp(-dt * 7));
  feather(box);
  const t0 = performance.now();
  scene.render();
  heavyFrames = performance.now() - t0 > 120 ? heavyFrames + 1 : 0;
  if (heavyFrames >= 4) {
    easeOff(true);
    if (!scene) return false;
  }
  placeLeaders();
  // The dog breathes, so it keeps drawing for as long as it can be seen.
  return true;
}
let eased = false;
const HEIGHT: Record<Size, number> = { small: 0.82, medium: 1, large: 1.2 };

function feather(b: { left: number; top: number; width: number; height: number }) {
  if (!vignette) {
    if (canvas!.style.maskImage) canvas!.style.maskImage = '';
    return;
  }
  const out = `rgb(0 0 0 / ${(1 - vignette).toFixed(3)})`;
  const run = (start: number, size: number, edge: number) =>
    `${out} ${start}px, #000 ${start + edge}px, #000 ${start + size - edge}px, ${out} ${start + size}px`;
  const side = innerWidth < 700 ? 24 : 90;
  canvas!.style.maskImage = `linear-gradient(90deg, ${run(b.left, b.width, side)}), linear-gradient(${run(b.top, b.height, 60)})`;
  canvas!.style.maskComposite = 'intersect';
}

// Thin lines from each label to its part of the dog.
const SPOT: Record<string, string> = {
  bath: 'chest',
  dry: 'back',
  trim: 'side',
  nails: 'paw2',
  ears: 'ear',
  finish: 'tie',
};
function placeLeaders() {
  const show = mode === 'included' && innerWidth > 1040 && moved >= 1;
  leaders.style.opacity = show ? '1' : '0';
  if (!show) return;
  const pin = layersPin.getBoundingClientRect(),
    slot = slotOf('included').getBoundingClientRect();
  let html = '';
  for (const li of labels) {
    const q = scene!.spot(SPOT[li.dataset.stageOf!]);
    const x = q.x * innerWidth,
      y = q.y * innerHeight;
    const on = li.hasAttribute('data-active');
    if (x < slot.left + 40 || x > slot.right - 40 || y < slot.top + 20 || y > slot.bottom - 20)
      continue;
    const b = li.getBoundingClientRect(),
      left = li.dataset.side === 'left';
    const x0 = (left ? b.right + 12 : b.left - 12) - pin.left,
      y0 = b.top + 20 - pin.top,
      knee = x0 + (left ? 28 : -28);
    html += `<g${on ? ' class="on"' : ''}><path d="M${x0.toFixed(1)} ${y0.toFixed(1)}H${knee.toFixed(1)}L${(x - pin.left).toFixed(1)} ${(y - pin.top).toFixed(1)}"/><circle cx="${(x - pin.left).toFixed(1)}" cy="${(y - pin.top).toFixed(1)}" r="${on ? 5 : 3}"/></g>`;
  }
  leaders.innerHTML = html;
}

// ---- Start, stop, fall back --------------------------------------------------------
let workshop: ReturnType<(typeof import('./workshop'))['openWorkshop']> | undefined;
function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  leaders.style.opacity = '0';
  workshop?.close();
  scene?.dispose();
  scene = undefined;
  applied = undefined;
  eased = false;
  painted = '';
  mode = '';
  canvas?.remove();
  canvas = undefined;
  (Object.keys(shows) as Mode[]).forEach(still);
  dispatchEvent(new Event('dog-still'));
}
function resize() {
  if (!scene) return;
  scene.resize(innerWidth, innerHeight, level ? 1 : pixelRatio());
  loop.kick(400);
}
async function start() {
  if (scene || ready) return;
  if (reducedMotion.matches) {
    root.dataset.three = 'static';
    root.dataset.fallback = 'reduced-motion';
    return;
  }
  if (!webgl2()) return fallback('webgl-unavailable');
  try {
    const [{ createDogScene }, { openWorkshop }] = await Promise.all([
      import('./scene'),
      import('./workshop'),
      // The bandana is painted in the display face: wait for it.
      document.fonts.load('800 80px "Sour Gummy"').catch(() => undefined),
    ]);
    if (reducedMotion.matches) return;
    canvas = document.createElement('canvas');
    layer.append(canvas);
    workshop = openWorkshop();
    const best = pickAnchor(anchors, 0.05);
    const made = await createDogScene(canvas, {
      workshop,
      base: assets,
      mobile: phone.matches,
      bandana: accent,
      mat: cssVar('--mint') || '#a4dcc6',
      displayFont: '"Sour Gummy", "Wix Madefor Text", sans-serif',
      size: shows[(best?.dataset.anchor as Mode) ?? 'hero'].size,
    });
    scene = made;
    scene.resize(innerWidth, innerHeight, pixelRatio());
    canvas.dataset.shells = String(scene.shells);
    // Compile and upload before anyone is looking.
    await scene.prepare();
    if (scene !== made) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      // Our own fallback also drops the context; keep its reason.
      if (ready) fallback('context-lost');
    });
    heroNow = stage.heroAt();
    ready = true;
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    loop.kick(2000);
    setTimeout(() => void made.warm().catch(() => undefined), 1500);
  } catch (error) {
    console.warn(error);
    fallback('webgl-unavailable');
  }
}

new MutationObserver(() => loop.kick(300)).observe(nameNode, {
  childList: true,
  characterData: true,
  subtree: true,
});

// ---- Input ------------------------------------------------------------------------
addEventListener('scroll', () => loop.kick(700), { passive: true });
addEventListener('resize', resize);
const zones = [...document.querySelectorAll<HTMLElement>('[data-drag]')];
const drag = zones.map((zone) =>
  onDrag(zone, {
    ready: () => ready,
    start: () => {
      lastDrag = performance.now();
      loop.kick(800);
    },
    move: (dx) => {
      userYaw += dx * 0.009;
      velocity = dx * 0.003;
      lastDrag = performance.now();
      loop.kick(800);
    },
    end: () => loop.kick(1600),
    key: (direction) => {
      velocity = direction * 0.045;
      lastDrag = performance.now();
      loop.kick(1600);
    },
  }),
);
// A press that doesn't move is a tap on the dog: it tilts its head at you.
const greet = () => {
  hello = performance.now() + 1500;
  loop.kick(2600);
};
for (const zone of zones) {
  let press: { x: number; y: number } | undefined;
  zone.addEventListener('pointerdown', (e) => (press = { x: e.clientX, y: e.clientY }));
  zone.addEventListener('pointerup', (e) => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 9) greet();
    press = undefined;
  });
  zone.addEventListener('keydown', (e) => {
    if (e.target === zone && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      greet();
    }
  });
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    fallback('reduced-motion');
    root.dataset.three = 'static';
  } else void start();
});

// The still already shows the dog, so 3D (and its download) waits for the
// first scroll, touch, key or mouse move, or a few quiet seconds.
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
for (const type of WAKE) addEventListener(type, wake, { passive: true });
setTimeout(wake, 5000);
