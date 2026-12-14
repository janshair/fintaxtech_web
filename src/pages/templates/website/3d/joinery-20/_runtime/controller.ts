// Runs the single WebGL canvas. The piece follows whichever [data-anchor] box
// is most in view, so HTML layout decides where the 3D goes. Nothing here
// hides content: posters and line drawings stay in the page until 3D is live,
// and every control works without it. The loop, guards and input helpers are
// shared with the other 3D templates.
import type { Workshop, Pose } from './scene';
import type { Options, PieceId } from './pieces';
import type { Finish, Species } from './wood';
import type { V3 } from './boards';
import {
  createRenderLoop,
  explodeAt,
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

type Mode = 'hero' | 'work' | 'layers' | 'make';
// What the page wants shown in each part of it.
export type Look = {
  piece: PieceId;
  options: Partial<Options>;
  species: Species;
  paint: string | null;
  finish: Finish;
  joints: boolean;
};
export type FlowModel = Look & { step: number };

const layer = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const heroTrack = document.querySelector<HTMLElement>('[data-hero-track]')!;
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.layers-pin')!;
const dragZones = [...document.querySelectorAll<HTMLElement>('[data-drag]')];
const nameNode = document.querySelector<HTMLElement>('.brand [data-business]')!;
const areaNode = document.querySelector<HTMLElement>('[data-area]')!;

const HERO: Look = {
  piece: 'table',
  options: { width: 180, height: 90, edge: 'square' },
  species: 'oak',
  paint: null,
  finish: 'oiled',
  joints: false,
};
const model = {
  work: 'table' as PieceId,
  workOptions: {} as Partial<Options>,
  flow: { ...HERO, step: 1 } as FlowModel,
  assemble: false,
};

let scene: Workshop | undefined;
let canvas: HTMLCanvasElement | undefined;
// The hero keeps a gentle idle sway for a while after the last input, then
// the loop rests until the next one.
const IDLE_MS = 9000;
let lastActive = 0;
const kick = (ms = 600) => {
  lastActive = performance.now();
  loop.kick(ms);
};
let ready = false,
  mode: Mode | '' = '',
  userSpin = 0,
  spinVelocity = 0,
  lastDrag = 0,
  explode = 0,
  active = -1;
// What is built right now, so a rebuild only happens when something changed.
let shown = '';
// The hero's close-up is drawn inside its box only.
let clip: DOMRect | undefined;

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow: () => fallback('low-frame-rate'),
});

// The page talks to the 3D through this object. Every call is safe before 3D
// has loaded (or after it has fallen back): the model is kept regardless.
export const stage = {
  live: () => ready,
  // Our work: a new piece, which puts itself together.
  setWork(id: PieceId, options: Partial<Options>, assemble = true) {
    model.work = id;
    model.workOptions = options;
    if (assemble) model.assemble = true;
    kick(2600);
  },
  setFlow(next: FlowModel, assemble = false) {
    model.flow = { ...next, options: { ...next.options } };
    if (assemble) model.assemble = true;
    kick(2400);
  },
  skipAssembly() {
    scene?.skipAssembly();
    kick(300);
  },
};

function lookFor(m: Mode): Look {
  if (m === 'hero') return HERO;
  if (m === 'make') return model.flow;
  return { ...HERO, piece: model.work, options: model.workOptions };
}
const key = (l: Look) => l.piece + JSON.stringify(l.options);

// Brings the scene in line with what the current mode wants.
function apply() {
  if (!scene || !mode) return;
  const want = lookFor(mode);
  const k = key(want);
  if (k !== shown) {
    const pieceChanged = !shown.startsWith(want.piece + '{');
    shown = k;
    scene.setPiece(want.piece, want.options, pieceChanged && model.assemble && !reducedMotion.matches);
    model.assemble = false;
  }
  void scene.setSpecies(want.species);
  scene.setPaint(want.paint);
  scene.setFinish(want.finish);
  scene.setMark(nameNode.textContent?.trim() ?? '', areaNode.textContent?.trim() ?? '');
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Fit = ReturnType<Workshop['fit']>;
function blend(a: Fit, b: Fit, t: number): Fit {
  return {
    scale: Math.exp(mix(Math.log(a.scale), Math.log(b.scale), t)),
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    fx: mix(a.fx, b.fx, t),
    fy: mix(a.fy, b.fy, t),
    fz: mix(a.fz, b.fz, t),
    zoom: mix(a.zoom, b.zoom, t),
  };
}

// The hero's scroll: the whole table, then in close on one leg as it pulls
// off its tenon and slides home, then back out.
export function heroPhase(p: number) {
  const close = smooth(clamp01((p - 0.12) / 0.26)) * (1 - smooth(clamp01((p - 0.8) / 0.18)));
  const apart = smooth(clamp01((p - 0.22) / 0.18)) * (1 - Math.pow(clamp01((p - 0.48) / 0.22), 2.2));
  return { close, apart };
}

function target(now: number): Pose {
  const best = pickAnchor(anchors);
  const next = (best?.dataset.anchor as Mode) || '';
  if (next && next !== mode) {
    mode = next;
    kick(1600);
  }
  apply();
  const s = scene!;
  const goal: Pose = { ...s.pose, visible: best ? 1 : 0 };
  s.look.slide = 0;
  s.look.explode = 0;
  s.look.active = '';
  s.look.open = 0;
  s.look.joints = 0;
  if (!best || !mode) return goal;
  const r = best.getBoundingClientRect();
  let spin = -0.55,
    tilt = 0.16,
    share = 0.92,
    fit: Fit;
  clip = undefined;
  if (mode === 'hero') {
    const { close, apart } = heroPhase(trackProgress(heroTrack));
    if (close > 0.002) clip = r;
    s.look.slide = apart;
    s.look.joints = close * 0.6;
    const far = s.fit(s.bounds, r.width, r.height, tilt, spin, 0.94);
    const cb = s.closeup();
    if (cb && close > 0.001) {
      const cs = 0.38,
        ct = 0.24;
      const near = s.fit(cb, r.width, r.height, ct, cs, 0.86);
      fit = blend(far, near, close);
      spin = mix(spin, cs, close);
      tilt = mix(tilt, ct, close);
    } else fit = far;
    return place(goal, r, fit, now, spin, tilt, close < 0.05);
  }
  if (mode === 'layers') {
    const p = trackProgress(layersTrack);
    explode = explodeAt(p);
    const n = labelList().length;
    active = explode > 0.6 ? Math.min(n - 1, Math.floor(((p - 0.3) / 0.4) * n)) : -1;
    s.look.explode = explode;
    s.look.joints = explode;
    s.look.active = active >= 0 ? (labelList()[active].dataset.layer as never) : '';
    spin = -0.62;
    tilt = 0.3;
    fit = s.fit(s.whole, r.width, r.height, tilt, spin, 0.86);
    return place(goal, r, fit, now, spin, tilt, false);
  }
  if (mode === 'make') {
    const f = model.flow;
    s.look.joints = f.joints ? 1 : 0;
    s.look.explode = f.joints ? 0.28 : 0;
    spin = f.step === 3 ? -0.28 : -0.55;
    tilt = f.step === 3 ? 0.1 : 0.16;
    share = phone.matches ? 0.98 : 0.92;
    fit = s.fit(f.joints ? blendBounds(s.bounds, s.whole, 0.3) : s.bounds, r.width, r.height, tilt, spin, share);
    return place(goal, r, fit, now, spin, tilt, false);
  }
  fit = s.fit(s.bounds, r.width, r.height, tilt, spin, share);
  return place(goal, r, fit, now, spin, tilt, true);
}
const blendBounds = (a: [V3, V3], b: [V3, V3], t: number): [V3, V3] =>
  [0, 1].map((i) => a[i].map((v, k) => mix(v, b[i][k], t))) as [V3, V3];

function place(goal: Pose, r: DOMRect, fit: Fit, now: number, spin: number, tilt: number, sway: boolean) {
  Object.assign(goal, fit);
  goal.x = r.left + r.width / 2 - innerWidth / 2 + fit.x;
  goal.y = innerHeight / 2 - (r.top + r.height / 2) + fit.y;
  goal.tilt = tilt;
  // Drag spin with inertia; drifts back to face front after a pause.
  if (!drag.some((d) => d.dragging())) {
    userSpin += spinVelocity;
    spinVelocity *= 0.92;
    if (now - lastDrag > 2600)
      userSpin += (Math.round(userSpin / (2 * Math.PI)) * 2 * Math.PI - userSpin) * 0.04;
  }
  const idle = sway ? Math.sin(now * 0.00032) * 0.16 : 0;
  goal.spin = spin + idle + (mode === 'layers' ? 0 : userSpin);
  return goal;
}

// Exploded view labels sit in a column to the right of the piece's box, never
// over the piece, each with a leader line back to its part.
const labelList = () => [...layersPin.querySelectorAll<HTMLElement>('[data-layer]')];
const layersSlot = layersPin.querySelector<HTMLElement>('[data-anchor="layers"]')!;
const LABEL_GAP = 14;
const LABEL_CLEAR = 28;
type P = { x: number; y: number };
// Whether the line from (x, ya) to a crosses the line from (x, yb) to b.
function crosses(x: number, ya: number, a: P, yb: number, b: P) {
  const side = (p: P, q: P, r: P) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  const a0 = { x, y: ya },
    b0 = { x, y: yb };
  return side(a0, a, b0) !== side(a0, a, b) && side(b0, b, a0) !== side(b0, b, a);
}
function placeLabels() {
  if (!scene) return;
  const labels = labelList();
  const inLayers = mode === 'layers';
  const wide = innerWidth > 1060;
  const points = wide && inLayers ? scene.layerPoints(labels.map((l) => l.dataset.layer!)) : [];
  const pin = layersPin.getBoundingClientRect();
  const column = layersSlot.getBoundingClientRect().right + LABEL_CLEAR;
  const room = pin.right - parseFloat(getComputedStyle(layersPin).paddingRight) - column;
  layersPin.style.setProperty('--label-w', Math.round(Math.min(300, room)) + 'px');
  // Labels go down the column in the order their parts sit on screen, top
  // first; each clears the one above it. Each line then finds a spot on its
  // own part, level with its label. If two neighbouring lines still cross,
  // the two labels swap places.
  const ids = labels.map((l) => l.dataset.layer!);
  const order = points.map((_, i) => i).filter((i) => points[i]);
  order.sort((a, b) => points[a]!.y - points[b]!.y);
  const layout = () => {
    const ys: number[] = points.map(() => 0);
    let last = -Infinity;
    let lastHeight = 0;
    for (const i of order) {
      ys[i] = Math.max(points[i]!.y, last + lastHeight + LABEL_GAP);
      last = ys[i];
      lastHeight = labels[i].offsetHeight;
    }
    const shift = order.length
      ? (order.reduce((a, i) => a + points[i]!.y - ys[i], 0)) / order.length
      : 0;
    return ys.map((y) => y + shift);
  };
  let ys = layout();
  let anchors = order.length ? scene.layerAnchors(ids, ys, column) : [];
  for (let pass = 0; pass < 3 && order.length; pass++) {
    const k = order.findIndex((i, n) => {
      const j = order[n + 1];
      return j !== undefined && anchors[i] && anchors[j] && crosses(column, ys[i], anchors[i]!, ys[j], anchors[j]!);
    });
    if (k < 0) break;
    [order[k], order[k + 1]] = [order[k + 1], order[k]];
    ys = layout();
    anchors = scene.layerAnchors(ids, ys, column);
  }
  labels.forEach((li, i) => {
    const point = points[i] && anchors[i];
    li.style.setProperty('--o', String(inLayers && (point || !wide) ? explode : 0));
    li.toggleAttribute('data-active', inLayers && active === i);
    if (!point) {
      for (const v of ['--x', '--y', '--dx', '--dy', '--len', '--angle']) li.style.removeProperty(v);
      return;
    }
    const y = ys[i];
    const dx = point.x - column,
      dy = point.y - y;
    li.style.setProperty('--x', Math.round(column - pin.left) + 'px');
    li.style.setProperty('--y', Math.round(y - pin.top) + 'px');
    li.style.setProperty('--dx', Math.round(dx) + 'px');
    li.style.setProperty('--dy', Math.round(dy) + 'px');
    li.style.setProperty('--len', Math.round(Math.hypot(dx, dy)) + 'px');
    li.style.setProperty('--angle', ((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1) + 'deg');
  });
}

// Frames that each take over 100 ms (a phone without real graphics support,
// or software rendering) mean the static pictures serve better: fall back.
let heavyFrames = 0;
function tick(now: number, dt: number) {
  const goal = target(now);
  const moving = scene!.update(dt, goal, mode === 'layers' ? 14 : 8);
  const t0 = performance.now();
  scene!.render(clip);
  heavyFrames = performance.now() - t0 > 100 ? heavyFrames + 1 : 0;
  if (heavyFrames >= 3) {
    fallback('slow-rendering');
    return false;
  }
  placeLabels();
  const idle = mode === 'hero' && goal.visible > 0 && now - lastActive < IDLE_MS;
  return (
    moving ||
    idle ||
    scene!.assembling() ||
    drag.some((d) => d.dragging()) ||
    Math.abs(spinVelocity) > 0.001
  );
}

function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  labelList().forEach((li) => li.removeAttribute('style'));
  scene?.dispose();
  scene = undefined;
  shown = '';
  canvas?.remove();
  canvas = undefined;
}

function resize() {
  if (!scene) return;
  scene.resize(innerWidth, innerHeight, pixelRatio());
  kick(400);
}

async function start() {
  if (scene || ready) return;
  if (reducedMotion.matches) {
    root.dataset.three = 'static';
    root.dataset.fallback = 'reduced-motion';
    return;
  }
  // A cheap check first; the renderer itself makes the only real context and
  // falls back below if the browser refuses it.
  if (!webgl2()) return fallback('webgl-unavailable');
  try {
    const lib = await import('./scene');
    if (reducedMotion.matches) return;
    // The maker's mark is set in the display face: wait for it.
    await document.fonts.load('800 80px Besley').catch(() => undefined);
    canvas = document.createElement('canvas');
    layer.append(canvas);
    const css = getComputedStyle(root);
    scene = new lib.Workshop(canvas, {
      mobile: phone.matches,
      base: document.querySelector<HTMLElement>('[data-assets]')!.dataset.assets!,
      accent: css.getPropertyValue('--accent').trim() || '#8c2a21',
      plinth: '#e8e0d2',
      ink: css.getPropertyValue('--brand').trim() || '#26231f',
      font: 'Besley, Georgia, serif',
    });
    scene.resize(innerWidth, innerHeight, pixelRatio());
    await scene.load('oak');
    if (!scene) return;
    // Start where the page already is, without animating in from nothing.
    const now = performance.now();
    const first = target(now);
    Object.assign(scene.pose, first, { visible: 0 });
    await scene.prepare();
    if (!scene) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      // Our own fallback also drops the context; keep its reason.
      if (ready) fallback('context-lost');
    });
    ready = true;
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    kick(4200);
  } catch (error) {
    console.warn(error);
    fallback('webgl-unavailable');
  }
}

// The maker's mark follows the business name and area.
for (const node of [nameNode, areaNode])
  new MutationObserver(() => kick(300)).observe(node, { childList: true, characterData: true, subtree: true });

// Input
addEventListener('scroll', () => kick(700), { passive: true });
addEventListener('resize', resize);
const drag = dragZones.map((zone) =>
  onDrag(zone, {
    ready: () => ready,
    start: () => {
      lastDrag = performance.now();
      kick(800);
    },
    move: (dx) => {
      userSpin += dx * 0.01;
      spinVelocity = dx * 0.004;
      lastDrag = performance.now();
      kick(800);
    },
    end: () => kick(1600),
    key: (direction) => {
      spinVelocity = direction * 0.05;
      lastDrag = performance.now();
      kick(1600);
    },
  }),
);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    fallback('reduced-motion');
    root.dataset.three = 'static';
  } else void start();
});
// The poster already shows the table, so 3D (and its download) waits for the
// visitor's first scroll, touch, key or mouse move, or six seconds.
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
for (const type of WAKE) addEventListener(type, wake, { passive: true });
setTimeout(wake, 6000);

