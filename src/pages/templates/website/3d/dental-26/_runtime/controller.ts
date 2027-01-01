// Runs the single WebGL canvas. It sits inside whichever [data-anchor] box is
// most in view, so it scrolls with the page and only ever draws that box. Boxes
// it has left keep a picture of their last frame. Nothing here hides content:
// stills stay in the page until 3D is live, and every control works without it.
import type { Show } from '../../../../../../content/dental-demo';
import type { ToothScene } from './scene';
import {
  APART,
  APART_SMALL,
  HERO,
  LASTS,
  LIGHT,
  NEED,
  POINTS,
  VIEWS,
  WHOLE,
  type View,
} from './views';
import {
  createRenderLoop,
  onDrag,
  phone,
  pickAnchor,
  pixelRatio,
  reducedMotion,
  root,
  startWhenIdle,
  visibleShare,
  webgl2,
} from '../../../../../../lib/three-template/runtime';

type Mode = 'hero' | 'treatments' | 'layers' | 'book';
type Pass = 'tooth' | 'implant';
type Spot = {
  slot: HTMLElement;
  snap: HTMLCanvasElement;
  show: Show;
  t: number;
  polish: number;
  size: number;
  sun: number[];
  seen: View & { size: number }; // where the camera is now
  sunNow: number[];
  fresh: boolean; // jump to the first view instead of gliding to it
  stale: boolean; // its picture is out of date
  waiting: boolean; // picked while out of view: play it on arrival
};
const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) =>
  from.querySelector<T>(s)!;
const layer = $('[data-layers]');
const pin = $('.layers-pin');
const leaders = $<SVGSVGElement>('[data-leaders]');
const heroTrack = $('[data-hero]');
const assets = new URL('.', $<HTMLImageElement>('.hero .still').src).pathname;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const small = () => innerWidth <= 900;

const spots = Object.fromEntries(
  anchors.map((slot) => {
    const snap = document.createElement('canvas');
    snap.className = 'snap';
    slot.append(snap);
    const spot: Spot = {
      slot,
      snap,
      show: slot.dataset.anchor === 'treatments' ? 'check' : 'rest',
      t: 1,
      polish: 1,
      size: 1,
      sun: LIGHT[''],
      seen: { ...HERO, size: 1 },
      sunNow: [...LIGHT['']],
      fresh: true,
      stale: true,
      waiting: false,
    };
    return [slot.dataset.anchor, spot];
  }),
) as Record<Mode, Spot>;

let scene: ToothScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let motion: typeof import('./motion') | undefined;
let ready = false,
  mode: Mode | '' = '',
  spin = 0,
  velocity = 0,
  lastDrag = -1e9,
  calm = false,
  level = 0;
const lit: Record<Pass, number[]> = { tooth: [0, 0, 0, 0, 0, 0], implant: [0, 0, 0, 0] };
const labels = Object.fromEntries(
  (['tooth', 'implant'] as const).map((p) => [
    p,
    [...pin.querySelectorAll<HTMLElement>(`[data-pass="${p}"] li`)],
  ]),
) as Record<Pass, HTMLElement[]>;

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow() {
    if (level) return fallback('low-frame-rate');
    level = 1;
    loop.kick(1000);
  },
});

// ---- Stills, for when there is no 3D ------------------------------------------------
const showing = new WeakMap<HTMLImageElement, string>();
function still(m: 'treatments' | 'book', alt?: string) {
  const image = $<HTMLImageElement>('[data-still]', spots[m].slot);
  if (alt) image.alt = alt;
  // While 3D is live the pictures are hidden, so there is no need to fetch them.
  if (ready) return;
  const src = `${assets}still-${spots[m].show}.webp`;
  if ((showing.get(image) ?? new URL(image.src).pathname) === src) return;
  showing.set(image, src);
  const next = new Image();
  next.src = src;
  const swap = () => {
    if (showing.get(image) !== src) return;
    image.classList.add('is-changing');
    setTimeout(() => {
      if (showing.get(image) === src) image.src = src;
      image.classList.remove('is-changing');
    }, 160);
  };
  next.decode().then(swap, swap);
}

export const stage = {
  live: () => ready,
  // Plays what a treatment or an appointment does to the tooth.
  play(m: 'treatments' | 'book', show: Show, alt?: string) {
    const s = spots[m];
    s.show = show;
    s.stale = true;
    still(m, alt);
    if (!motion) return;
    motion.gsap.killTweensOf(s);
    s.polish = 1;
    if (ready && mode !== m) {
      s.t = 0;
      s.waiting = true;
      return;
    }
    run(s);
  },
  // Who is coming in, and when: the size of the tooth and the light on it.
  set(next: { size?: number; light?: string; calm?: boolean }) {
    const s = spots.book;
    if (next.size) s.size = next.size;
    if (next.light !== undefined) s.sun = LIGHT[next.light];
    if (next.calm !== undefined) calm = next.calm;
    s.stale = true;
    loop.kick(1800);
  },
  // One gentle polish, when a visit is booked.
  polish() {
    const s = spots.book;
    if (!motion) return;
    motion.gsap.killTweensOf(s);
    s.t = 1;
    s.polish = 0;
    motion.gsap.to(s, {
      polish: 1,
      duration: 1.8,
      ease: 'sine.inOut',
      onUpdate: () => loop.kick(200),
    });
  },
};
function run(s: Spot) {
  s.waiting = false;
  s.t = 0;
  // A nervous patient gets everything slower.
  const pace = s === spots.book && calm ? 1.35 : 1;
  motion!.gsap.to(s, {
    t: 1,
    duration: LASTS[s.show] * pace,
    delay: 0.15,
    ease: 'none',
    onUpdate: () => loop.kick(300),
  });
  loop.kick(1500);
}

// ---- Layers ----------------------------------------------------------------------------
const pass = (): Pass => (motion?.apart.second ? 'implant' : 'tooth');
function layersAt() {
  const { turn, explode } = motion!.apart;
  const now = pass();
  pin.dataset.at = now;
  const list = labels[now];
  const on = explode < 0.35 || turn <= 0 || turn >= list.length ? -1 : Math.floor(turn);
  for (const p of ['tooth', 'implant'] as const)
    labels[p].forEach((li, i) => li.toggleAttribute('data-on', p === now && i === on));
  pin.style.setProperty('--out', clamp(explode * 2 - 1).toFixed(3));
  pin.toggleAttribute('data-any', on >= 0);
  pin.dataset.active = String(on);
  loop.kick(400);
}
// Thin lines from each label to its part.
function placeLeaders() {
  const { explode } = motion!.apart;
  if (explode < 0.5) return void (leaders.innerHTML = '');
  const now = pass();
  const box = pin.getBoundingClientRect(),
    slot = spots.layers.slot.getBoundingClientRect();
  const active = Number(pin.dataset.active ?? -1);
  const lift = now === 'tooth' ? scene!.LIFT : scene!.IMPLANT_LIFT;
  let html = '';
  labels[now].forEach((li, i) => {
    const on = i === active;
    if (small() && !on) return;
    const id = li.dataset.layer!;
    const side = lift[id][0] < 0;
    const out = (v: number[], of: string) =>
      scene!.project(...(v.map((n, k) => n + lift[of][k] * explode) as [number, number, number]));
    const p = POINTS[now][id];
    // On a phone the upper parts are named from their left, level with the part
    // and above the gum, so the line has nothing to cross.
    const upper = small() && !side && id !== 'root' && id !== 'post';
    const at = out(upper ? [-p[0], p[1] * 0.4, p[2]] : p, id);
    const x = slot.left - box.left + at.x * slot.width,
      y = slot.top - box.top + at.y * slot.height;
    if (upper) {
      const floor =
        slot.top - box.top + out([-1, 0.4, 0.4], 'gum').y * slot.height - li.offsetHeight - 22;
      li.style.top = `${clamp(y - 17, now === 'implant' ? 112 : 84, Math.max(112, floor)).toFixed(0)}px`;
    } else li.style.top = '';
    const b = li.getBoundingClientRect();
    const right = b.left + b.width / 2 > box.left + box.width / 2;
    // On a phone the lower parts are named underneath, so their line goes straight up.
    const under = small() && !upper;
    const sx = right && !small() ? b.left - box.left - 14 : b.right - box.left + 10,
      sy = b.top - box.top + 17;
    const d = under
      ? `M${x} ${b.top - box.top - 8}L${x} ${y}`
      : `M${sx} ${sy}h${small() ? 2 : right ? -16 : 16}L${x} ${y}`;
    html += `<g${on ? ' class="on"' : ''}><path d="${d.replace(/-?\d+\.\d+/g, (n) => (+n).toFixed(1))}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 5 : 3.5}"/></g>`;
  });
  leaders.innerHTML = html;
}

// ---- Where the camera should be -----------------------------------------------------------
const between = (a: View, b: View, k: number): View => ({
  yaw: a.yaw + (b.yaw - a.yaw) * k,
  pitch: a.pitch + (b.pitch - a.pitch) * k,
  distance: a.distance + (b.distance - a.distance) * k,
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  z: a.z + (b.z - a.z) * k,
});
const CLOSE: View = { ...HERO, distance: 13.4, y: -0.2, pitch: 0.3, yaw: -0.3 };
function goal(m: Mode): View {
  if (m === 'hero') return between(HERO, CLOSE, motion?.hero.near ?? 0);
  if (m === 'layers')
    return between(WHOLE, (small() ? APART_SMALL : APART)[pass()], motion?.apart.explode ?? 0);
  return VIEWS[spots[m].show];
}
const need = (m: Mode) =>
  m === 'hero' ? NEED.hero : m === 'layers' ? (small() ? NEED.apartSmall : NEED.apart) : NEED.show;

function draw(m: Mode, now: number, dt: number) {
  const s = spots[m];
  const width = s.slot.clientWidth,
    height = s.slot.clientHeight;
  if (!width || !height) return 0;
  // Large screens are capped, so the widest scene costs no more than the others.
  const ratio = level ? 1 : Math.min(pixelRatio(), Math.sqrt(4.2e6 / (width * height)));
  const was = scene!.renderer.getSize(scene!.vector);
  if (was.x !== width || was.y !== height || scene!.renderer.getPixelRatio() !== ratio)
    scene!.size(width, height, ratio);

  const want = { ...goal(m), size: s.size };
  const k = s.fresh
    ? 1
    : 1 - Math.exp(-dt * (m === 'hero' || m === 'layers' ? 12 : calm && m === 'book' ? 2.6 : 4.2));
  let gap = 0;
  for (const key of Object.keys(want) as (keyof typeof want)[]) {
    const d = want[key] - s.seen[key];
    s.seen[key] += d * k;
    gap = Math.max(gap, Math.abs(d));
  }
  s.sun.forEach((v, i) => {
    const d = v - s.sunNow[i];
    s.sunNow[i] += d * (s.fresh ? 1 : 1 - Math.exp(-dt * 2.4));
    gap = Math.max(gap, Math.abs(d) * 0.2);
  });
  s.fresh = false;

  const { yaw, pitch, distance, x, y, z } = s.seen;
  const turning = m === 'hero' || m === 'book' || m === 'treatments';
  // On its plinth the tooth turns slowly from side to side; slower still when
  // somebody has told us they're nervous.
  const idle = turning
    ? Math.sin(now * (calm && m === 'book' ? 0.00022 : 0.00042)) * (m === 'hero' ? 0.3 : 0.12)
    : 0;
  Object.assign(scene!.view, {
    yaw,
    pitch,
    distance: distance * Math.max(1, need(m) / (width / height)),
    x,
    y,
    z,
    offsetX: m === 'layers' && !small() ? 0.035 : 0,
    offsetY: 0,
  });
  const apart = m === 'layers' && motion;
  const p = pass();
  if (apart) {
    const active = Number(pin.dataset.active ?? -1);
    lit[p].forEach((v, i) => {
      const to = active < 0 ? 0 : i === active ? 1 : -1;
      lit[p][i] += (to - v) * (1 - Math.exp(-dt * 9));
      gap = Math.max(gap, Math.abs(to - v) * 0.2);
    });
  }
  Object.assign(scene!.state, {
    treatment: s.show,
    t: s.t,
    size: s.seen.size,
    sun: s.sunNow,
    polish: m === 'hero' ? (motion?.hero.polish ?? 0) : s.polish,
    // Too fine to notice until the camera moves in.
    specks: m === 'hero' ? 0.62 * clamp((motion?.hero.near ?? 0) * 2.5) : 0,
    spin: m === mode ? spin + idle : idle,
    pass: apart ? p : '',
    explode: apart ? motion!.apart.explode : 0,
    lit: apart ? lit[p] : null,
  });
  scene!.render();
  return gap + (turning ? 1 : 0);
}
// Keeps a picture of the frame just drawn, for when the canvas moves on.
function keep(s: Spot) {
  if (!canvas || !canvas.width) return;
  s.snap.width = canvas.width;
  s.snap.height = canvas.height;
  s.snap.getContext('2d')!.drawImage(canvas, 0, 0);
  s.stale = false;
}

function tick(now: number, dt: number) {
  if (!scene || !canvas) return false;
  const best = pickAnchor(anchors, 0.02)?.dataset.anchor as Mode | undefined;
  if (best && best !== mode) {
    if (mode) {
      draw(mode, now, 0);
      keep(spots[mode]);
    }
    mode = best;
    spin = velocity = 0;
    spots[mode].slot.append(canvas);
    if (spots[mode].waiting) run(spots[mode]);
  }
  // Another box coming into view needs a picture of its own first.
  for (const a of anchors) {
    const m = a.dataset.anchor as Mode;
    if (m === mode || !spots[m].stale) continue;
    const r = a.getBoundingClientRect();
    if (r.top > innerHeight + 240 || r.bottom < -240) continue;
    draw(m, now, 1);
    keep(spots[m]);
  }
  if (!best || !mode) return false;
  const shown = visibleShare(spots[mode].slot.getBoundingClientRect());
  if (!shown) return false;
  const held = drags.some((z) => z.dragging());
  if (!held) {
    spin += velocity;
    velocity *= 0.93;
    if (Math.abs(velocity) < 0.0002) velocity = 0;
    if (now - lastDrag > 3200) {
      const rest = Math.round(spin / (2 * Math.PI)) * 2 * Math.PI;
      spin += (rest - spin) * Math.min(1, dt * 1.6);
      if (Math.abs(rest - spin) < 0.001) spin = 0;
    }
  }
  const gap = draw(mode, now, dt);
  if (mode === 'layers' && motion) placeLeaders();
  return gap > 0.002 || velocity !== 0 || spin !== 0;
}

// ---- Start, stop, fall back ------------------------------------------------------------------
// Back to still pictures. The pinned scenes shrink, so hold the reader's place.
function unpin() {
  if (root.dataset.scenes !== 'pinned') return;
  const at = [...document.querySelectorAll('main > section')].find(
    (s) => s.getBoundingClientRect().bottom > 80,
  );
  const top = at?.getBoundingClientRect().top ?? 0;
  motion?.stop();
  delete root.dataset.scenes;
  pin.removeAttribute('style');
  const hold = at?.matches('.hero, .layers') ? Math.max(top, -40) : top;
  if (at && scrollY > 0)
    scrollBy({ top: at.getBoundingClientRect().top - hold, behavior: 'instant' });
}
function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  unpin();
  leaders.innerHTML = '';
  scene?.dispose();
  scene = undefined;
  canvas?.remove();
  canvas = undefined;
  mode = '';
  for (const s of Object.values(spots)) s.snap.width = 0;
  still('treatments');
  still('book');
}
async function start() {
  if (scene || ready || reducedMotion.matches) return;
  // Ask for a real context first: without one, the 3D is never downloaded.
  const probe = webgl2() && document.createElement('canvas').getContext('webgl2');
  if (!probe || !root.dataset.scenes) return fallback('webgl-unavailable');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  try {
    const [{ createToothScene }, timelines] = await Promise.all([
      import('./scene'),
      import('./motion'),
    ]);
    if (reducedMotion.matches) return;
    motion = timelines;
    canvas = document.createElement('canvas');
    canvas.className = 'live';
    canvas.setAttribute('aria-hidden', 'true');
    const accent = getComputedStyle(root).getPropertyValue('--accent').trim();
    const made = await createToothScene(canvas, { assets, phone: phone.matches, accent });
    await made.prepare();
    if (reducedMotion.matches) return made.dispose();
    scene = made;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (ready) fallback('context-lost');
    });
    motion.heroScroll(heroTrack, () => loop.kick(300));
    motion.layersScroll(layer, layersAt);
    layersAt();
    ready = true;
    tick(performance.now(), 1 / 60);
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    loop.kick(2000);
  } catch (error) {
    console.warn(error);
    fallback('webgl-unavailable');
  }
}

// ---- Input -------------------------------------------------------------------------------------
addEventListener('scroll', () => loop.kick(400), { passive: true });
addEventListener('resize', () => {
  for (const s of Object.values(spots)) s.stale = true;
  loop.kick(500);
});
// Treatments that open or close move the scroll scene below them.
let settle = 0;
new ResizeObserver(() => {
  clearTimeout(settle);
  settle = window.setTimeout(() => motion?.refresh(), 120);
}).observe($('.treatments'));
const drags = [...document.querySelectorAll<HTMLElement>('[data-drag]')].map((zone) =>
  onDrag(zone, {
    ready: () => ready,
    start: () => {
      lastDrag = performance.now();
      loop.kick(800);
    },
    move: (dx) => {
      spin += dx * 0.008;
      velocity = dx * 0.0024;
      lastDrag = performance.now();
      loop.kick(800);
    },
    end: () => loop.kick(4500),
    key: (direction) => {
      velocity = direction * 0.045;
      lastDrag = performance.now();
      loop.kick(4500);
    },
  }),
);
// Switched to reduced motion while the page is open: still pictures from here on.
reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;
  fallback('reduced-motion');
  motion = undefined;
  root.dataset.three = 'static';
});

// The still already shows the tooth, so 3D (and its download) waits for the
// first scroll, touch, key or mouse move, or a few quiet seconds.
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
if (reducedMotion.matches) {
  root.dataset.three = 'static';
  root.dataset.fallback = 'reduced-motion';
} else if (!root.dataset.scenes) fallback('webgl-unavailable');
else {
  for (const type of WAKE) addEventListener(type, wake, { passive: true });
  setTimeout(wake, 3500);
}
