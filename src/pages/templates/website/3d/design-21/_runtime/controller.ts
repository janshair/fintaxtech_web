// Runs the single WebGL canvas. The block follows whichever [data-anchor] box
// is most in view, so HTML layout decides where the 3D goes. Nothing here
// hides content: the flat faces and posters stay in the page until 3D is live.
// The loop, guards and input helpers are shared with the other 3D templates.
import type { BlockScene } from './scene';
import type { FaceId } from './paint';
import type { Studio } from './studio';
import {
  createRenderLoop,
  explodeAt,
  onDrag,
  onScrollVelocity,
  phone,
  pickAnchor,
  pixelRatio,
  reducedMotion,
  root,
  startWhenIdle,
  trackProgress,
  webgl2,
} from '../../../../../../lib/three-template/runtime';

type Mode = 'hero' | 'services' | 'layers' | 'shape';
const layout = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.layers-pin')!;
const labels = [...document.querySelectorAll<HTMLElement>('[data-layer]')];
const leaders = document.querySelector<SVGSVGElement>('[data-leaders]')!;
const dragZones = [...document.querySelectorAll<HTMLElement>('[data-drag]')];

// Which panel each layer label points at (scene.faceSlots order: video, type,
// sign, pack, logo, palette). -1 is the core: the idea. Idea, mark and type
// sit on the left of the open block; colour, motion and use on the right.
const layerPanel = [-1, 4, 1, 5, 0, 3];

let scene: BlockScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let studio: Studio;
let ready = false,
  mode: Mode | '' = '',
  userSpin = 0,
  spinVelocity = 0,
  lastDrag = 0,
  explode = 0,
  activeLayer = -1,
  // The hero starts on the logo face and turns slowly towards the video.
  heroStart = 0;
const wantFace: Record<Exclude<Mode, 'hero' | 'layers'>, FaceId> = {
  services: 'logo',
  shape: 'logo',
};
const listeners = {
  video: (_v: number) => {},
  layer: (_i: number) => {},
  mode: (_m: string) => {},
};

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow: () => fallback('low-frame-rate'),
});
const kick = loop.kick;

let faceQuaternion: typeof import('./scene').faceQuaternion | undefined;
function aim() {
  if (!scene || !faceQuaternion) return;
  if (mode === 'hero') scene.look.target = faceQuaternion('logo', -0.62, 0.3);
  else if (mode === 'layers') scene.look.target = faceQuaternion('logo', -0.55, 0.38);
  else if (mode) scene.look.target = faceQuaternion(wantFace[mode], -0.42, 0.26);
  scene.look.float = mode === 'hero' ? 1 : 0.5;
}

// The page talks to the block through this object. Every call is safe
// before 3D has loaded or after it has fallen back.
export const stage = {
  live: () => ready,
  turnTo(where: 'services' | 'shape', face: FaceId) {
    wantFace[where] = face;
    if (mode === where) {
      aim();
      scene?.nudge(0.03);
    }
    kick(1600);
  },
  refresh(faces: FaceId[]) {
    if (!scene) return;
    faces.forEach((f) => scene!.refresh(f));
    kick(faces.length === 1 && faces[0] === 'video' ? 120 : 400);
  },
  videoVisible: () => (scene && ready ? scene.faceVisibility('video') : 0),
  on(name: keyof typeof listeners, fn: (v: never) => void) {
    listeners[name] = fn as never;
  },
  mode: () => mode,
  setCore: (hex: string) => scene?.setCore(hex),
};

function target(now: number) {
  const best = pickAnchor(anchors);
  const next = (best?.dataset.anchor as Mode) || '';
  if (next && next !== mode) {
    mode = next;
    aim();
    listeners.mode(mode);
    kick(1400);
  }
  const pose = { x: 0, y: 0, scale: scene!.pose.scale, visible: best ? 1 : 0 };
  if (!best || !mode) return { pose, spin: userSpin };
  const r = best.getBoundingClientRect();
  if (mode === 'layers') {
    explode = explodeAt(trackProgress(layersTrack));
    scene!.look.explode = explode;
  } else {
    explode = 0;
    scene!.look.explode = 0;
  }
  const fill = mode === 'layers' ? 0.46 - 0.2 * explode : mode === 'hero' ? 0.5 : 0.52;
  const s = Math.min(r.width, r.height) * fill;
  pose.scale = s;
  pose.x = r.left + r.width / 2 - innerWidth / 2;
  pose.y = innerHeight / 2 - (r.top + r.height / 2) + s * 0.1;
  // Drag spin with inertia; drifts back to the chosen face after a pause.
  if (!drags.some((d) => d.dragging())) {
    userSpin += spinVelocity;
    spinVelocity *= 0.92;
    if (now - lastDrag > 2600 && mode !== 'hero')
      userSpin += (Math.round(userSpin / (2 * Math.PI)) * 2 * Math.PI - userSpin) * 0.05;
  }
  // The hero turns slowly by itself and a little more as you scroll.
  let spin = userSpin;
  // Read the scroll here, not in a scroll handler, so it is never stale.
  if (mode === 'hero') spin += (now - heroStart) * -0.00022 - scrollY * 0.0035;
  if (mode === 'layers') spin += -explode * 0.35;
  return { pose, spin };
}

function placeLabels() {
  if (!scene) return;
  const wide = innerWidth >= 900 && mode === 'layers' && explode > 0.02;
  const progress = trackProgress(layersTrack);
  const active =
    mode === 'layers' ? Math.min(5, Math.max(0, Math.floor(((progress - 0.12) / 0.66) * 6))) : -1;
  if (active !== activeLayer) {
    activeLayer = active;
    labels.forEach((li, i) => li.classList.toggle('is-active', i === active));
    listeners.layer(active);
  }
  if (!wide) {
    labels.forEach((li) => {
      li.style.removeProperty('--x');
      li.style.removeProperty('--y');
      li.style.removeProperty('--o');
    });
    if (leaders.childElementCount) leaders.innerHTML = '';
    return;
  }
  const pin = layersPin.getBoundingClientRect();
  const panels = scene.panelPoints();
  const core = scene.corePoint();
  const points = layerPanel.map((p) => (p < 0 ? core : panels[p]));
  // Two columns beside the block, in reading order: idea, mark and colour
  // on the left; type, motion and how it's used on the right. Each column is
  // centred on the block and joined to its layer by a leader line.
  const lines: string[] = [];
  const colW = Math.min(300, (pin.width - pin.width * 0.36) / 2 - 24);
  const mid = core.y - pin.top;
  for (const side of ['left', 'right'] as const) {
    // Within a column, top to bottom by where the layer is, so lines never cross.
    const ids = (side === 'left' ? [0, 1, 2] : [3, 4, 5]).sort((a, b) => points[a].y - points[b].y);
    const heights = ids.map((i) => labels[i].offsetHeight);
    const total = heights.reduce((a, b) => a + b, 0) + 28 * (ids.length - 1);
    let y = Math.max(8, mid - total / 2);
    ids.forEach((i, k) => {
      const li = labels[i];
      const pt = points[i];
      const x = side === 'left' ? 24 : pin.width - colW - 24;
      li.style.setProperty('--x', x + 'px');
      li.style.setProperty('--y', Math.round(y) + 'px');
      li.style.setProperty('--w', colW + 'px');
      li.style.setProperty('--o', String(explode));
      li.dataset.side = side;
      const lx = side === 'left' ? x + colW + 8 : x - 8;
      const ly = y + 14;
      const on = i === activeLayer ? 'on' : '';
      const px = (pt.x - pin.left).toFixed(1),
        py = (pt.y - pin.top).toFixed(1);
      lines.push(
        `<path d="M${lx.toFixed(1)} ${ly.toFixed(1)}H${(lx + (side === 'left' ? 16 : -16)).toFixed(1)}L${px} ${py}" class="${on}" style="opacity:${explode.toFixed(2)}"/><circle cx="${px}" cy="${py}" r="3.5" class="${on}" style="opacity:${explode.toFixed(2)}"/>`,
      );
      y += heights[k] + 28;
    });
  }
  leaders.setAttribute('viewBox', `0 0 ${pin.width.toFixed(0)} ${pin.height.toFixed(0)}`);
  leaders.innerHTML = lines.join('');
}

function tick(now: number, dt: number) {
  const { pose, spin } = target(now);
  const moving = scene!.update(dt, pose, spin, mode === 'layers' ? 16 : 7);
  scene!.render();
  placeLabels();
  listeners.video(stage.videoVisible());
  const hero = mode === 'hero' && pose.visible > 0;
  return moving || hero || drags.some((d) => d.dragging()) || Math.abs(spinVelocity) > 0.001;
}

function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = reason === 'reduced-motion' ? 'static' : 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  labels.forEach((li) => li.removeAttribute('style'));
  leaders.innerHTML = '';
  scene?.dispose();
  scene = undefined;
  canvas?.remove();
  canvas = undefined;
  listeners.mode('fallback');
}

function resize() {
  if (!scene) return;
  scene.resize(innerWidth, innerHeight, pixelRatio());
  kick(400);
}

async function start() {
  if (scene || ready) return;
  if (reducedMotion.matches) return fallback('reduced-motion');
  // A cheap check first; the renderer itself makes the only real context and
  // falls back below if the browser refuses it.
  if (!webgl2()) return fallback('webgl-unavailable');
  try {
    const mod = await import('./scene');
    faceQuaternion = mod.faceQuaternion;
    if (reducedMotion.matches) return;
    canvas = document.createElement('canvas');
    layout.append(canvas);
    scene = await mod.createBlockScene(canvas, studio.faces, {
      mobile: phone.matches,
      core: '#f2361d',
    });
    scene.resize(innerWidth, innerHeight, pixelRatio());
    await scene.prepare();
    if (!scene) return;
    const first = target(performance.now());
    Object.assign(scene.pose, first.pose, { visible: 0 });
    aim();
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fallback('context-lost');
    });
    ready = true;
    heroStart = performance.now();
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    listeners.mode(mode || 'hero');
    kick(4200);
  } catch {
    fallback('webgl-unavailable');
  }
}

// Input
onScrollVelocity((v) => {
  if (Math.abs(v) > 0.05) kick(500);
});
addEventListener('scroll', () => ready && mode !== 'hero' && kick(300), { passive: true });
addEventListener('resize', resize);
const drags = dragZones.map((zone) =>
  onDrag(zone, {
    ready: () => ready,
    start: () => {
      lastDrag = performance.now();
      kick(800);
    },
    move: (dx) => {
      userSpin += dx * 0.012;
      spinVelocity = dx * 0.006;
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
  if (reducedMotion.matches) fallback('reduced-motion');
  else {
    delete root.dataset.three;
    void start();
  }
});

export function startStage(s: Studio) {
  studio = s;
  startWhenIdle(() => void start());
}
