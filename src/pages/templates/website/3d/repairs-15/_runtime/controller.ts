// Runs the single WebGL canvas. The device follows whichever [data-anchor] box
// is most in view, so the HTML layout decides where the 3D goes. Nothing here
// hides content: the posters stay in the page until 3D is live.
import type { DeviceId, FaultKind } from '../../../../../../content/repairs-demo';
import type { RepairScene } from './scene';

declare global {
  interface Window {
    repairsIdentity: { sample: string; read: () => { name: string } };
  }
}
type Mode = 'hero' | 'fix' | 'layers' | 'repair' | 'dropoff';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 700px), (pointer: coarse)');
const layout = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const hero = document.querySelector<HTMLElement>('[data-hero]')!;
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.layers-pin')!;
const leaders = layersPin.querySelector<SVGSVGElement>('[data-leaders]')!;
const dragZone = document.querySelector<HTMLElement>('[data-drag]')!;

const model = {
  hero: 'phone' as DeviceId,
  fix: { device: 'phone' as DeviceId, part: 'screen' },
  repair: {
    device: 'phone' as DeviceId,
    fault: '' as FaultKind | '',
    part: '',
    fixed: false,
    faultAt: 0,
  },
  layer: -1,
};
let scene: RepairScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let ready = false,
  frame = 0,
  last = 0,
  busyUntil = 0,
  mode: Mode | '' = '',
  userSpin = 0,
  idleSpin = 0,
  idleClock = 0,
  spinVelocity = 0,
  lastDrag = 0,
  dragging = false,
  dragX = 0,
  scrollVelocity = 0,
  lastScrollY = scrollY,
  lastScrollAt = performance.now(),
  slowSince = 0,
  slowFrames = 0,
  explode = 0,
  layersProgress = 0;
let onLayer: (index: number) => void = () => {};
const followed = { el: undefined as HTMLElement | undefined, x: 0, y: 0 };
let lastGoal = { x: 0, y: 0, scale: 1, spin: 0, tilt: 0, visible: 0 };

const name = () => window.repairsIdentity.read().name || window.repairsIdentity.sample;
const dpr = () => Math.min(devicePixelRatio || 1, phone.matches ? 1.5 : 2);

function kick(ms = 600) {
  if (!ready || !scene) return;
  busyUntil = Math.max(busyUntil, performance.now() + ms);
  if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
}

// Pending fix callbacks run at once if 3D falls back mid-animation.
let pendingFix: (() => void) | undefined;

// The page talks to the device through this object. Every call is safe before
// 3D has loaded (or after it has fallen back): the model is kept regardless.
export const stage = {
  live: () => ready,
  setHero(id: DeviceId) {
    model.hero = id;
    if (scene && (mode === 'hero' || mode === 'layers')) scene.setDevice(id);
    kick(1200);
  },
  setFix(device: DeviceId, part: string) {
    model.fix = { device, part };
    if (scene && mode === 'fix') applyMode('fix');
    kick(1400);
  },
  setRepair(device: DeviceId, fault: FaultKind | '', part: string, fixed = false) {
    const r = model.repair;
    const changed = r.fault !== fault || r.device !== device;
    Object.assign(r, { device, fault, part, fixed });
    if (changed) r.faultAt = performance.now();
    if (scene && (mode === 'repair' || mode === 'dropoff')) applyMode(mode);
    kick(2200);
  },
  fix(done: () => void) {
    model.repair.fixed = true;
    if (!scene || mode !== 'repair') return done();
    pendingFix = done;
    scene.fix(() => {
      pendingFix = undefined;
      done();
    });
    kick(2400);
  },
  skipFix() {
    scene?.skipFix();
    kick(400);
  },
  onLayer(fn: (index: number) => void) {
    onLayer = fn;
  },
};

function applyMode(next: Mode) {
  if (!scene) return;
  const look = scene.look;
  const r = model.repair;
  look.lift = 0;
  look.focus = '';
  if (next === 'hero' || next === 'layers') {
    scene.setDevice(model.hero);
    scene.setFixed(false);
    scene.setFault('');
  } else if (next === 'fix') {
    scene.setDevice(model.fix.device);
    scene.setFixed(false);
    scene.setFault('');
    look.focus = model.fix.part;
    look.lift = 1;
  } else {
    scene.setDevice(r.device);
    if (r.fixed) scene.setFixed(true);
    else {
      scene.setFixed(false);
      scene.setFault(next === 'repair' ? r.fault : '');
      if (next === 'repair') {
        look.focus = r.part;
        look.lift = r.part ? 1 : 0;
      }
    }
  }
}

// Fit boxes add a little room for drag spin and the float.
function visibleShare(r: DOMRect) {
  const shown = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  return r.width > 0 ? Math.max(0, shown) / Math.max(1, Math.min(r.height, innerHeight)) : 0;
}
// Scroll through the layers track: apart by a quarter of the way, hold, back together.
function explodeAt(p: number) {
  if (p < 0.08 || p > 0.9) return 0;
  if (p < 0.3) return 1 - Math.pow(1 - (p - 0.08) / 0.22, 3);
  if (p < 0.72) return 1;
  const t = (p - 0.72) / 0.18;
  return 1 - t * t;
}

function target(now: number, dt: number) {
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
  const s = scene!;
  const pose = { ...lastGoal, visible: best ? 1 : 0 };
  if (!best && followed.el) {
    // Fading out: keep travelling with the last box rather than hanging in place.
    const r = followed.el.getBoundingClientRect();
    const cx = r.left + r.width / 2,
      cy = r.top + r.height / 2;
    s.nudge(cx - followed.x, followed.y - cy);
    pose.x += cx - followed.x;
    pose.y += followed.y - cy;
    Object.assign(followed, { x: cx, y: cy });
  }
  if (!best || !mode) return pose;

  const r = model.repair;
  const look = s.look;
  if (mode === 'layers') {
    const t = layersTrack.getBoundingClientRect();
    layersProgress = Math.min(1, Math.max(0, -t.top / Math.max(1, t.height - innerHeight)));
    explode = explodeAt(layersProgress);
    // While apart, step the highlight down through the layers.
    const count = s.layerPoints().length || 1;
    const hold = (layersProgress - 0.3) / 0.42;
    const index = explode > 0.95 && hold >= 0 && hold <= 1 ? Math.min(count - 1, Math.floor(hold * count)) : -1;
    if (index !== model.layer) {
      model.layer = index;
      onLayer(index);
    }
    const ids = s.layerPoints().map((p) => p.id);
    look.focus = index >= 0 ? ids[index] : '';
  } else if (mode === 'fix') explode = 0.28;
  else if (mode === 'repair') explode = r.fault && !r.fixed && now - r.faultAt > 800 ? 0.55 : 0;
  else explode = 0;
  look.explode = explode;

  if (mode === 'hero') {
    const h = hero.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, -h.top / Math.max(1, h.height * 0.6)));
    look.lid = 0.5 + progress * 0.5;
    pose.tilt = 0.1 + progress * 0.32;
  } else {
    look.lid = 1;
    pose.tilt = mode === 'layers' ? 0 : 0.1;
  }

  const rect = best.getBoundingClientRect();
  const cx = rect.left + rect.width / 2,
    cy = rect.top + rect.height / 2;
  if (best === followed.el) s.nudge(cx - followed.x, followed.y - cy);
  Object.assign(followed, { el: best, x: cx, y: cy });
  const [fw, fh] = s.fit(explode);
  const room = mode === 'hero' ? 0.9 : 0.94;
  pose.scale = Math.min(rect.height / fh, rect.width / fw) * room;
  pose.x = cx - innerWidth / 2;
  pose.y = innerHeight / 2 - cy;

  // Drag spin with inertia; in the hero the device also turns slowly by itself.
  if (!dragging) {
    userSpin += spinVelocity;
    spinVelocity *= 0.92;
  }
  if (mode === 'hero') {
    // A slow sway rather than a full turn, so the front stays mostly in view.
    if (!dragging && now - lastDrag > 1800) {
      idleClock += dt * 0.42;
      idleSpin = Math.sin(idleClock) * 0.62;
    }
    pose.y += Math.sin(now * 0.0012) * 6;
  } else {
    // Out of the hero, settle to the nearest front-facing turn.
    if (now - lastDrag > 1200) {
      const total = userSpin + idleSpin;
      const nearest = Math.round(total / (2 * Math.PI)) * 2 * Math.PI;
      userSpin += (nearest - total) * 0.06;
    }
  }
  const back = mode === 'repair' && s.facesBack(r.fixed ? '' : r.fault) ? Math.PI : 0;
  const sway = mode === 'repair' || mode === 'dropoff' ? Math.sin(now * 0.0006) * 0.12 - 0.3 : mode === 'fix' ? -0.35 : 0;
  const partBack = mode === 'fix' && ['back', 'camera'].includes(model.fix.part) ? Math.PI : 0;
  pose.spin = userSpin + idleSpin + sway + back + partBack;
  const lean = Math.max(-0.2, Math.min(0.2, scrollVelocity * 0.1));
  pose.tilt += lean;
  scrollVelocity *= 0.86;
  return pose;
}

// Labels sit beside the model with thin leader lines, never on top of it.
const labelList = () => [...layersPin.querySelectorAll<HTMLElement>('[data-layer]')];
function placeLabels() {
  if (!scene) return;
  const labels = labelList();
  // The labels describe the chosen device: wait until it is the one on show.
  const on = mode === 'layers' && explode > 0.02 && scene.device === model.hero;
  layersPin.style.setProperty('--o', String(on ? Math.min(1, explode * 1.4) : 0));
  if (!on) {
    if (leaders.childElementCount) leaders.replaceChildren();
    return;
  }
  const pin = layersPin.getBoundingClientRect();
  const slot = layersPin.querySelector<HTMLElement>('[data-anchor="layers"]')!.getBoundingClientRect();
  const points = scene.layerPoints();
  const narrow = innerWidth < 700;
  const column = narrow ? slot.right - pin.left - 6 : slot.right - pin.left + 24;
  // Top to bottom by the part's height on screen; no label overlaps the one above.
  const order = points.map((p, i) => ({ ...p, i })).sort((a, b) => a.y - b.y);
  let floor = slot.top - pin.top;
  const paths: string[] = [];
  for (const p of order) {
    const li = labels[p.i];
    if (!li) continue;
    const hgt = li.offsetHeight;
    const y = Math.max(floor, p.y - pin.top - hgt / 2);
    floor = y + hgt + (narrow ? 6 : 10);
    li.style.setProperty('--x', Math.round(column) + 'px');
    li.style.setProperty('--y', Math.round(y) + 'px');
    const x0 = p.x - pin.left,
      y0 = p.y - pin.top,
      y1 = y + hgt / 2;
    paths.push(`M${x0.toFixed(1)} ${y0.toFixed(1)}L${(column - 18).toFixed(1)} ${y1.toFixed(1)}H${(column - 6).toFixed(1)}`);
  }
  const ns = 'http://www.w3.org/2000/svg';
  while (leaders.childElementCount < paths.length * 2) {
    leaders.append(document.createElementNS(ns, 'path'), document.createElementNS(ns, 'circle'));
  }
  order.forEach((p, k) => {
    const path = leaders.children[k * 2] as SVGPathElement;
    const dot = leaders.children[k * 2 + 1] as SVGCircleElement;
    path.setAttribute('d', paths[k]);
    dot.setAttribute('cx', (p.x - pin.left).toFixed(1));
    dot.setAttribute('cy', (p.y - pin.top).toFixed(1));
    dot.setAttribute('r', '3.5');
    const active = p.i === model.layer;
    path.classList.toggle('on', active);
    dot.classList.toggle('on', active);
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
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
  last = now;
  const goal = target(now, dt);
  lastGoal = goal;
  const moving = scene.update(dt, goal, mode === 'layers' ? 16 : 8);
  scene.render();
  placeLabels();
  root.dataset.rendering = 'active';
  if (canvas) canvas.dataset.frames = String(Number(canvas.dataset.frames || 0) + 1);
  // Sustained low frame rate (two seconds under 24 fps) falls back to posters.
  if (!slowSince) slowSince = now;
  slowFrames++;
  if (now - slowSince > 2000) {
    const fps = ((slowFrames - 1) * 1000) / (now - slowSince);
    if (canvas) canvas.dataset.fps = fps.toFixed(1);
    if (fps < 24 && !root.dataset.keep3d) return fallback('low-frame-rate');
    slowSince = now;
    slowFrames = 0;
  }
  // The hero turns slowly while it's on screen; elsewhere render only on change.
  const heroTurning = mode === 'hero' && goal.visible > 0;
  // A stage call during this frame may already have asked for the next one:
  // never run two loops.
  if (moving || dragging || heroTurning || now < busyUntil || Math.abs(spinVelocity) > 0.001) {
    if (!frame) frame = requestAnimationFrame(tick);
  } else if (!frame) {
    last = 0;
    slowSince = 0;
    slowFrames = 0;
    root.dataset.rendering = 'paused';
  }
}

function fallback(reason: string) {
  cancelAnimationFrame(frame);
  frame = 0;
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  labelList().forEach((li) => li.removeAttribute('style'));
  leaders.replaceChildren();
  scene?.dispose();
  scene = undefined;
  canvas?.remove();
  canvas = undefined;
  pendingFix?.();
  pendingFix = undefined;
  dispatchEvent(new Event('repairs-3d-change'));
}

function resize() {
  if (!scene) return;
  scene.resize(innerWidth, innerHeight, dpr());
  kick(400);
}

function softwareRenderer() {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return false;
  const info = probe.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

async function start() {
  if (scene || ready) return;
  if (reduced.matches) {
    root.dataset.three = 'static';
    root.dataset.fallback = 'reduced-motion';
    return;
  }
  // A cheap check first; the renderer itself makes the only real context and
  // falls back below if the browser refuses it.
  if (!('WebGL2RenderingContext' in window)) return fallback('webgl-unavailable');
  // Software WebGL (no GPU, or a blocked driver) would draw a few frames a
  // second and hold up the page; the posters are the better experience there.
  if (!root.dataset.keep3d && softwareRenderer()) return fallback('software-renderer');
  try {
    const [{ createRepairScene }] = await Promise.all([
      import('./scene'),
      Promise.race([
        Promise.all([
          document.fonts.load('800 80px Unbounded'),
          document.fonts.load('600 20px "Martian Mono"'),
        ]),
        new Promise((r) => setTimeout(r, 1500)),
      ]),
    ]);
    if (reduced.matches) return;
    const style = getComputedStyle(root);
    canvas = document.createElement('canvas');
    layout.append(canvas);
    scene = await createRepairScene(canvas, {
      mobile: phone.matches,
      accent: style.getPropertyValue('--accent').trim() || '#2b4dff',
    });
    scene.resize(innerWidth, innerHeight, dpr());
    scene.setName(name());
    scene.setDevice(model.hero, true);
    const first = target(performance.now(), 0);
    lastGoal = first;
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
    dispatchEvent(new Event('repairs-3d-change'));
    kick(4200);
  } catch (error) {
    console.warn('[repairs-15] 3D unavailable', error);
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
// The poster image under the canvas must never start a native image drag:
// that cancels the pointer and the spin stops after the first move.
dragZone.addEventListener('dragstart', (event) => event.preventDefault());
dragZone.addEventListener('pointerdown', (event) => {
  if (!ready || event.button > 0) return;
  // A mouse press would otherwise begin a text selection or image drag.
  if (event.pointerType === 'mouse') event.preventDefault();
  dragging = true;
  dragX = event.clientX;
  lastDrag = performance.now();
  dragZone.setPointerCapture(event.pointerId);
  kick(800);
});
dragZone.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - dragX;
  dragX = event.clientX;
  userSpin += dx * 0.012;
  spinVelocity = dx * 0.006;
  lastDrag = performance.now();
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
  spinVelocity = event.key === 'ArrowLeft' ? -0.06 : 0.06;
  lastDrag = performance.now();
  kick(1600);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  } else kick(400);
});
addEventListener('repairs-identity-change', () => {
  scene?.setName(name());
  kick(400);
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
