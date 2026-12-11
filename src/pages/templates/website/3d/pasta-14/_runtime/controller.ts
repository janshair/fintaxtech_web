// Runs the single WebGL canvas. The bowl follows whichever [data-anchor] box is
// most in view, so HTML layout decides where the 3D goes. Nothing here hides
// content: posters and the flat SVG bowl stay in the page until 3D is live.
import type { BowlScene, Pose, Recipe } from './scene';

type Mode = 'hero' | 'menu' | 'layers' | 'build' | 'collect';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 700px), (pointer: coarse)');
const layout = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.layers-pin')!;
const labels = [...document.querySelectorAll<HTMLElement>('[data-layer]')];
const dragZone = document.querySelector<HTMLElement>('[data-drag]')!;

const empty = (): Recipe => ({ sauce: '', heat: '', protein: '', veg: [], pasta: '', finish: [] });
const model = { menu: empty(), build: empty(), finished: empty() };
let scene: BowlScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let shown: Recipe | undefined;
let ready = false,
  frame = 0,
  last = 0,
  busyUntil = 0,
  mode: Mode | '' = '',
  userSpin = 0,
  spinVelocity = 0,
  dragging = false,
  dragX = 0,
  scrollVelocity = 0,
  lastScrollY = scrollY,
  lastScrollAt = performance.now(),
  slowSince = 0,
  slowFrames = 0,
  idleOnly = false,
  explode = 0,
  layerProgress = 0;

const dpr = () => Math.min(devicePixelRatio || 1, phone.matches ? 1.5 : 2);

function kick(ms = 600) {
  if (!ready || !scene) return;
  busyUntil = Math.max(busyUntil, performance.now() + ms);
  if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
}

function show(recipe: Recipe, animate: boolean) {
  if (!scene) return;
  shown = recipe;
  scene.setRecipe(recipe, animate);
}
const recipeFor = (m: Mode) =>
  m === 'build' ? model.build : m === 'collect' && model.finished.pasta ? model.finished : model.menu;

// The page talks to the bowl through this object. Every call is safe before
// 3D has loaded (or after it has fallen back): the model is kept regardless.
export const stage = {
  live: () => ready,
  setMenu(recipe: Recipe) {
    model.menu = recipe;
    if (scene && mode && mode !== 'build' && recipeFor(mode) === recipe) show(recipe, false);
    kick(1400);
  },
  // Each builder tap: the bowl changes straight away, with its own animation.
  setBuild(recipe: Recipe, animate = true) {
    model.build = recipe;
    if (scene && mode === 'build') show(recipe, animate);
    kick(animate ? 2600 : 800);
  },
  setFinished(recipe: Recipe) {
    model.finished = recipe;
    if (scene && mode === 'collect') show(recipeFor('collect'), false);
    kick(800);
  },
};

function applyMode(next: Mode) {
  if (!scene) return;
  const recipe = recipeFor(next);
  if (recipe !== shown) show(recipe, false);
  scene.look.steam = next === 'layers' ? 0 : 1;
}

// Tilt per mode: hero and menu show off the top; layers looks from the side.
const tilts: Record<Mode, number> = { hero: 0.62, menu: 0.6, layers: 0.38, build: 0.7, collect: 0.62 };
function visibleShare(r: DOMRect) {
  const shown = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  return r.width > 0 ? Math.max(0, shown) / Math.max(1, Math.min(r.height, innerHeight)) : 0;
}
// Lift apart from 12% to 38% of the pinned scroll, hold, drop back by 84%.
function explodeAt(progress: number) {
  if (progress < 0.12 || progress > 0.84) return 0;
  if (progress < 0.38) return 1 - Math.pow(1 - (progress - 0.12) / 0.26, 3);
  if (progress < 0.68) return 1;
  const down = (progress - 0.68) / 0.16;
  return 1 - down * down;
}

function target(now: number): Pose {
  let best: HTMLElement | undefined,
    share = 0.3;
  for (const anchor of anchors) {
    const s = visibleShare(anchor.getBoundingClientRect());
    if (s > share + 0.02) {
      best = anchor;
      share = s;
    }
  }
  const next = (best?.dataset.anchor as Mode) || '';
  if (next && next !== mode) {
    mode = next;
    applyMode(next);
    busyUntil = Math.max(busyUntil, now + 1400);
  }
  const pose: Pose = { ...scene!.pose, visible: best ? 1 : 0 };
  if (!best || !mode) return pose;
  if (mode === 'layers') {
    const t = layersTrack.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, -t.top / Math.max(1, t.height - innerHeight)));
    layerProgress = progress;
    explode = explodeAt(progress);
  } else explode = 0;
  scene!.look.explode = explode;
  // Fit the bowl (and, in layers, its lifted stack) inside the anchor box.
  const r = best.getBoundingClientRect();
  const lean = Math.max(-0.16, Math.min(0.16, scrollVelocity * 0.1));
  pose.tilt = tilts[mode] + (mode === 'hero' || mode === 'menu' ? lean : 0);
  const [bottom, top, half] = scene!.extents(tilts[mode], mode === 'layers' ? 1 : 0);
  const s = Math.min(r.height / (top - bottom), r.width / (half * 2));
  pose.scale = s;
  pose.x = r.left + r.width / 2 - innerWidth / 2;
  pose.y = innerHeight / 2 - (r.top + r.height / 2) - (s * (top + bottom)) / 2;
  // Drag spin with inertia; idles with a slow turn in the hero and menu.
  if (!dragging) {
    userSpin += spinVelocity;
    spinVelocity *= 0.93;
  }
  const idle = mode === 'hero' || mode === 'menu' ? now * 0.00012 : 0;
  pose.spin = userSpin + idle + (mode === 'layers' ? 0.3 : 0.4);
  scene!.look.drift = Math.max(-1, Math.min(1, scrollVelocity * 0.6));
  scrollVelocity *= 0.86;
  return pose;
}

function placeLabels() {
  if (!scene) return;
  const wide = innerWidth >= 700 && mode === 'layers';
  const pin = layersPin.getBoundingClientRect();
  const points = wide ? scene.layerPoints() : [];
  let floor = -Infinity;
  // While the bowl is apart, the highlight walks down the stack, top first.
  const active =
    mode === 'layers' && explode > 0.95
      ? Math.min(labels.length - 1, Math.floor(((layerProgress - 0.36) / 0.34) * labels.length))
      : -1;
  labels.forEach((li, i) => {
    li.classList.toggle('is-active', i === active);
    li.style.setProperty('--o', String(mode === 'layers' ? explode : 0));
    if (!wide) {
      li.style.removeProperty('--x');
      li.style.removeProperty('--y');
      return;
    }
    li.style.setProperty('--x', Math.round(points[i].x - pin.left + 36) + 'px');
    const y = Math.max(floor, points[i].y - pin.top - li.offsetHeight / 2);
    floor = y + li.offsetHeight + 8;
    li.style.setProperty('--y', Math.round(y) + 'px');
  });
}

function tick(now: number) {
  frame = 0;
  if (!scene || !ready || document.hidden) return;
  // Long gaps mean the browser is throttling a background page: don't count
  // them as slow rendering.
  if (last && now - last > 250) {
    slowSince = 0;
    slowFrames = 0;
  }
  // Count every tick: the browser's frame rate is what the guard measures.
  if (!slowSince) slowSince = now;
  slowFrames++;
  // When the bowl is only idling (slow turn, steam), 30 fps is plenty.
  if (idleOnly && !dragging && now >= busyUntil && last && now - last < 31) {
    frame = requestAnimationFrame(tick);
    return;
  }
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
  last = now;
  const goal = target(now);
  const moving = scene.update(dt, goal, mode === 'layers' ? 16 : 8);
  scene.render();
  placeLabels();
  root.dataset.rendering = 'active';
  if (canvas) canvas.dataset.frames = String(Number(canvas.dataset.frames || 0) + 1);
  // Sustained low frame rate (two seconds under 24 fps) falls back to posters.
  if (now - slowSince > 2000) {
    const fps = ((slowFrames - 1) * 1000) / (now - slowSince);
    if (canvas) canvas.dataset.fps = fps.toFixed(1);
    if (fps < 24) return fallback('low-frame-rate');
    slowSince = now;
    slowFrames = 0;
  }
  // Hero and menu keep a slow idle turn and steam while they are on screen.
  const idling = (mode === 'hero' || mode === 'menu') && scene.pose.visible > 0.5;
  // The idle turn keeps "moving" true, so idling means no input and no recent change.
  idleOnly = idling && !dragging && now >= busyUntil && Math.abs(spinVelocity) <= 0.001;
  if (moving || dragging || idling || now < busyUntil || Math.abs(spinVelocity) > 0.001)
    frame = requestAnimationFrame(tick);
  else {
    last = 0;
    slowSince = 0;
    slowFrames = 0;
    root.dataset.rendering = 'paused';
  }
}

function softwareOnly() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|lavapipe|softpipe|software/i.test(name);
  } catch {
    return false;
  }
}

function fallback(reason: string) {
  cancelAnimationFrame(frame);
  frame = 0;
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
  scene.resize(innerWidth, innerHeight, dpr());
  kick(400);
}

async function start() {
  if (scene || ready) return;
  if (reduced.matches) {
    root.dataset.three = 'static';
    root.dataset.fallback = 'reduced-motion';
    return;
  }
  // A cheap check first; the renderer makes the only real context and falls
  // back below if the browser refuses it.
  if (!('WebGL2RenderingContext' in window)) return fallback('webgl-unavailable');
  // Software WebGL (no usable GPU) can't keep a glossy bowl smooth: posters instead.
  if (softwareOnly()) return fallback('software-webgl');
  try {
    const { createBowlScene } = await import('./scene');
    if (reduced.matches) return;
    const style = getComputedStyle(root);
    canvas = document.createElement('canvas');
    layout.append(canvas);
    scene = await createBowlScene(canvas, {
      mobile: phone.matches,
      glaze: style.getPropertyValue('--basil').trim() || '#1e6b3c',
      band: style.getPropertyValue('--accent').trim() || '#c8321f',
    });
    scene.resize(innerWidth, innerHeight, dpr());
    const first = target(performance.now());
    Object.assign(scene.pose, first, { visible: 0 });
    applyMode((mode || 'hero') as Mode);
    await scene.prepare();
    if (!scene) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fallback('context-lost');
    });
    ready = true;
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    kick(3000);
  } catch {
    fallback('webgl-unavailable');
  }
}

// Input
addEventListener(
  'scroll',
  () => {
    const now = performance.now();
    const v = (scrollY - lastScrollY) / Math.max(8, now - lastScrollAt);
    lastScrollY = scrollY;
    lastScrollAt = now;
    scrollVelocity = scrollVelocity * 0.5 + v * 0.5;
    kick(700);
  },
  { passive: true },
);
addEventListener('resize', resize);
dragZone.addEventListener('pointerdown', (event) => {
  if (!ready || event.button > 0) return;
  if (event.pointerType === 'mouse') event.preventDefault();
  dragging = true;
  dragX = event.clientX;
  dragZone.setPointerCapture(event.pointerId);
  kick(800);
});
// A mouse drag must spin the bowl, not pick up the poster image underneath.
dragZone.addEventListener('dragstart', (event) => event.preventDefault());
dragZone.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - dragX;
  dragX = event.clientX;
  userSpin += dx * 0.012;
  spinVelocity = dx * 0.006;
  kick(800);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  dragZone.addEventListener(type, () => {
    dragging = false;
    kick(1600);
  });
dragZone.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  spinVelocity = event.key === 'ArrowLeft' ? -0.05 : 0.05;
  kick(1600);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  } else kick(400);
});
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    fallback('reduced-motion');
    root.dataset.three = 'static';
  } else void start();
});
addEventListener('pagehide', () => {
  cancelAnimationFrame(frame);
  frame = 0;
});
addEventListener('pageshow', (event) => {
  if (event.persisted) kick(600);
});

// Leave the first moments to the loader, text and input; then load 3D on idle.
const begin = () => {
  const wait = Math.max(0, 1500 - performance.now());
  setTimeout(() => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => void start(), { timeout: 2000 });
    else void start();
  }, wait);
};
if (document.readyState === 'complete') begin();
else addEventListener('load', begin, { once: true });
