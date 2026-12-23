// Runs the single WebGL canvas. The roof follows whichever [data-anchor] box is
// most in view, so HTML layout decides where the 3D goes. Nothing here hides
// content: stills stay in the page until 3D is live, and every control works
// without it. The loop, guards and input helpers are shared with the other 3D
// templates.
import type { Area, Fault, Hit, RoofKind, RoofScene, Weather } from './scene';
import { STILLS, VIEWS, type StillName, type ViewName } from './views';
import points from './still-points.json';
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

export type Mode = 'hero' | 'services' | 'layers' | 'book';
// What the page wants shown in one of its four boxes.
export type Show = {
  kind: RoofKind;
  view: ViewName;
  weather: Weather;
  faults: Fault[];
  marker?: Fault; // the fault with a marker to tap
  window?: boolean;
  line?: string; // second line on the name sign
  cross?: Hit | null;
  tappable?: boolean;
};
type Points = Record<string, { areas: Record<Area, number[]>; faults: Record<Fault, number[]> }>;
const stillPoints = points as unknown as Points;

const layer = document.querySelector<HTMLElement>('[data-stage]')!;
const assets = layer.dataset.assets!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const slotOf = (m: Mode) => anchors.find((a) => a.dataset.anchor === m)!;
const layersTrack = document.querySelector<HTMLElement>('[data-layers]')!;
const layersPin = layersTrack.querySelector<HTMLElement>('.under-pin')!;
const leaders = layersTrack.querySelector<SVGSVGElement>('[data-leaders]')!;
const nameNode = document.querySelector<HTMLElement>('.brand [data-business]')!;
const flatCross = document.querySelector<HTMLElement>('[data-flat-cross]')!;

const clear: Show = { kind: 'slate', view: 'whole', weather: 'rain', faults: [] };
const shows: Record<Mode, Show> = {
  hero: { ...clear, faults: ['slip'], marker: 'slip' },
  services: { ...clear, view: 'slip', faults: ['slip'], marker: 'slip' },
  layers: { ...clear, view: 'layers', weather: 'sun' },
  book: clear,
};

let lib: typeof import('./scene') | undefined;
let scene: RoofScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let ready = false,
  mode: Mode | '' = '',
  applied: Show | undefined,
  crossShown: Hit | null | undefined,
  shownName = '',
  userYaw = 0,
  velocity = 0,
  lastDrag = -1e9,
  // Eased camera: yaw, pitch, distance and target.
  eye = [0, 0, 0, 0, 0, 0],
  // Where the picture sits on screen, easing between two boxes on a change.
  from: DOMRect | undefined,
  moved = 1,
  // 1 while a close-up is on: its edges fade out instead of running under text.
  vignette = 0,
  slowness = 0,
  heavyFrames = 0;
let tapped: ((hit: Hit) => void) | undefined;
// The box holding the focus until its marker can be seen.
let waiting: HTMLElement | undefined;

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow: struggle,
});
// First ask less of a slow device; if that doesn't help, use the stills.
function struggle() {
  slowness++;
  heavyFrames = 0;
  if (slowness > 1) return fallback('low-frame-rate');
  scene?.lighten();
  scene?.resize(innerWidth, innerHeight, 1);
  loop.kick(1000);
}

export const stage = {
  live: () => ready,
  // `mended` is a fault that has just been fixed, so it plays its repair;
  // anything else that goes away is simply not there in the next view.
  show(m: Mode, next: Show, mended?: Fault) {
    shows[m] = next;
    if (ready && m === mode) apply(mended);
    still(m);
    loop.kick(1200);
  },
  focusMarker(slot: HTMLElement) {
    const marker = slot.querySelector<HTMLElement>('[data-marker]')!;
    if (!ready && !marker.hidden) return marker.focus({ preventScroll: true });
    slot.focus({ preventScroll: true });
    waiting = slot;
    loop.kick(1500);
  },
  // Taps and clicks on the roof, live or still.
  onTap(callback: (hit: Hit) => void) {
    tapped = callback;
  },
  areaHit: (area: Area, kind: RoofKind): Hit =>
    lib ? lib.AREA_AT[area](kind) : { area, p: [0, 0, 0], n: [0, 1, 0] },
};

// ---- Stills ----------------------------------------------------------------
export function stillName(m: Mode, s: Show): StillName {
  if (m === 'layers') return `layers-${s.kind}`;
  if (s.window) return 'window';
  if (s.view in { slip: 1, gutter: 1, flashing: 1, moss: 1 } && s.kind === 'slate')
    return `${s.view as Fault}-${s.faults.includes(s.view as Fault) ? 'before' : 'after'}`;
  if (s.kind === 'slate' && s.faults[0] === 'slip' && s.weather !== 'sun') return 'hero';
  return `${s.kind}-${s.weather === 'sun' ? 'sun' : 'rain'}`;
}
const ALT: Record<string, string> = {
  hero: 'A cut-away slate roof in the rain. One slate has slipped out of line, and water drips into a bucket underneath.',
  'slate-rain':
    'A cut-away slate roof in the rain. The water runs into the gutter and out of the downpipe.',
  'slate-sun': 'A cut-away slate roof in the sun.',
  'tile-rain': 'A cut-away clay tile roof in the rain.',
  'tile-sun': 'A cut-away clay tile roof in the sun.',
  'flat-rain': 'A cut-away flat rubber roof against a brick wall, in the rain.',
  'flat-sun': 'A cut-away flat rubber roof against a brick wall, in the sun.',
  'slip-before': 'Close up of a slate that has slipped down the roof.',
  'slip-after': 'The same slate back in its course.',
  'gutter-before': 'Leaves blocking the gutter. Rain spills over the front and down the wall.',
  'gutter-after': 'The gutter cleared. Rain runs away down the downpipe.',
  'flashing-before': 'The lead at the foot of the chimney, split down the middle.',
  'flashing-after': 'New lead dressed down over the slates at the foot of the chimney.',
  'moss-before': 'Moss growing along the edges of the slates.',
  'moss-after': 'The slates, clear of moss.',
  window: 'A roof window set into the slates, with lead below it.',
  'layers-slate': 'The slate roof pulled apart into its layers, with clear gaps between them.',
  'layers-tile': 'The tiled roof pulled apart into its layers, with clear gaps between them.',
  'layers-flat': 'The flat roof pulled apart into its layers, with clear gaps between them.',
};
function still(m: Mode) {
  const s = shows[m],
    slot = slotOf(m),
    name = stillName(m, s),
    img = slot.querySelector<HTMLImageElement>('.poster')!;
  img.alt = ALT[name];
  img.toggleAttribute('data-close', /before|after|window/.test(name));
  // While 3D is live the pictures are hidden, so there is no need to fetch them.
  if (ready) return;
  const src = `${assets}${name}.webp`;
  if (!img.src.endsWith(src)) {
    img.removeAttribute('srcset');
    img.src = src;
  }
  const at = stillPoints[name];
  const marker = slot.querySelector<HTMLButtonElement>('[data-marker]');
  if (marker) {
    marker.hidden = !s.marker || !at;
    if (s.marker && at) place(marker, slot, at.faults[s.marker]);
  }
  if (m === 'book') {
    const spot = s.cross && at && (s.cross.still ?? at.areas[s.cross.area]);
    flatCross.hidden = !spot;
    if (spot) place(flatCross, slot, spot);
  }
}
// The picture is fitted inside its box; a point on it is a share of its size.
function pictureBox(slot: HTMLElement) {
  const w = slot.clientWidth,
    h = slot.clientHeight,
    k = Math.min(w / 4, h / 3);
  return { x: (w - k * 4) / 2, y: (h - k * 3) / 2, w: k * 4, h: k * 3 };
}
function place(node: HTMLElement, slot: HTMLElement, [x, y]: number[]) {
  const b = pictureBox(slot);
  node.style.left = `${b.x + x * b.w}px`;
  node.style.top = `${b.y + y * b.h}px`;
}

// ---- Live ------------------------------------------------------------------
const FAULTS: Fault[] = ['slip', 'gutter', 'flashing', 'moss'];
function apply(mended?: Fault) {
  if (!scene || !mode) return;
  const s = shows[mode];
  const first = !applied;
  scene.setWeather(s.weather, first);
  for (const id of FAULTS) {
    const on = s.faults.includes(id);
    // Things go wrong in view; what isn't being mended just isn't there.
    scene.setFault(id, on, first || (!on && id !== mended));
  }
  scene.setWindow(!!s.window);
  if (s.kind !== (applied?.kind ?? scene.kind()))
    void scene.setKind(s.kind, !first && mode !== 'layers').then(() => loop.kick(600));
  if (s.cross !== crossShown) scene.setCross((crossShown = s.cross) ?? null);
  sign();
  applied = s;
}
function sign() {
  const line = mode ? shows[mode].line : '';
  const key = nameNode.textContent + '|' + line;
  if (key === shownName) return;
  shownName = key;
  scene?.setName(nameNode.textContent?.trim() ?? '', line ?? '');
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
// How the picture is framed right now: the box, or part way between two.
function frameBox(r: DOMRect) {
  if (!from || moved >= 1) return r;
  const t = smooth(moved);
  return {
    left: mix(from.left, r.left, t),
    top: mix(from.top, r.top, t),
    width: mix(from.width, r.width, t),
    height: mix(from.height, r.height, t),
  };
}
function goalEye(now: number, aspect: number) {
  const s = shows[mode as Mode];
  const v = VIEWS[s.view];
  // A slow turn while nobody is touching it; the close-ups only breathe.
  const wide = mode === 'hero' && s.view === 'whole';
  const sway =
    now < lastDrag + 2500
      ? 0
      : wide
        ? Math.sin(now * 0.00026) * 0.3
        : mode === 'layers'
          ? 0
          : Math.sin(now * 0.0004) * 0.05;
  const back = Math.max(1, (mode === 'layers' ? 0.88 : 1.16) / aspect);
  if (mode !== 'layers') return [v.yaw + sway, v.pitch, v.distance * back, ...v.target];
  // Closed up it can come nearer; it needs the room once it opens.
  const open = scene!.state.explode;
  const [x, y, z] = v.target;
  return [v.yaw, v.pitch, v.distance * back * mix(0.8, 1, open), x, mix(0.98, y, open), z];
}
function tick(now: number, dt: number) {
  const best = pickAnchor(anchors, 0.2);
  if (!best || !scene) {
    if (canvas) canvas.style.opacity = '0';
    return false;
  }
  canvas!.style.opacity = '';
  const next = best.dataset.anchor as Mode;
  const r = best.getBoundingClientRect();
  if (next !== mode) {
    from = mode ? slotOf(mode).getBoundingClientRect() : undefined;
    moved = from ? 0 : 1;
    mode = next;
    userYaw = velocity = 0;
    layer.dataset.mode = mode;
    apply();
    for (const a of anchors)
      if (a !== best) a.querySelector('[data-marker]')?.toggleAttribute('hidden', true);
  }
  if (nameNode.textContent) sign();
  moved = Math.min(1, moved + dt / 0.7);

  // Camera.
  const goal = goalEye(now, r.width / r.height);
  if (!drag.some((d) => d.dragging())) {
    userYaw += velocity;
    velocity *= 0.92;
    if (now - lastDrag > 3200)
      userYaw +=
        (Math.round(userYaw / (2 * Math.PI)) * 2 * Math.PI - userYaw) * Math.min(1, dt * 1.8);
  }
  const ease = 1 - Math.exp(-dt * (applied && eye[2] ? 3.4 : 1e3));
  let moving = 0;
  goal.forEach((g, i) => {
    const d = (g - eye[i]) * ease;
    eye[i] += d;
    moving += Math.abs(g - eye[i]);
  });
  scene.view.yaw = eye[0] + userYaw;
  scene.view.pitch = eye[1];
  scene.view.distance = eye[2];
  scene.view.target.set(eye[3], eye[4], eye[5]);

  // Pulling apart.
  const p = mode === 'layers' ? trackProgress(layersTrack) : 0;
  const open = mode === 'layers' ? explodeAt(p) : 0;
  scene.state.explode += (open - scene.state.explode) * (1 - Math.exp(-dt * 12));
  if (Math.abs(open - scene.state.explode) < 0.002) scene.state.explode = open;
  const list = [
    ...layersPin.querySelectorAll<HTMLElement>('[data-layer-list]:not([hidden]) [data-layer]'),
  ];
  const active =
    open > 0.6
      ? Math.min(list.length - 1, Math.max(0, Math.floor(((p - 0.27) / 0.45) * list.length)))
      : -1;
  scene.state.active = active < 0 ? '' : list[active].dataset.layer!;
  layersPin.dataset.open = open > 0.6 ? 'true' : 'false';
  list.forEach((li, i) => li.toggleAttribute('data-active', i === active));

  const busy = scene.update(dt);
  const box = frameBox(r);
  scene.frameTo(box, innerWidth, innerHeight);
  // On phones the booking controls scroll under the pinned roof.
  const pinned =
    mode === 'book' &&
    getComputedStyle(best.parentElement!).position === 'sticky' &&
    innerWidth <= 900;
  canvas!.style.clipPath = pinned
    ? `inset(${Math.max(0, r.top)}px 0 ${Math.max(0, innerHeight - r.bottom)}px 0)`
    : '';
  const close = !['whole', 'flat', 'tap', 'layers', 'layersFlat'].includes(shows[mode].view);
  vignette =
    Math.abs(Number(close) - vignette) < 0.01
      ? Number(close)
      : mix(vignette, Number(close), 1 - Math.exp(-dt * 7));
  feather(box);
  const t0 = performance.now();
  scene.render();
  heavyFrames = performance.now() - t0 > 100 ? heavyFrames + 1 : 0;
  if (heavyFrames >= 3) {
    slowness = 2;
    fallback('slow-rendering');
    return false;
  }
  placeMarker(best, r);
  placeLeaders(list);
  return (
    busy ||
    moving > 0.004 ||
    moved < 1 ||
    scene.state.explode !== open ||
    Math.abs(velocity) > 0.0006 ||
    mode !== 'layers'
  );
}

function feather(b: { left: number; top: number; width: number; height: number }) {
  if (!vignette) {
    if (canvas!.style.maskImage) canvas!.style.maskImage = '';
    return;
  }
  const out = `rgb(0 0 0 / ${(1 - vignette).toFixed(3)})`;
  const run = (from: number, size: number, edge: number) =>
    `${out} ${from - 24}px, #000 ${from + edge}px, #000 ${from + size - edge}px, ${out} ${from + size + 24}px`;
  canvas!.style.maskImage = `linear-gradient(90deg, ${run(b.left, b.width, innerWidth < 700 ? 0 : 60)}), linear-gradient(${run(b.top, b.height, 40)})`;
  canvas!.style.maskComposite = 'intersect';
}

const at = (p: [number, number, number], part?: string) => {
  const v = scene!.point(p, part);
  return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
};
function placeMarker(slot: HTMLElement, r: DOMRect) {
  const marker = slot.querySelector<HTMLButtonElement>('[data-marker]');
  if (!marker || !lib) return;
  const id = shows[mode as Mode].marker;
  const kind = shows[mode as Mode].kind;
  // Hidden while the problem is round the back.
  const n = id && lib.FAULT_AT[id](kind);
  const front = n && scene!.facing(n, [0, 0.5, 0.85]) > 0.12;
  const wasFocused = marker === document.activeElement;
  marker.hidden = !front;
  if (!front) {
    if (wasFocused && id) stage.focusMarker(slot);
    return;
  }
  // The camera has come round to it: hand the focus on, unless it has moved.
  if (waiting === slot) {
    waiting = undefined;
    if (document.activeElement === slot) marker.focus({ preventScroll: true });
  }
  const q = at(n);
  marker.style.left = `${q.x - r.left}px`;
  marker.style.top = `${q.y - r.top}px`;
}

// A spot on each part for its leader line, before the roof comes apart.
const TIPS: Record<string, Record<string, [number, number, number]>> = {
  pitched: {
    slates: [0.8, 1.15, 0.25],
    battens: [-0.97, 1.562, -0.32],
    membrane: [-0.93, 1.43, -0.23],
    insulation: [-0.9, 1.2, 0.0],
    rafters: [-0.975, 0.98, 0.2],
    flashing: [0.86, 1.36, 0.04],
    eaves: [1.02, 0.7, 0.7],
  },
  flat: {
    membrane: [0.86, 0.985, 0.2],
    insulation: [-0.99, 0.92, 0.35],
    vapour: [0.96, 0.858, 0.55],
    deck: [-0.99, 0.853, 0.2],
    joists: [-0.99, 0.76, 0.35],
  },
};
function placeLeaders(list: HTMLElement[]) {
  const wide = innerWidth > 1040;
  const show = mode === 'layers' && wide && scene!.state.explode > 0.55;
  leaders.style.opacity = show ? '1' : '0';
  if (!show || !list.length) return;
  const pin = layersPin.getBoundingClientRect();
  const kind = shows.layers.kind === 'flat' ? 'flat' : 'pitched';
  let html = '';
  for (const li of list) {
    const tip = TIPS[kind][li.dataset.layer!];
    const q = at(tip, li.dataset.layer);
    const b = li.getBoundingClientRect();
    const left = li.dataset.side === 'left';
    const x0 = (left ? b.right + 10 : b.left - 14) - pin.left,
      y0 = b.top + 14 - pin.top,
      x1 = q.x - pin.left,
      y1 = q.y - pin.top;
    const knee = x0 + (left ? 26 : -26);
    html += `<g${li.hasAttribute('data-active') ? ' class="on"' : ''}><path d="M${x0.toFixed(1)} ${y0.toFixed(1)}H${knee.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4"/></g>`;
  }
  leaders.innerHTML = html;
}

// ---- Start, stop, fall back ------------------------------------------------
function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  leaders.style.opacity = '0';
  delete layersPin.dataset.open;
  scene?.dispose();
  scene = undefined;
  applied = undefined;
  crossShown = undefined;
  shownName = '';
  mode = '';
  canvas?.remove();
  canvas = undefined;
  (Object.keys(shows) as Mode[]).forEach(still);
}
function resize() {
  if (scene) {
    scene.resize(innerWidth, innerHeight, slowness ? 1 : pixelRatio());
    loop.kick(400);
  } else (Object.keys(shows) as Mode[]).forEach(still);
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
    lib = await import('./scene');
    if (reducedMotion.matches) return;
    // The name sign is painted in the display face: wait for it.
    await Promise.all(
      ['70px "Dela Gothic One"', '600 40px "Work Sans"'].map((f) =>
        document.fonts.load(f).catch(() => undefined),
      ),
    );
    canvas = document.createElement('canvas');
    layer.append(canvas);
    const made = await lib.createRoofScene(canvas, { base: assets, mobile: phone.matches });
    scene = made;
    scene.resize(innerWidth, innerHeight, pixelRatio());
    const best = pickAnchor(anchors, 0.05);
    const firstKind = shows[(best?.dataset.anchor as Mode) ?? 'hero'].kind;
    await scene.setKind(firstKind);
    await scene.prepare();
    if (scene !== made) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      // Our own fallback also drops the context; keep its reason.
      if (ready) fallback('context-lost');
    });
    ready = true;
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    flatCross.hidden = true;
    loop.kick(2000);
  } catch (error) {
    console.warn(error);
    fallback('webgl-unavailable');
  }
}

new MutationObserver(() => loop.kick(300)).observe(nameNode, {
  childList: true,
  characterData: true,
  subtree: true,
});

// ---- Input -----------------------------------------------------------------
addEventListener('scroll', () => loop.kick(700), { passive: true });
addEventListener('resize', resize);
const drag = [...document.querySelectorAll<HTMLElement>('[data-drag]')].map((zone) =>
  onDrag(zone, {
    ready: () => ready,
    start: () => {
      lastDrag = performance.now();
      loop.kick(800);
    },
    move: (dx) => {
      userYaw -= dx * 0.008;
      velocity = -dx * 0.003;
      lastDrag = performance.now();
      loop.kick(800);
    },
    end: () => loop.kick(1600),
    key: (direction) => {
      velocity = -direction * 0.045;
      lastDrag = performance.now();
      loop.kick(1600);
    },
  }),
);
// Markers sit inside a drag zone: a press on one is a tap, never a spin.
for (const marker of document.querySelectorAll('[data-marker]'))
  marker.addEventListener('pointerdown', (event) => event.stopPropagation());

// A press that doesn't move is a tap on the roof.
const bookSlot = slotOf('book');
let press: { x: number; y: number; at: number } | undefined;
bookSlot.addEventListener('pointerdown', (event) => {
  press = { x: event.clientX, y: event.clientY, at: performance.now() };
});
bookSlot.addEventListener('pointerup', (event) => {
  const p = press;
  press = undefined;
  if (!p || !tapped || !shows.book.tappable) return;
  if (Math.hypot(event.clientX - p.x, event.clientY - p.y) > 9 || performance.now() - p.at > 700)
    return;
  velocity = 0;
  const hit = ready ? hitLive(event) : hitStill(event);
  if (hit) tapped(hit);
});
function hitLive(event: PointerEvent) {
  return (
    scene?.pick((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2) ?? null
  );
}
// On a still, the nearest named part to the tap.
function hitStill(event: PointerEvent): Hit | null {
  const s = shows.book,
    name = stillName('book', s),
    map = stillPoints[name];
  if (!map) return null;
  const b = pictureBox(bookSlot),
    r = bookSlot.getBoundingClientRect();
  const x = (event.clientX - r.left - b.x) / b.w,
    y = (event.clientY - r.top - b.y) / b.h;
  if (x < 0.03 || x > 0.97 || y < 0.03 || y > 0.97) return null;
  const fits: Area[] =
    STILLS[name].kind === 'flat'
      ? ['flat', 'gutter', 'ceiling']
      : ['ridge', 'slope', 'chimney', 'gutter', 'ceiling'];
  const area = fits
    .map((a) => ({
      a,
      d: Math.hypot(
        (map.areas[a][0] - x) * (a === 'slope' ? 0.6 : 1.33),
        (map.areas[a][1] - y) * (a === 'slope' ? 0.6 : 1),
      ),
    }))
    .sort((p, q) => p.d - q.d)[0].a;
  return { area, p: [0, 0, 0], n: [0, 1, 0], still: [x, y] };
}
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    fallback('reduced-motion');
    root.dataset.three = 'static';
  } else void start();
});

// The still already shows the roof, so 3D (and its download) waits for the
// first scroll, touch, key or mouse move, or a few quiet seconds.
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
for (const type of WAKE) addEventListener(type, wake, { passive: true });
setTimeout(wake, 5000);
