// Runs the single WebGL canvas. The blocks follow whichever [data-anchor] box
// is most in view, so HTML layout decides where the 3D goes. Nothing here
// hides content: the posters stay in the page until 3D is live, and every
// control works without it. The loop, guards and input helpers are shared
// with the other 3D templates.
import type { BlocksScene, Layout, Pose, Shape } from './scene';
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

type Mode = 'hero' | 'help' | 'work' | 'sort' | 'book';
export type StageId = 'started' | 'growing' | 'stuck' | 'change';
export type FlowState = {
  stage: StageId | '';
  chosen: Shape[];
  show: boolean;
  done: boolean;
};

const layer = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const workTrack = document.querySelector<HTMLElement>('[data-work]')!;
const workPin = workTrack.querySelector<HTMLElement>('.work-pin')!;
const labels = [...document.querySelectorAll<HTMLElement>('[data-stage-label]')];
const dragZone = document.querySelector<HTMLElement>('[data-drag]')!;
const hero = document.querySelector<HTMLElement>('[data-capture="hero"]')!;

const model = {
  help: '' as Shape | '',
  flow: { stage: '', chosen: [], show: false, done: false } as FlowState,
};
let scene: BlocksScene | undefined;
let lib: typeof import('./scene') | undefined;
let THREE: { Vector3: typeof import('three').Vector3 } | undefined;
let canvas: HTMLCanvasElement | undefined;
let ready = false,
  mode: Mode | '' = '',
  layoutKey = '',
  userSpin = 0,
  spinVelocity = 0,
  lastDrag = 0,
  explode = 0,
  loosened = false,
  framed: Record<Shape, Pose> | Record<Shape, Pose>[] | undefined;

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow: () => fallback('low-frame-rate'),
});
const kick = loop.kick;

// The page talks to the blocks through this object. Every call is safe before
// 3D has loaded (or after it has fallen back): the model is kept regardless.
export const stage = {
  live: () => ready,
  setHelp(shape: Shape | '') {
    model.help = shape;
    if (mode === 'help') apply(true);
  },
  setFlow(next: FlowState) {
    model.flow = { ...next, chosen: [...next.chosen] };
    if (mode === 'sort' || mode === 'book') apply(true);
  },
};

// The resting pile with every block raised: "How we help" frames both, so a
// lifted block always has room and the view never zooms.
const liftedPile = (l: typeof import('./scene')) =>
  Object.fromEntries(
    l.SHAPES.map((s) => [s, { p: l.piles.hero[s].p.clone().setY(l.piles.hero[s].p.y + 1.25), q: l.piles.hero[s].q }]),
  ) as Record<Shape, Pose>;
const lift = (p: Pose, up: number, upright: Pose): Pose => ({
  p: p.p.clone().setY(p.p.y + up),
  q: upright.q.clone(),
});

// What each mode shows, from the page's state.
function layoutFor(m: Mode): { key: string; layout: Layout } {
  const { piles, stackLayout, explodedLayout, withoutSupport, SHAPES } = lib!;
  const { Vector3 } = THREE!;
  const stack = stackLayout();
  const make = (poses: Record<Shape, Pose>, look: (s: Shape) => { glow?: number; dim?: number } = () => ({})) =>
    Object.fromEntries(SHAPES.map((s) => [s, { pose: poses[s], ...look(s) }])) as Layout;
  if (m === 'hero') {
    if (!loosened) return { key: 'hero', layout: make(piles.hero) };
    // Scrolling on loosens the pile a little: a hint of what is coming.
    const nudged = {} as Record<Shape, Pose>;
    for (const s of SHAPES)
      nudged[s] = {
        p: piles.hero[s].p.clone().lerp(stack[s].p.clone().setY(piles.hero[s].p.y), 0.16),
        q: piles.hero[s].q.clone().slerp(stack[s].q, 0.12),
      };
    return { key: 'hero-loose', layout: make(nudged) };
  }
  if (m === 'help') {
    const h = model.help;
    if (!h) return { key: 'help', layout: make(piles.hero) };
    const base = withoutSupport(piles.hero, [h]);
    const poses = { ...base, [h]: lift(piles.hero[h], h === 'cone' ? 1.25 : 1.05, stack[h]) };
    return { key: 'help-' + h, layout: make(poses, (s) => (s === h ? { glow: 1 } : { dim: 0.45 })) };
  }
  if (m === 'work') return { key: 'work', layout: make(explodedLayout(explode)) };
  if (m === 'book' || model.flow.done) return { key: 'stack', layout: make(stack) };
  // Sort it out
  const { stage: st, chosen, show } = model.flow;
  if (!chosen.length) {
    const pile = st === 'started' || st === 'growing' || st === 'change' ? piles[st] : piles.hero;
    return { key: 'stage-' + (st || 'none'), layout: make(pile) };
  }
  const base = withoutSupport(piles.hero, chosen);
  const poses = { ...base };
  if (show) {
    // The rest of the pile slides back and left; the chosen blocks settle into
    // their own small stack in front of it.
    for (const s of SHAPES)
      if (!chosen.includes(s))
        poses[s] = { p: base[s].p.clone().add(new Vector3(-1, 0, -1)), q: base[s].q.clone() };
    const mini = stackLayout(chosen, 2.1);
    for (const s of chosen) {
      poses[s] = mini[s];
      poses[s].p.z += 0.5;
    }
  } else for (const s of chosen) poses[s] = lift(piles.hero[s], 1.1, stack[s]);
  return {
    key: `chosen-${chosen.join('.')}-${show}`,
    layout: make(poses, (s) => (chosen.includes(s) ? { glow: 1 } : { dim: 0.5 })),
  };
}

function apply(animate: boolean) {
  if (!scene || !lib || !mode) return;
  const { key, layout } = layoutFor(mode);
  if (key === layoutKey && mode !== 'work') return;
  const first = !layoutKey;
  layoutKey = key;
  // The poses to frame. Scroll-driven "How we work" frames the fully opened
  // stack, so its size holds while it opens.
  // "How we help" frames the resting pile, leaving room above for a lifted block.
  // Sorting keeps the resting pile in frame too, so lifting a block or
  // changing the stage moves the view gently instead of jumping in and out.
  const current = Object.fromEntries(
    Object.entries(layout).map(([s, t]) => [s, t.pose]),
  ) as Record<Shape, Pose>;
  framed =
    mode === 'work'
      ? lib.explodedLayout(1)
      : mode === 'help'
        ? [lib.piles.hero, liftedPile(lib)]
        : mode === 'sort' && !model.flow.show && !model.flow.done
          ? [current, lib.piles.hero]
          : current;
  scene.setLayout(layout, mode === 'sort' ? 0.06 : 0.05, first || !animate);
  kick(1800);
}

const TILT = 0.3;
function target(now: number) {
  const best = pickAnchor(anchors);
  const next = (best?.dataset.anchor as Mode) || '';
  if (next && next !== mode) {
    mode = next;
    if (mode === 'work') layoutKey = '';
    apply(true);
  }
  const goal = { ...scene!.pose, visible: best ? 1 : 0 };
  if (!best || !mode) return goal;
  // Hero: scrolling down loosens the pile a little.
  if (mode === 'hero') {
    const loose = hero.getBoundingClientRect().top < -innerHeight * 0.12;
    if (loose !== loosened) {
      loosened = loose;
      apply(true);
    }
  }
  if (mode === 'work') {
    explode = explodeAt(trackProgress(workTrack));
    if (scene!.settled()) scene!.setLayout(layoutFor('work').layout, 0, true);
  }
  const r = best.getBoundingClientRect();
  const face: Record<Mode, number> = { hero: 0, help: 0.1, work: -0.35, sort: -0.12, book: -0.3 };
  const share = mode === 'work' ? 0.9 : mode === 'help' ? 0.96 : 0.96;
  const f = scene!.fit(framed!, r.width, r.height, TILT, face[mode], share, false);
  goal.scale = f.scale;
  goal.x = r.left + r.width / 2 - innerWidth / 2 + f.x;
  goal.y = innerHeight / 2 - (r.top + r.height / 2) + f.y;
  goal.tilt = TILT;
  // Drag spin with inertia; drifts back to face front after a pause.
  if (!drag.dragging()) {
    userSpin += spinVelocity;
    spinVelocity *= 0.92;
    if (now - lastDrag > 2600)
      userSpin += (Math.round(userSpin / (2 * Math.PI)) * 2 * Math.PI - userSpin) * 0.04;
  }
  const idle = mode === 'hero' ? Math.sin(now * 0.00045) * 0.28 : 0;
  goal.spin = (mode === 'hero' ? userSpin : 0) + idle + face[mode];
  return goal;
}

// "How we work" labels sit beside the gaps of the opened stack, never over it.
function placeLabels() {
  if (!scene) return;
  const inWork = mode === 'work';
  // Floating labels only on the wide layout; narrower screens show a list.
  const wide = innerWidth > 1060;
  const active = Math.min(3, Math.floor(trackProgress(workTrack) * 4.4 - 0.4));
  // Labels only move while the stack is on screen; elsewhere they keep their
  // last place and fade out with the stack.
  const points = wide && inWork ? scene.gapPoints() : [];
  const pin = workPin.getBoundingClientRect();
  labels.forEach((li, i) => {
    li.style.setProperty('--o', String(inWork ? explode : 0));
    li.toggleAttribute('data-active', inWork && explode > 0.6 && i === active);
    if (!wide) {
      li.style.removeProperty('--x');
      li.style.removeProperty('--y');
      return;
    }
    const point = points[i];
    if (!point) return;
    li.style.setProperty('--x', Math.round(point.x - pin.left + 24) + 'px');
    li.style.setProperty('--y', Math.round(point.y - pin.top - 14) + 'px');
  });
}

function tick(now: number, dt: number) {
  const goal = target(now);
  const moving = scene!.update(dt, goal, mode === 'work' ? 18 : 8);
  scene!.render();
  placeLabels();
  const idle = mode === 'hero' && goal.visible > 0;
  return moving || idle || drag.dragging() || Math.abs(spinVelocity) > 0.001;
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
    lib = await import('./scene');
    THREE = { Vector3: lib.Vector3 };
    if (reducedMotion.matches) return;
    // The fixed area colours live on <body>; --paper comes from the stylesheet.
    const style = getComputedStyle(document.body);
    const colour = (name: string) => style.getPropertyValue(name).trim();
    canvas = document.createElement('canvas');
    layer.append(canvas);
    scene = await lib.createBlocksScene(canvas, {
      mobile: phone.matches,
      paper: colour('--paper') || '#f1eadc',
      colours: {
        slab: colour('--cash') || '#d0921f',
        cube: colour('--ops') || '#2c7173',
        arch: colour('--people') || '#5e7d3c',
        drum: colour('--sales') || '#b5452c',
        cone: colour('--direction') || '#6e3f72',
      },
    });
    scene.resize(innerWidth, innerHeight, pixelRatio());
    const first = target(performance.now());
    Object.assign(scene.pose, first, { visible: 0 });
    if (!mode) {
      mode = 'hero';
      apply(false);
    }
    await scene.prepare();
    if (!scene) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fallback('context-lost');
    });
    ready = true;
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    kick(4200);
  } catch {
    fallback('webgl-unavailable');
  }
}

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
startWhenIdle(() => void start(), 900);
