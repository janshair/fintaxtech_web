// Runs the single WebGL canvas. The garden plot follows whichever
// [data-anchor] box is most in view, so HTML layout decides where the 3D goes.
// Nothing here hides content: posters stay in the page until 3D is live, and
// every control works without it. The loop, guards and input helpers are
// shared with the other 3D templates.
import type { FeatureId, Garden, PartId, Season } from './scene';
import type { DeckTone, FenceStyle, Mood, PatioTone } from '../../../../../../content/garden-demo';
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

type Mode = 'hero' | 'services' | 'layers' | 'garden' | 'visit';
export type FlowModel = {
  help: ('tidy' | 'new')[];
  size: number;
  parts: Record<PartId, number>;
  features: FeatureId[];
  patio: PatioTone;
  deck: DeckTone;
  fence: FenceStyle;
  mood: Mood;
};

const layer = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.layers-pin')!;
const labels = [...document.querySelectorAll<HTMLElement>('[data-layer]')];
const dragZone = document.querySelector<HTMLElement>('[data-drag]')!;
const nameNode = document.querySelector<HTMLElement>('.brand [data-business]')!;

const allParts = (v: number) =>
  ({ lawn: v, hedge: v, weeds: v, borders: v, leaves: v, fence: v }) as Record<PartId, number>;
const model = {
  heroTidy: 0,
  spot: '',
  demo: '' as FeatureId | '',
  season: 'summer' as Season,
  flow: {
    help: [],
    size: 1,
    parts: allParts(1),
    features: [],
    patio: 'sandstone',
    deck: 'natural',
    fence: 'closeboard',
    mood: 'cottage',
  } as FlowModel,
};
let scene: Garden | undefined;
let canvas: HTMLCanvasElement | undefined;
// The hero and the card keep a gentle idle turn going for a while after the
// last thing the visitor did, then the loop rests until the next input.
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
  explode = 0;

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow: () => fallback('low-frame-rate'),
});

// The page talks to the plot through this object. Every call is safe before
// 3D has loaded (or after it has fallen back): the model is kept regardless.
export const stage = {
  live: () => ready,
  setHeroTidy(value: number) {
    model.heroTidy = value;
    apply();
  },
  setSpot(spot: string, demo: FeatureId | '') {
    model.spot = spot;
    model.demo = demo;
    apply();
  },
  setSeason(season: Season) {
    model.season = season;
    apply();
  },
  setFlow(next: FlowModel) {
    const before = model.flow;
    model.flow = {
      ...next,
      help: [...next.help],
      features: [...next.features],
      parts: { ...next.parts },
    };
    // A new colour or style rebuilds that feature, so the change is seen.
    if (scene) {
      if (next.patio !== before.patio) scene.replay('patio');
      if (next.deck !== before.deck) scene.replay('decking');
      if (next.fence !== before.fence) scene.replay('fencing');
      if (next.mood !== before.mood) scene.replay('planting');
    }
    apply();
  },
};

// What the current mode shows, from the page's state.
function apply() {
  if (!scene || !mode) return;
  const g = scene.goal;
  const ch = scene.choices;
  ch.season = model.season;
  ch.show = mode === 'layers' ? 'layers' : 'plot';
  const flowView = mode === 'garden' || mode === 'visit';
  const f = model.flow;
  const features = Object.fromEntries(
    (['lawn', 'patio', 'decking', 'fencing', 'planting', 'path', 'raised'] as FeatureId[]).map(
      (id) => [
        id,
        flowView
          ? f.help.includes('new') && f.features.includes(id)
            ? 1
            : 0
          : mode === 'services' && model.demo === id
            ? 1
            : 0,
      ],
    ),
  ) as Record<FeatureId, number>;
  Object.assign(ch, { patio: f.patio, deck: f.deck, fence: f.fence, mood: f.mood });
  if (flowView) {
    g.tidy = f.help.length ? 1 : 0;
    g.parts = f.help.includes('tidy') ? { ...f.parts, fence: 1 } : allParts(1);
    g.size = f.size;
  } else {
    g.tidy = mode === 'hero' ? model.heroTidy : 1;
    g.parts = allParts(1);
    g.size = 1;
  }
  g.features = features;
  ch.spot = mode === 'services' ? model.spot : '';
  g.highlight = ch.spot ? 1 : 0;
  kick(2200);
}

const TILT = 0.5;
const FACE: Record<Mode, number> = {
  hero: -0.62,
  services: -0.5,
  layers: -0.62,
  garden: -0.62,
  visit: -0.85,
};
function target(now: number) {
  const best = pickAnchor(anchors);
  const next = (best?.dataset.anchor as Mode) || '';
  if (next && next !== mode) {
    mode = next;
    apply();
  }
  const goal = { ...scene!.pose, visible: best ? 1 : 0 };
  if (!best || !mode) return goal;
  if (mode === 'layers') {
    explode = explodeAt(trackProgress(layersTrack));
    scene!.goal.explode = explode;
    scene!.choices.activeLayer =
      explode > 0.6 ? Math.min(4, Math.floor(((trackProgress(layersTrack) - 0.3) / 0.4) * 5)) : -1;
  }
  const r = best.getBoundingClientRect();
  const show = mode === 'layers' ? 'layers' : 'plot';
  // The flow frames the largest garden, so choosing a size visibly grows it.
  const size = mode === 'garden' || mode === 'visit' ? 1.16 : 1;
  const fit = scene!.fit(
    scene!.bounds(show, size),
    r.width,
    r.height,
    TILT,
    FACE[mode],
    mode === 'layers' ? 0.86 : 0.98,
  );
  goal.scale = fit.scale;
  goal.x = r.left + r.width / 2 - innerWidth / 2 + fit.x;
  goal.y = innerHeight / 2 - (r.top + r.height / 2) + fit.y;
  goal.tilt = mode === 'layers' ? 0.38 : TILT;
  // Drag spin with inertia; drifts back to face front after a pause.
  if (!drag.dragging()) {
    userSpin += spinVelocity;
    spinVelocity *= 0.92;
    if (now - lastDrag > 2600)
      userSpin += (Math.round(userSpin / (2 * Math.PI)) * 2 * Math.PI - userSpin) * 0.04;
  }
  const idle =
    mode === 'hero'
      ? Math.sin(now * 0.0004) * 0.22
      : mode === 'visit'
        ? Math.sin(now * 0.0003) * 0.3
        : 0;
  goal.spin = (mode === 'hero' ? userSpin : 0) + idle + FACE[mode];
  return goal;
}

// Layer labels sit in a column beside the model, never over it, each with a
// leader line back to its layer.
const LABEL_GAP = 84;
function placeLabels() {
  if (!scene) return;
  const inLayers = mode === 'layers';
  const wide = innerWidth > 1060;
  const points = wide && inLayers ? scene.layerPoints() : [];
  const pin = layersPin.getBoundingClientRect();
  const column = points.length ? Math.max(...points.map((p) => p.x)) + 56 : 0;
  // Spread the labels so they never overlap, centred on the layers.
  const ys = points.map((p) => p.y);
  for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + LABEL_GAP);
  const shift = points.length
    ? (points.reduce((a, p) => a + p.y, 0) - ys.reduce((a, y) => a + y, 0)) / points.length
    : 0;
  labels.forEach((li, i) => {
    li.style.setProperty('--o', String(inLayers ? explode : 0));
    li.toggleAttribute('data-active', inLayers && scene!.choices.activeLayer === i);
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
  const idle =
    (mode === 'hero' || mode === 'visit') && goal.visible > 0 && now - lastActive < IDLE_MS;
  return moving || idle || scene!.restless() || drag.dragging() || Math.abs(spinVelocity) > 0.001;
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
    // The gate sign uses the display face; wait for it so the name is set in it.
    await document.fonts.load('78px Caprasimo').catch(() => undefined);
    canvas = document.createElement('canvas');
    layer.append(canvas);
    scene = new lib.Garden(canvas, {
      mobile: phone.matches,
      font: 'Caprasimo, Georgia, serif',
      name: nameNode.textContent ?? '',
    });
    scene.resize(innerWidth, innerHeight, pixelRatio());
    if (!mode) mode = 'hero';
    apply();
    // Start where the page already is, without animating in from nothing.
    Object.assign(scene.look, structuredClone(scene.goal));
    const first = target(performance.now());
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

// The gate sign follows the business name (preview link or name dialog).
new MutationObserver(() => {
  scene?.drawSign(nameNode.textContent ?? '');
  kick(300);
}).observe(nameNode, { childList: true, characterData: true, subtree: true });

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
// The posters already show the opening state, so 3D (and its download) waits
// for the visitor's first scroll, touch, key or mouse move, or six seconds.
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
for (const type of WAKE) addEventListener(type, wake, { passive: true });
setTimeout(wake, 6000);
