// Runs the single WebGL canvas. The binder follows whichever [data-anchor] box
// is most in view, so HTML layout decides where the 3D goes. Nothing here
// hides content: posters and the flat binder stay in the page until 3D is
// live, and every control works without it. The loop, guards and input
// helpers are shared with the other 3D templates.
import type { Paperwork, Show, Source } from './scene';
import { helpSpecs, sectionSpecs } from './specs';
import {
  people,
  records,
  services,
  type PersonId,
  type RecordsId,
  type ServiceId,
} from '../../../../../../content/accounts-demo';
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

type Mode = 'hero' | 'what' | 'layers' | 'sort' | 'call';
export type FlowModel = {
  step: number;
  who: PersonId | '';
  help: ServiceId[];
  records: RecordsId | '';
};

const INK = '#1e2230';

const layer = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const heroTrack = document.querySelector<HTMLElement>('[data-hero-track]')!;
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.layers-pin')!;
const labels = [...document.querySelectorAll<HTMLElement>('[data-layer]')];
const dragZone = document.querySelector<HTMLElement>('[data-drag]')!;
const nameNode = document.querySelector<HTMLElement>('.brand [data-business]')!;

const model = {
  pull: '' as ServiceId | '',
  flow: { step: 1, who: '', help: [], records: '' } as FlowModel,
};
let flowSort = 0;
let sortAgainAt = 0;
let scene: Paperwork | undefined;
let canvas: HTMLCanvasElement | undefined;
// The hero and the call card keep a gentle idle movement going for a while
// after the last thing the visitor did, then the loop rests until the next input.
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

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow: () => fallback('low-frame-rate'),
});

const sourceOf = (id: RecordsId | ''): Source =>
  (records.find((r) => r.id === id)?.source as Source) ?? 'stack';
const papersFor = (id: RecordsId | '') => (!id ? 0 : id === 'nothing' ? 1 : 99);
const helpDividers = (help: ServiceId[]) =>
  services.filter((s) => help.includes(s.id)).map((s) => 'h-' + s.id);

// The page talks to the binder through this object. Every call is safe before
// 3D has loaded (or after it has fallen back): the model is kept regardless.
export const stage = {
  live: () => ready,
  setPull(id: ServiceId | '') {
    model.pull = id;
    kick(1600);
  },
  setFlow(next: FlowModel) {
    const before = model.flow;
    model.flow = { ...next, help: [...next.help] };
    // A new answer about your records: the pile turns into it, then sorts.
    if (next.records !== before.records) {
      flowSort = 0;
      sortAgainAt = next.records ? performance.now() + 450 : 0;
    }
    kick(2400);
  },
};

// What the current mode shows, from the page's state.
function apply(now: number) {
  if (!scene || !mode) return;
  const g = scene.goal;
  const f = model.flow;
  const who = people.find((p) => p.id === f.who);
  g.spine = who?.spine ?? INK;
  scene.setLabel(nameNode.textContent ?? '', who?.label ?? '');
  g.pull = '';
  g.active = -1;
  g.explode = 0;
  if (mode === 'hero') {
    const p = trackProgress(heroTrack);
    Object.assign(g, {
      source: 'storm',
      show: 99,
      dividers: sectionSpecs.map((s) => s.id),
      sort: clamp01((p - 0.06) / 0.6),
      close: p > 0.72,
    });
  } else if (mode === 'what') {
    const s = services.find((x) => x.id === model.pull);
    Object.assign(g, {
      source: 'storm',
      show: 99,
      dividers: sectionSpecs.map((x) => x.id),
      sort: 1,
      close: false,
      pull: !s ? '' : s.tab ? s.tab : '*',
    });
  } else if (mode === 'layers') {
    const p = trackProgress(layersTrack);
    explode = explodeAt(p);
    active = explode > 0.6 ? Math.min(4, Math.floor(((p - 0.3) / 0.4) * 5)) : -1;
    Object.assign(g, {
      source: 'storm',
      show: 99,
      dividers: sectionSpecs.map((x) => x.id),
      sort: 1,
      close: p < 0.03 || p > 0.9,
      explode,
      active,
    });
  } else {
    if (sortAgainAt && now > sortAgainAt && scene.look.sort < 0.03) {
      sortAgainAt = 0;
      flowSort = 1;
    }
    const flowView = mode === 'sort';
    const closed = !flowView || f.step === 1 || f.step === 4;
    Object.assign(g, {
      source: f.records ? sourceOf(f.records) : 'stack',
      show: papersFor(f.records),
      dividers: f.help.length ? helpDividers(f.help) : flowView ? [] : sectionSpecs.map((x) => x.id),
      sort: f.records ? flowSort : 1,
      close: closed,
    });
  }
}
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Facing the tabs (open) or the spine label (closed).
const OPEN_SPIN = -0.45,
  SPINE_SPIN = 1.02;
function target(now: number) {
  const best = pickAnchor(anchors);
  const next = (best?.dataset.anchor as Mode) || '';
  if (next && next !== mode) {
    mode = next;
    kick(1600);
  }
  apply(now);
  const goal = { ...scene!.pose, visible: best ? 1 : 0 };
  if (!best || !mode) return goal;
  const r = best.getBoundingClientRect();
  const c = smooth(scene!.look.close);
  let show: Show = 'open',
    spin = OPEN_SPIN,
    tilt = 0.6,
    share = 0.96;
  if (mode === 'hero') {
    // From the storm to the closed binder, turning to show its spine.
    const storm = scene!.bounds('storm'),
      shut = scene!.bounds('closed');
    const b = Object.fromEntries(
      Object.keys(storm).map((k) => [
        k,
        mix(storm[k as keyof typeof storm], shut[k as keyof typeof shut], c),
      ]),
    ) as typeof storm;
    spin = mix(OPEN_SPIN, SPINE_SPIN, c);
    tilt = mix(0.6, 0.44, c);
    const fit = scene!.fit(b, r.width, r.height, tilt, spin, mix(0.98, 0.8, c));
    return place(goal, r, fit, now, spin, tilt, true);
  }
  if (mode === 'what') show = 'tabs';
  else if (mode === 'layers') {
    show = 'layers';
    tilt = 0.5;
    spin = -0.38;
    share = 0.92;
  } else if (mode === 'sort' || mode === 'call') {
    const closed = mode === 'call' || model.flow.step === 1 || model.flow.step === 4;
    show = closed ? 'closed' : 'flow';
    spin = closed ? SPINE_SPIN : OPEN_SPIN;
    tilt = closed ? 0.44 : 0.62;
    share = closed ? 0.78 : 0.97;
  }
  const fit = scene!.fit(scene!.bounds(show), r.width, r.height, tilt, spin, share);
  return place(goal, r, fit, now, spin, tilt, mode === 'call');
}
const smooth = (t: number) => t * t * (3 - 2 * t);
function place(
  goal: ReturnType<typeof Object.assign>,
  r: DOMRect,
  fit: { scale: number; x: number; y: number },
  now: number,
  spin: number,
  tilt: number,
  idleSway: boolean,
) {
  goal.scale = fit.scale;
  goal.x = r.left + r.width / 2 - innerWidth / 2 + fit.x;
  goal.y = innerHeight / 2 - (r.top + r.height / 2) + fit.y;
  goal.tilt = tilt;
  // Drag spin with inertia; drifts back to face front after a pause.
  if (!drag.dragging()) {
    userSpin += spinVelocity;
    spinVelocity *= 0.92;
    if (now - lastDrag > 2600)
      userSpin += (Math.round(userSpin / (2 * Math.PI)) * 2 * Math.PI - userSpin) * 0.04;
  }
  const idle = mode === 'hero' || idleSway ? Math.sin(now * 0.00035) * 0.18 : 0;
  goal.spin = spin + idle + (mode === 'hero' ? userSpin : 0);
  return goal;
}

// Section labels sit in a column beside the binder, never over it, each with
// a leader line back to its tab.
const LABEL_GAP = 92;
function placeLabels() {
  if (!scene) return;
  const inLayers = mode === 'layers';
  const wide = innerWidth > 1060;
  const points = wide && inLayers ? scene.layerPoints() : [];
  const pin = layersPin.getBoundingClientRect();
  const column = points.length ? Math.max(...points.map((p) => p.x)) + 56 : 0;
  const ys = points.map((p) => p.y);
  for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + LABEL_GAP);
  const shift = points.length
    ? (points.reduce((a, p) => a + p.y, 0) - ys.reduce((a, y) => a + y, 0)) / points.length
    : 0;
  labels.forEach((li, i) => {
    li.style.setProperty('--o', String(inLayers ? explode : 0));
    li.toggleAttribute('data-active', inLayers && active === i);
    const point = points[i];
    if (!point) {
      for (const v of ['--x', '--y', '--dx', '--dy', '--len', '--angle'])
        li.style.removeProperty(v);
      return;
    }
    const y = ys[i] + shift;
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
  const moving = scene!.update(dt, goal, mode === 'layers' ? 16 : 8);
  const t0 = performance.now();
  scene!.render();
  heavyFrames = performance.now() - t0 > 100 ? heavyFrames + 1 : 0;
  if (heavyFrames >= 3) {
    fallback('slow-rendering');
    return false;
  }
  placeLabels();
  const idle = (mode === 'hero' || mode === 'call') && goal.visible > 0 && now - lastActive < IDLE_MS;
  return (
    moving ||
    idle ||
    sortAgainAt > 0 ||
    (scene!.restless() && goal.visible > 0 && now - lastActive < IDLE_MS * 2) ||
    drag.dragging() ||
    Math.abs(spinVelocity) > 0.001
  );
}

function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  labels.forEach((li) => li.removeAttribute('style'));
  scene?.dispose();
  scene = undefined;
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
    // The spine label and tabs use the page's fonts; wait so they are set in them.
    await Promise.all([
      document.fonts.load('120px "Young Serif"'),
      document.fonts.load('700 70px "Atkinson Hyperlegible Next"'),
      document.fonts.load('700 46px "Courier Prime"'),
    ]).catch(() => undefined);
    canvas = document.createElement('canvas');
    layer.append(canvas);
    scene = new lib.Paperwork(canvas, {
      mobile: phone.matches,
      font: '"Young Serif", Georgia, serif',
      name: nameNode.textContent ?? '',
      sections: sectionSpecs,
      helps: helpSpecs,
    });
    scene.setLabelFont('"Atkinson Hyperlegible Next", Arial, sans-serif');
    scene.resize(innerWidth, innerHeight, pixelRatio());
    // Start where the page already is, without animating in from nothing.
    const now = performance.now();
    const first = target(now);
    const g = scene.goal;
    Object.assign(scene.look, { sort: g.sort, explode: g.explode, close: g.close ? 1 : 0 });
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
  } catch {
    fallback('webgl-unavailable');
  }
}

// The spine label follows the business name (preview link or name dialog).
new MutationObserver(() => kick(300)).observe(nameNode, {
  childList: true,
  characterData: true,
  subtree: true,
});

// Input
addEventListener('scroll', () => kick(700), { passive: true });
addEventListener('resize', resize);
const drag = onDrag(dragZone, {
  ready: () => ready,
  start: () => {
    lastDrag = performance.now();
    kick(800);
  },
  move: (dx) => {
    userSpin += dx * 0.01;
    spinVelocity = dx * 0.005;
    lastDrag = performance.now();
    kick(800);
  },
  end: () => kick(1600),
  key: (direction) => {
    spinVelocity = direction * 0.05;
    lastDrag = performance.now();
    kick(1600);
  },
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    fallback('reduced-motion');
    root.dataset.three = 'static';
  } else void start();
});
// The poster already shows the storm, so 3D (and its download) waits for the
// visitor's first scroll, touch, key or mouse move, or six seconds.
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
for (const type of WAKE) addEventListener(type, wake, { passive: true });
setTimeout(wake, 6000);
