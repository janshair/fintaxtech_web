// Runs the single WebGL canvas. The island (or the cabin) is drawn inside
// whichever [data-anchor] box is most in view, so the HTML layout decides where
// the 3D goes. Nothing here hides content: the stills stay in the page until 3D
// is live, and every choice is kept even while 3D is off.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { DemoId, Gearbox } from '../../../../../../content/driving-demo';
import type { DrivingScene, Rect } from './scene';

declare global {
  interface Window {
    drivingIdentity: { sample: string; read: () => { name: string } };
  }
}
gsap.registerPlugin(ScrollTrigger);

type Mode = 'hero' | 'lessons' | 'inside' | 'book';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const phone = matchMedia('(max-width: 700px), (pointer: coarse)');
const layout = document.querySelector<HTMLElement>('[data-stage]')!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const insidePin = document.querySelector<HTMLElement>('.inside-pin')!;
const leaders = insidePin.querySelector<SVGSVGElement>('[data-leaders]')!;
const dragZone = document.querySelector<HTMLElement>('[data-drag]')!;

// What the page has asked for. Kept whether or not 3D is running.
const model = {
  lesson: 'moveoff' as DemoId,
  lessonPending: true,
  practise: [] as DemoId[],
  practisePending: [] as DemoId[],
  gearbox: 'manual' as Gearbox,
  step: 0,
  heroProgress: 0,
  inside: 0,
  part: -1,
};
let scene: DrivingScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let ready = false,
  frame = 0,
  last = 0,
  busyUntil = 0,
  mode: Mode | '' = '',
  dragging = false,
  dragX = 0,
  spinVelocity = 0,
  lastDrag = 0,
  slowSince = 0,
  slowFrames = 0;
let onSay: (id: string, index: number, where: Mode | '') => void = () => {};
let onPart: (index: number) => void = () => {};
let onIdle: () => void = () => {};
const live: Rect & { el?: HTMLElement; ax: number; ay: number } = {
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  ax: 0,
  ay: 0,
};

const name = () => window.drivingIdentity.read().name || window.drivingIdentity.sample;
const dpr = () => Math.min(devicePixelRatio || 1, phone.matches ? 1.5 : 2);

function kick(ms = 600) {
  if (!ready || !scene) return;
  busyUntil = Math.max(busyUntil, performance.now() + ms);
  if (!frame && !document.hidden) frame = requestAnimationFrame(tick);
}

const playOpts = () => ({
  onSay: (id: string, i: number) => onSay(id, i, mode),
  onDone: () => onIdle(),
});

// The page talks to the island through this object. Every call is safe before
// 3D has loaded (or after it has fallen back).
export const stage = {
  live: () => ready,
  lesson(id: DemoId) {
    model.lesson = id;
    model.lessonPending = true;
    if (scene && mode === 'lessons') runLesson();
    kick(1200);
  },
  // New picks queue up behind whatever is playing; "again" replays them all.
  practise(all: DemoId[], fresh: DemoId[], again = false) {
    model.practise = all;
    if (scene && mode === 'book' && model.step === 1) {
      if (again || !scene.busy || scene.demo === 'lap') scene.play(fresh, playOpts());
      else scene.enqueue(fresh);
    } else
      model.practisePending = again
        ? fresh
        : [...model.practisePending.filter((id) => all.includes(id)), ...fresh];
    kick(1200);
  },
  gearbox(kind: Gearbox) {
    model.gearbox = kind;
    scene?.setGearbox(kind, mode === 'book');
    kick(1400);
  },
  step(step: number) {
    model.step = step;
    if (scene && mode === 'book') applyMode('book');
    kick(1400);
  },
  onSay(fn: typeof onSay) {
    onSay = fn;
  },
  onPart(fn: typeof onPart) {
    onPart = fn;
  },
  onIdle(fn: typeof onIdle) {
    onIdle = fn;
  },
};

function runLesson() {
  if (!scene || !model.lessonPending) return;
  model.lessonPending = false;
  scene.play([model.lesson], playOpts());
}
function runPractise() {
  if (!scene) return;
  const ids = model.practisePending.length ? model.practisePending : [];
  model.practisePending = [];
  if (ids.length) scene.play(ids, playOpts());
}

function applyMode(next: Mode) {
  if (!scene) return;
  const s = scene;
  s.setIdleTurn(next === 'hero');
  s.setFloat(next === 'hero' || next === 'lessons');
  if (next !== 'hero') s.settleSpin();
  if (next === 'hero') {
    s.setFrame('island');
    s.showWhole();
    if (s.demo !== 'lap') s.play(['lap'], { loop: true });
  } else if (next === 'lessons') {
    s.setFrame('island');
    // Coming back to the lessons replays the chosen one.
    model.lessonPending = true;
    runLesson();
  } else if (next === 'inside') {
    s.setFrame('cabin');
    s.setGearbox(model.gearbox, false);
  } else {
    if (model.step === 0) {
      s.setFrame('cabin');
      s.setCabin(0, 1, 'controls');
      s.setGearbox(model.gearbox, false);
    } else {
      s.setFrame('island');
      if (model.step === 1) {
        if (s.demo === 'lap') s.halt();
        if (!model.practisePending.length && !s.busy) s.showWhole();
        runPractise();
      } else {
        if (s.demo === 'lap' || s.busy) s.halt();
        s.showWhole();
      }
    }
  }
}

function visibleShare(r: DOMRect) {
  const shown = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  return r.width > 0 ? Math.max(0, shown) / Math.max(1, Math.min(r.height, innerHeight)) : 0;
}

function pickAnchor(now: number) {
  let best: HTMLElement | undefined,
    share = 0.25;
  for (const a of anchors) {
    const s = visibleShare(a.getBoundingClientRect());
    if (s > share + 0.02) {
      best = a;
      share = s;
    }
  }
  const next = (best?.dataset.anchor as Mode) || '';
  if (next && next !== mode) {
    mode = next;
    applyMode(next);
    busyUntil = Math.max(busyUntil, now + 1500);
  }
  return best;
}

// The drawn box follows its HTML box exactly while scrolling; only a change of
// box (or of size) is eased, so the island glides from one place to the next.
function follow(best: HTMLElement | undefined, dt: number) {
  if (!best) {
    if (live.el) {
      const r = live.el.getBoundingClientRect();
      live.x += r.left - live.ax;
      live.y += r.top - live.ay;
      live.ax = r.left;
      live.ay = r.top;
    }
    return false;
  }
  const r = best.getBoundingClientRect();
  if (best === live.el) {
    live.x += r.left - live.ax;
    live.y += r.top - live.ay;
  } else if (!live.el) Object.assign(live, { x: r.left, y: r.top, w: r.width, h: r.height });
  live.el = best;
  live.ax = r.left;
  live.ay = r.top;
  const k = 1 - Math.exp(-7 * dt);
  live.x += (r.left - live.x) * k;
  live.y += (r.top - live.y) * k;
  live.w += (r.width - live.w) * k;
  live.h += (r.height - live.h) * k;
  return (
    Math.abs(r.left - live.x) +
      Math.abs(r.top - live.y) +
      Math.abs(r.width - live.w) +
      Math.abs(r.height - live.h) >
    0.5
  );
}

// Inside the car: apart by a quarter of the way, hold, back together at the end.
function explodeAt(p: number) {
  if (p < 0.06 || p > 0.94) return 0;
  if (p < 0.28) return 1 - Math.pow(1 - (p - 0.06) / 0.22, 3);
  if (p < 0.78) return 1;
  const t = (p - 0.78) / 0.16;
  return 1 - t * t;
}

const labelList = () => [...insidePin.querySelectorAll<HTMLElement>('[data-part]')];
function placeLabels(explode: number) {
  if (!scene) return;
  const labels = labelList();
  const on = mode === 'inside' && explode > 0.02;
  insidePin.style.setProperty('--o', String(on ? Math.min(1, explode * 1.4) : 0));
  if (!on) {
    if (leaders.childElementCount) leaders.replaceChildren();
    return;
  }
  const pin = insidePin.getBoundingClientRect();
  const slot = insidePin
    .querySelector<HTMLElement>('[data-anchor="inside"]')!
    .getBoundingClientRect();
  const points = scene.partPoints(live);
  const ns = 'http://www.w3.org/2000/svg';
  const ensure = (n: number) => {
    while (leaders.childElementCount < n * 2)
      leaders.append(document.createElementNS(ns, 'path'), document.createElementNS(ns, 'circle'));
  };
  const mark = (k: number, d: string, x: number, y: number, active: boolean) => {
    const path = leaders.children[k * 2] as SVGPathElement;
    const dot = leaders.children[k * 2 + 1] as SVGCircleElement;
    path.setAttribute('d', d);
    dot.setAttribute('cx', x.toFixed(1));
    dot.setAttribute('cy', y.toFixed(1));
    dot.setAttribute('r', '4');
    path.classList.toggle('on', active);
    dot.classList.toggle('on', active);
  };
  // Phones: the labels sit in a grid under the car; leaders drop down to them.
  if (innerWidth < 701) {
    ensure(points.length);
    points.forEach((p, i) => {
      const li = labels[i];
      if (!li) return;
      const r = li.getBoundingClientRect();
      const x0 = p.x - pin.left,
        y0 = p.y - pin.top,
        x1 = r.left + r.width / 2 - pin.left,
        y1 = r.top - pin.top - 2;
      mark(
        i,
        `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${(y1 - 12).toFixed(1)}V${y1.toFixed(1)}`,
        x0,
        y0,
        i === model.part,
      );
    });
    return;
  }
  const narrow = innerWidth < 760;
  const column = slot.right - pin.left + (narrow ? 22 : 20);
  const order = points.map((p, i) => ({ ...p, i })).sort((a, b) => a.y - b.y);
  // Each label sits level with its part where it can, without overlapping,
  // and the stack is nudged up if it would run past the bottom of the box.
  const gap = narrow ? 4 : 10;
  const top = slot.top - pin.top,
    bottom = slot.bottom - pin.top;
  const ys: number[] = [];
  const hs = order.map((p) => labels[p.i]?.offsetHeight ?? 0);
  let floor = top;
  order.forEach((p, k) => {
    ys[k] = Math.max(floor, p.y - pin.top - hs[k] / 2);
    floor = ys[k] + hs[k] + gap;
  });
  let over = floor - gap - bottom;
  for (let k = order.length - 1; k >= 0 && over > 0; k--) {
    const room = k ? ys[k] - (ys[k - 1] + hs[k - 1] + gap) : ys[k] - top;
    const shift = Math.min(over, Math.max(0, room));
    for (let j = k; j < order.length; j++) ys[j] -= shift;
    over -= shift;
  }
  const paths: string[] = [];
  order.forEach((p, k) => {
    const li = labels[p.i];
    if (!li) return;
    li.style.setProperty('--x', Math.round(column) + 'px');
    li.style.setProperty('--y', Math.round(ys[k]) + 'px');
    const x0 = p.x - pin.left,
      y0 = p.y - pin.top,
      y1 = ys[k] + hs[k] / 2;
    paths.push(
      `M${x0.toFixed(1)} ${y0.toFixed(1)}L${(column - 18).toFixed(1)} ${y1.toFixed(1)}H${(column - 6).toFixed(1)}`,
    );
  });
  ensure(paths.length);
  order.forEach((p, k) => mark(k, paths[k], p.x - pin.left, p.y - pin.top, p.i === model.part));
}

function tick(now: number) {
  frame = 0;
  if (!scene || !ready || document.hidden) return;
  if (last && now - last > 250) {
    slowSince = 0;
    slowFrames = 0;
  }
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
  last = now;
  const best = pickAnchor(now);
  const gliding = follow(best, dt);
  const s = scene;

  // Mode details that change every frame.
  let explode = 0;
  if (mode === 'hero') {
    s.hero(model.heroProgress);
    if (!dragging) {
      if (Math.abs(spinVelocity) > 0.0005) s.spinBy(spinVelocity);
      spinVelocity *= 0.92;
    }
    s.setIdleTurn(!dragging && now - lastDrag > 1800);
  } else s.hero(0);
  if (mode === 'inside') {
    explode = explodeAt(model.inside);
    const lift = Math.min(1, explode * 2.2);
    const count = 6;
    const hold = (model.inside - 0.28) / 0.5;
    const index =
      explode > 0.95 && hold >= 0 && hold <= 1 ? Math.min(count - 1, Math.floor(hold * count)) : -1;
    if (index !== model.part) {
      model.part = index;
      onPart(index);
    }
    const ids = ['mirrors', 'wheel', 'pedals', 'gear', 'stalks', 'seat'];
    s.setCabin(explode, lift, index >= 0 ? ids[index] : '');
  }

  const moving = s.update(dt);
  const visible = best ? live : { x: live.x, y: live.y, w: 0, h: 0 };
  const camMoving = s.draw(visible.w ? live : visible, dt);
  placeLabels(explode);
  root.dataset.rendering = 'active';
  if (canvas) canvas.dataset.frames = String(Number(canvas.dataset.frames || 0) + 1);
  // Sustained low frame rate (two seconds under 24 fps) falls back to stills.
  if (!slowSince) slowSince = now;
  slowFrames++;
  if (now - slowSince > 2000) {
    const fps = ((slowFrames - 1) * 1000) / (now - slowSince);
    if (canvas) canvas.dataset.fps = fps.toFixed(1);
    if (fps < 24 && !root.dataset.keep3d) return fallback('low-frame-rate');
    slowSince = now;
    slowFrames = 0;
  }
  // Keep drawing while something moves on a visible box; otherwise pause.
  const animating = Boolean(best) && (moving || camMoving || mode === 'hero' || s.busy);
  if (animating || gliding || dragging || now < busyUntil) {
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
  dispatchEvent(new Event('driving-3d-change'));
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
  const label = info ? String(probe.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(label);
}

async function start() {
  if (scene || ready) return;
  if (reduced.matches) {
    root.dataset.three = 'static';
    root.dataset.fallback = 'reduced-motion';
    return;
  }
  if (!('WebGL2RenderingContext' in window)) return fallback('webgl-unavailable');
  // Software WebGL would draw a few frames a second; the stills are better there.
  if (!root.dataset.keep3d && softwareRenderer()) return fallback('software-renderer');
  try {
    const [{ createDrivingScene }] = await Promise.all([
      import('./scene'),
      Promise.race([
        document.fonts.load('800 80px "Bricolage Grotesque"'),
        new Promise((r) => setTimeout(r, 1500)),
      ]),
    ]);
    if (reduced.matches) return;
    const style = getComputedStyle(root);
    canvas = document.createElement('canvas');
    layout.append(canvas);
    scene = await createDrivingScene(canvas, {
      mobile: phone.matches,
      accent: style.getPropertyValue('--accent').trim() || '#cf2e24',
      name: name(),
      font: '"Bricolage Grotesque", "Arial Black", sans-serif',
    });
    scene.resize(innerWidth, innerHeight, dpr());
    scene.setGearbox(model.gearbox, false);
    await scene.prepare();
    if (!scene) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      fallback('context-lost');
    });
    ready = true;
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    mode = '';
    dispatchEvent(new Event('driving-3d-change'));
    kick(4200);
  } catch (error) {
    console.warn('[driving-16] 3D unavailable', error);
    fallback('webgl-unavailable');
  }
}

// Scroll: GSAP's ScrollTrigger reads progress through the hero and the cabin track.
ScrollTrigger.create({
  trigger: '[data-hero]',
  start: 'top top',
  end: 'bottom top',
  onUpdate: (self) => {
    model.heroProgress = self.progress;
    kick(500);
  },
});
ScrollTrigger.create({
  trigger: '[data-layers]',
  start: 'top top',
  end: 'bottom bottom',
  onUpdate: (self) => {
    model.inside = self.progress;
    kick(500);
  },
});
addEventListener('scroll', () => kick(700), { passive: true });
addEventListener('resize', resize);

// Drag or swipe the hero island; arrow keys spin it too.
dragZone.addEventListener('dragstart', (event) => event.preventDefault());
dragZone.addEventListener('pointerdown', (event) => {
  if (!ready || event.button > 0) return;
  if (event.pointerType === 'mouse') event.preventDefault();
  dragging = true;
  dragX = event.clientX;
  lastDrag = performance.now();
  dragZone.setPointerCapture(event.pointerId);
  kick(800);
});
dragZone.addEventListener('pointermove', (event) => {
  if (!dragging || !scene) return;
  const dx = event.clientX - dragX;
  dragX = event.clientX;
  scene.spinBy(dx * 0.01);
  spinVelocity = dx * 0.004;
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
  spinVelocity = event.key === 'ArrowLeft' ? -0.05 : 0.05;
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
addEventListener('driving-identity-change', () => {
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
