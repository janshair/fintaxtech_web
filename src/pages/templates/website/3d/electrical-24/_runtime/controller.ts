// Runs the single WebGL canvas. The board follows whichever [data-anchor] box
// is most in view, so HTML layout decides where the 3D goes. Nothing here hides
// content: stills stay in the page until 3D is live, and every control works
// without it. The loop, guards and input helpers are shared with the other 3D
// templates.
import type { CircuitId, createCircuits } from './circuits';
import type { BoardScene, PartId } from './scene';
import {
  distanceFor,
  REST,
  STILLS,
  VIEWS,
  type Pose,
  type StillName,
  type View,
  type ViewName,
} from './views';
import { parts } from '../../../../../../content/electrical-demo';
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

export type Mode = 'hero' | 'work' | 'inside' | 'book';
type Look = Pose & { view: ViewName; still: StillName };

const layer = document.querySelector<HTMLElement>('[data-stage]')!;
const assets = layer.dataset.assets!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
export const slotOf = (m: Mode) => anchors.find((a) => a.dataset.anchor === m)!;
const insideTrack = document.querySelector<HTMLElement>('[data-inside]')!;
const insidePin = insideTrack.querySelector<HTMLElement>('.inside-pin')!;
const leaders = insideTrack.querySelector<SVGSVGElement>('[data-leaders]')!;
const labels = [...insidePin.querySelectorAll<HTMLElement>('[data-part]')];
const nameNode = document.querySelector<HTMLElement>('.brand [data-business]')!;
const areaNode = document.querySelector<HTMLElement>('[data-area]')!;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

const looks: Record<Mode, Look> = {
  hero: { ...REST, view: 'hero', still: 'closed' },
  work: { ...REST, view: 'front', still: 'closed' },
  inside: { ...REST, view: 'inside', still: 'inside' },
  book: { ...REST, view: 'front', still: 'closed' },
};

let scene: BoardScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let ready = false,
  mode: Mode | '' = '',
  fresh = true, // jump to the first view instead of gliding to it
  userYaw = 0,
  velocity = 0,
  lastDrag = -1e9,
  level = 0,
  close = 0, // 1 while a close-up is on
  from: DOMRect | undefined,
  moved = 1;
let onMode: ((m: Mode) => void) | undefined;
let onTap: ((m: Mode, id: CircuitId | null) => void) | undefined;
let onFrame: ((m: Mode) => void) | undefined;

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow() {
    if (level) return fallback('low-frame-rate');
    level = 1;
    scene?.resize(innerWidth, innerHeight, 1);
    loop.kick(1000);
  },
});

export const stage = {
  live: () => ready,
  mode: () => mode,
  looks,
  kick: (ms = 300) => loop.kick(ms),
  // Change how one box shows the board. The still follows, for when 3D is off.
  show(m: Mode, next: Partial<Look>) {
    if (next.view && next.view !== looks[m].view && m === mode) userYaw = velocity = 0;
    Object.assign(looks[m], next);
    if (next.still) still(m);
    loop.kick(1200);
  },
  // The box is about to change shape: move there instead of cutting.
  glide() {
    if (!ready || !mode) return;
    from = slotOf(mode).getBoundingClientRect();
    moved = 0;
    loop.kick(1200);
  },
  tick: (done: readonly CircuitId[]) => (scene?.tick(done), loop.kick(300)),
  at: (id: CircuitId) => (ready ? scene!.at(id) : undefined),
  bind(circuits: ReturnType<typeof createCircuits>) {
    state = circuits;
    circuits.watch(({ id, on }) => {
      scene?.setCircuit(id, on);
      scene?.setTripped(circuits.tripped());
      loop.kick(700);
    });
  },
  onMode: (f: typeof onMode) => (onMode = f),
  onTap: (f: typeof onTap) => (onTap = f),
  onFrame: (f: typeof onFrame) => (onFrame = f),
  // Which box is in view. Runs with or without 3D, so the map keeps up too.
  locate() {
    const best = pickAnchor(anchors, 0.2)?.dataset.anchor as Mode | undefined;
    if (best && best !== mode) {
      const old = mode && ready ? slotOf(mode).getBoundingClientRect() : undefined;
      // Too far apart to glide between: just be there.
      from = old && old.bottom > -200 && old.top < innerHeight + 200 ? old : undefined;
      moved = from ? 0 : 1;
      mode = best;
      userYaw = velocity = 0;
      layer.dataset.mode = mode;
      onMode?.(mode);
    }
    return best;
  },
};
let state: ReturnType<typeof createCircuits> | undefined;

function still(m: Mode) {
  const img = slotOf(m).querySelector<HTMLImageElement>('.poster')!;
  const name = looks[m].still;
  img.alt = STILLS[name].alt;
  // While 3D is live the pictures are hidden, so there is no need to fetch them.
  if (ready) return;
  const src = `${assets}${name}.webp`;
  if (!img.src.endsWith(src)) {
    img.removeAttribute('srcset');
    img.src = src;
  }
}

// One scroll through the board: the door opens, the cover comes away, the
// parts draw apart, each has its turn, and everything goes back together.
let active = -1;
function insideAt(p: number) {
  const look = looks.inside;
  look.open = ease(clamp((p - 0.01) / 0.09)) * ease(clamp((1 - p) / 0.05));
  look.lift = clamp((p - 0.08) / 0.12) * clamp((0.98 - p) / 0.08);
  look.explode = ease(clamp((p - 0.19) / 0.1)) * ease(clamp((0.92 - p) / 0.07));
  const turn = (p - 0.27) / (0.86 - 0.27);
  const next = turn < 0 || turn >= 1 ? -1 : Math.floor(turn * parts.length);
  insidePin.toggleAttribute('data-finished', turn >= 1);
  if (next === active) return;
  active = next;
  scene?.light(next < 0 ? null : (parts[next].id as PartId));
  labels.forEach((li, i) => li.toggleAttribute('data-active', i === next));
}

const box = { left: 0, top: 0, width: 1, height: 1 };
function tick(now: number, dt: number) {
  const best = stage.locate();
  if (!best || !scene) {
    if (canvas) canvas.style.opacity = '0';
    return false;
  }
  canvas!.style.opacity = '';
  const small = innerWidth <= 900;
  const r = slotOf(best).getBoundingClientRect();
  moved = Math.min(1, moved + dt / 0.65);
  const t = from && moved < 1 ? ease(moved) : 1;
  for (const key of ['left', 'top', 'width', 'height'] as const)
    box[key] = from && t < 1 ? mix(from[key], r[key], t) : r[key];

  if (best === 'inside') insideAt(trackProgress(insideTrack));
  else if (active >= 0) {
    active = -1;
    scene.light(null);
  }
  const look = looks[best];
  for (const key of ['open', 'lift', 'explode', 'era', 'ev', 'outside'] as const)
    scene.goal[key] = look[key];

  const inside =
    active > 0
      ? 'insideClose'
      : active === 0
        ? 'insideChart'
        : look.open < 0.4
          ? 'insideShut'
          : 'insidePhone';
  const v: View = VIEWS[best === 'inside' && small ? inside : look.view];
  const held = drag.some((z) => z.dragging());
  if (!held) {
    userYaw += velocity;
    velocity *= 0.92;
    if (Math.abs(velocity) < 0.0002) velocity = 0;
    if (now - lastDrag > 3500) {
      const rest = Math.round(userYaw / (2 * Math.PI)) * 2 * Math.PI;
      userYaw += (rest - userYaw) * Math.min(1, dt * 1.8);
      if (Math.abs(rest - userYaw) < 0.001) userYaw = 0;
    }
  }
  // On its plinth in the hero, the board turns slowly from side to side.
  const idle = best === 'hero' && !held ? Math.sin(now * 0.00042) * 0.13 : 0;
  scene.view.yaw = v.yaw + userYaw + idle;
  scene.view.pitch = v.pitch;
  // Beside its drawing on a phone, the board is worth more room than its door.
  const pin = best === 'work' || best === 'book' ? slotOf(best).closest<HTMLElement>('.pin') : null;
  const near = small && pin && look.view !== 'row' ? 0.93 : 1;
  scene.view.distance = distanceFor({ ...v, wide: v.wide * near }, r.width / r.height);
  scene.view.target.set(...v.target);
  const busy = scene.update(dt, fresh);
  fresh = false;
  scene.frameTo(box);
  // A close-up stays inside its box, like a photograph. And on phones the
  // controls scroll under the pinned board, so it stops there too.
  const wantClose = look.view === 'row' ? 1 : 0;
  close =
    Math.abs(wantClose - close) < 0.01 ? wantClose : mix(close, wantClose, 1 - Math.exp(-dt * 8));
  const edge = small && pin ? Math.max(0, innerHeight - pin.getBoundingClientRect().bottom) : 0;
  const cut = [
    box.top * close,
    (innerWidth - box.left - box.width) * close,
    Math.max(edge, (innerHeight - box.top - box.height) * close),
    box.left * close,
  ].map((n) => `${Math.max(0, n).toFixed(1)}px`);
  canvas!.style.clipPath =
    edge || close ? `inset(${cut.join(' ')} round ${(close * 10).toFixed(1)}px)` : '';
  scene.render();
  placeLeaders(best, small);
  onFrame?.(best);
  return (
    busy || close !== wantClose || moved < 1 || best === 'hero' || velocity !== 0 || userYaw !== 0
  );
}

// Thin lines from each label to its part.
function placeLeaders(m: Mode, small: boolean) {
  const share = scene!.state.explode;
  leaders.style.opacity = m === 'inside' && moved >= 1 ? String(clamp(share * 1.6 - 0.5)) : '0';
  insidePin.style.setProperty('--out', m === 'inside' ? share.toFixed(3) : '0');
  if (m !== 'inside' || share < 0.3) return;
  const pin = insidePin.getBoundingClientRect();
  let html = '';
  for (const li of labels) {
    const on = li.hasAttribute('data-active');
    if (small && !on) continue;
    const to = scene!.touch(li.dataset.part as PartId);
    const b = li.getBoundingClientRect(),
      side = li.dataset.from;
    const x = to.x - pin.left,
      y = to.y - pin.top;
    let start: [number, number], knee: [number, number];
    if (small || side === 'below') {
      const at = small ? clamp(x, 24, pin.width - 24) : b.left - pin.left + 6;
      start = [at, b.top - pin.top - 8];
      knee = [at, start[1] - (small ? 10 : 22)];
    } else if (side === 'above') {
      const at = b.left - pin.left + 6;
      start = [at, b.bottom - pin.top + 8];
      knee = [at, start[1] + 18];
    } else {
      start = [b.left - pin.left - 12, b.top - pin.top + 15];
      knee = [start[0] - 26, start[1]];
    }
    html += `<g${on ? ' class="on"' : ''}><path d="M${start.map(Math.round).join(' ')}L${knee.map(Math.round).join(' ')}L${x.toFixed(1)} ${y.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 5 : 3}"/></g>`;
  }
  leaders.innerHTML = html;
}

// ---- Start, stop, fall back --------------------------------------------------------
function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  leaders.style.opacity = '0';
  scene?.dispose();
  scene = undefined;
  canvas?.remove();
  canvas = undefined;
  (Object.keys(looks) as Mode[]).forEach(still);
  dispatchEvent(new Event('board-still'));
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
    const [{ createBoardScene }] = await Promise.all([
      import('./scene'),
      // Labels are painted in these faces: wait for them.
      ...['"Special Gothic Condensed One"', '"Patrick Hand"', '"Reddit Sans"'].map((f) =>
        document.fonts.load(`40px ${f}`).catch(() => undefined),
      ),
    ]);
    if (reducedMotion.matches) return;
    canvas = document.createElement('canvas');
    layer.append(canvas);
    const made = await createBoardScene(canvas, {
      base: assets,
      mobile: phone.matches,
      wall: getComputedStyle(root).getPropertyValue('--accent').trim() || '#0f5a43',
    });
    scene = made;
    made.resize(innerWidth, innerHeight, pixelRatio());
    named();
    if (state) {
      for (const [id, on] of Object.entries(state.on)) made.setCircuit(id as CircuitId, on, true);
      made.setTripped(state.tripped());
    }
    await made.prepare();
    if (scene !== made) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (ready) fallback('context-lost');
    });
    ready = true;
    fresh = true;
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    loop.kick(2000);
    dispatchEvent(new Event('board-live'));
  } catch (error) {
    console.warn(error);
    fallback('webgl-unavailable');
  }
}
// The business name and area, printed on the door.
let printed = '';
function named() {
  const words = [nameNode.textContent?.trim() ?? '', areaNode.textContent?.trim() ?? ''] as const;
  if (!scene || printed === words.join('|')) return;
  printed = words.join('|');
  scene.setName(...words);
  loop.kick(300);
}
const renamed = new MutationObserver(named);
for (const node of [nameNode, areaNode])
  renamed.observe(node, { childList: true, characterData: true, subtree: true });

// ---- Input ------------------------------------------------------------------------
addEventListener(
  'scroll',
  () => {
    if (ready) loop.kick(500);
    else stage.locate();
  },
  { passive: true },
);
addEventListener('resize', () => {
  scene?.resize(innerWidth, innerHeight, level ? 1 : pixelRatio());
  loop.kick(400);
});
const zones = [...document.querySelectorAll<HTMLElement>('[data-drag]')];
const drag = zones.map((zone) =>
  onDrag(zone, {
    ready: () => ready,
    start: () => {
      lastDrag = performance.now();
      loop.kick(800);
    },
    move: (dx) => {
      userYaw += dx * 0.008;
      velocity = dx * 0.0025;
      lastDrag = performance.now();
      loop.kick(800);
    },
    end: () => loop.kick(4500),
    key: (direction) => {
      velocity = direction * 0.04;
      lastDrag = performance.now();
      loop.kick(4500);
    },
  }),
);
// A press that doesn't move is a tap on a breaker.
for (const zone of zones) {
  let press: { x: number; y: number } | undefined;
  zone.addEventListener('pointerdown', (e) => (press = { x: e.clientX, y: e.clientY }));
  zone.addEventListener('pointerup', (e) => {
    if (press && ready && mode && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 9) {
      velocity = 0;
      onTap?.(mode, scene!.pick(e.clientX, e.clientY));
    }
    press = undefined;
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && ready && !drag.some((z) => z.dragging()))
      zone.toggleAttribute('data-over', !!scene!.pick(e.clientX, e.clientY));
  });
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    fallback('reduced-motion');
    root.dataset.three = 'static';
  } else void start();
});

// The still already shows the board, so 3D (and its download) waits for the
// first scroll, touch, key or mouse move, or a few quiet seconds.
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
for (const type of WAKE) addEventListener(type, wake, { passive: true });
setTimeout(wake, 3500);
