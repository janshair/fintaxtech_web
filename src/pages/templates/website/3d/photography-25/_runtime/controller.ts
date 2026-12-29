// Runs the single WebGL canvas. The camera follows whichever [data-anchor] box
// is most in view, so HTML layout decides where the 3D goes. Nothing here hides
// content: stills stay in the page until 3D is live, and every control works
// without it. The loop, guards and input helpers are shared with the other 3D
// templates.
import type { CameraScene } from './scene';
import type { LensId, PhotoId } from '../../../../../../content/photography-demo';
import type { LookId } from './looks';
import { cropOf } from './plan';
import { play } from './sound';
import points from './still-points.json';
import { ABOVE, along, ASPECT, BACK, BLADES, EDGE, FRONT, type View } from './views';
import {
  createRenderLoop,
  onDrag,
  phone,
  pickAnchor,
  pixelRatio,
  reducedMotion,
  root,
  startWhenIdle,
  webgl2,
} from '../../../../../../lib/three-template/runtime';

export type Mode = 'hero' | 'work' | 'inside' | 'plan';
type Pose = {
  yaw: number;
  pitch: number;
  distance: number;
  x: number;
  y: number;
  z: number;
  open: number;
  zoom: number;
};
type Screen = { photo: PhotoId; look: LookId; gold: boolean };

const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) =>
  from.querySelector<T>(s)!;
const layer = $('[data-stage]');
const assets = layer.dataset.assets!;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
export const slotOf = (m: Mode) => anchors.find((a) => a.dataset.anchor === m)!;
const heroTrack = $('[data-hero]');
const heroPin = $('.hero-pin');
const heroPhoto = $('[data-hero-photo]');
const heroCopy = $('[data-hero-copy]');
const heroAfter = $('[data-hero-after]');
const heroPlay = $('[data-hero-play]');
const disc = $('.disc');
const aperture = $<HTMLInputElement>('[data-aperture]');
const stopWord = $('[data-stop]');
const insideTrack = $('[data-inside]');
const insidePin = $('.inside-pin');
const leaders = $<SVGSVGElement>('[data-leaders]');
const labels = [...insidePin.querySelectorAll<HTMLElement>('[data-part]')];
const planPin = $('[data-pin]');
const blink = $('[data-wipe-layer]');
const nameNode = $('.brand [data-business]');

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const small = () => innerWidth <= 900;

let scene: CameraScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let motion: typeof import('./motion') | undefined;
let ready = false,
  mode: Mode | '' = '',
  fresh = true, // jump to the first view instead of gliding to it
  userYaw = 0,
  velocity = 0,
  lastDrag = -1e9,
  level = 0,
  from: { left: number; top: number; width: number; height: number } | undefined,
  moved = 1;
const lens: Record<Mode, LensId> = {
  hero: 'portrait',
  work: 'portrait',
  inside: 'portrait',
  plan: 'portrait',
};
const planned = { face: 'front' as 'front' | 'back' | 'blades', open: 1 };
const screens: Record<'hero' | 'plan', Screen> = {
  hero: { photo: 'wheat', look: 'clean', gold: false },
  plan: { photo: 'wheat', look: 'clean', gold: false },
};
// The visitor's own aperture, 0 to 1 along the ring, until they let go of it.
let ring = 1;
const openAt = (t: number) => Math.pow(2, -(1 - t) * 3.5);

const loop = createRenderLoop({
  frame: tick,
  enabled: () => ready && !!scene,
  canvas: () => canvas,
  onSlow() {
    if (level) return fallback('low-frame-rate');
    level = 1;
    scene?.size(innerWidth, innerHeight, 1);
    loop.kick(1000);
  },
});

export const stage = {
  live: () => ready,
  // The lens a box should show. It twists off and on when the box is in view.
  wear(m: 'work' | 'plan', id: LensId) {
    lens[m] = id;
    still(m);
    if (m === mode) fit();
    loop.kick(1500);
  },
  plan(next: Partial<typeof planned> & { screen?: Partial<Screen> }) {
    const { screen, ...rest } = next;
    if (rest.face && rest.face !== planned.face) userYaw = velocity = 0;
    Object.assign(planned, rest);
    if (screen) Object.assign(screens.plan, screen);
    still('plan');
    void project();
    loop.kick(1500);
  },
  shoot,
};

// ---- Pictures on the rear screen ----------------------------------------------------
const loaded = new Map<PhotoId, Promise<HTMLImageElement>>();
export function picture(id: PhotoId) {
  if (!loaded.has(id)) {
    const image = new Image();
    image.src = `${assets}photos/${id}-s.webp`;
    loaded.set(
      id,
      image.decode().then(() => image),
    );
  }
  return loaded.get(id)!;
}
let onScreen: PhotoId | '' = '';
async function project() {
  const s = screens[mode === 'plan' ? 'plan' : 'hero'];
  if (!scene || (mode !== 'plan' && mode !== 'hero')) return;
  scene.look(s.look, s.gold);
  if (onScreen === s.photo) return;
  onScreen = s.photo;
  try {
    const image = await picture(s.photo);
    if (onScreen === s.photo) scene?.photo(image, cropOf(s.photo));
  } catch {
    onScreen = '';
  }
  loop.kick(400);
}

// ---- Stills, for when there is no 3D --------------------------------------------------
const LENS_ALT: Record<LensId, string> = {
  portrait: 'The camera with its portrait lens.',
  zoom: 'The camera with its zoom lens, fully extended.',
  macro: 'The camera with its macro lens.',
  wide: 'The camera with its wide-angle lens.',
};
function still(m: 'work' | 'plan') {
  const slot = slotOf(m);
  const image = $<HTMLImageElement>('[data-still]', slot),
    plate = $<SVGElement>('[data-plate]', slot);
  const back = m === 'plan' && planned.face === 'back';
  image.alt = back
    ? 'The back of the camera, with the sample photo on its screen.'
    : LENS_ALT[lens[m]];
  // While 3D is live the pictures are hidden, so there is no need to fetch them.
  if (ready) return;
  const src = `${assets}camera-${back ? 'back' : lens[m]}.webp`;
  if (!image.src.endsWith(src)) image.src = src;
  plate.toggleAttribute('hidden', back);
  plate.firstElementChild!.setAttribute('transform', `matrix(${points.plates[lens[m]].join(' ')})`);
  if (m !== 'plan') return;
  const s = screens.plan,
    glass = $('[data-still-screen]', slot);
  glass.hidden = !back;
  glass.style.backgroundImage = `url(${assets}photos/${s.photo}-s.webp)`;
  glass.style.backgroundPosition = `50% ${cropOf(s.photo) * 100}%`;
  glass.style.filter = `url(#look-${s.look}${s.gold ? '-gold' : ''})`;
}

// ---- Changing lenses ----------------------------------------------------------------
let fitting: { id: LensId; t: number } | undefined;
function fit() {
  if (!scene || !motion || !mode || fitting || scene.lens().id === lens[mode]) return;
  const f = (fitting = { id: lens[mode], t: 0 });
  // Leave by the nearer edge that has no text beside it.
  const side = mode === 'plan' && !small() ? -1 : 1;
  let heard = 0;
  play('twist');
  motion.gsap.to(f, {
    t: 1,
    duration: 1.5,
    ease: 'none',
    onUpdate() {
      if (!scene || fitting !== f) return;
      // Changed their mind while the old lens was still coming off.
      if (f.t < 0.5 && mode) f.id = lens[mode];
      scene.swapTo(f.id, f.t, side);
      if (f.t > 0.93 && !heard++) play('mount');
      loop.kick(200);
    },
    onComplete() {
      if (fitting !== f) return;
      fitting = undefined;
      fit();
    },
  });
}
function fitNow(id: LensId) {
  if (fitting) {
    motion?.gsap.killTweensOf(fitting);
    fitting = undefined;
  }
  scene?.swapTo(id, 1);
}

// ---- Shoot --------------------------------------------------------------------------
const press = { t: 0, focus: 0 };
function shoot() {
  play('shutter');
  if (reducedMotion.matches || !motion) return;
  motion.gsap
    .timeline({ onUpdate: () => loop.kick(200) })
    .to(press, { t: 1, duration: 0.07 })
    .to(press, { t: 0, duration: 0.25 }, 0.13)
    .set(press, { focus: 1 }, 0.2)
    .to(press, { focus: 0, duration: 0.2 }, 0.9);
  if (blink.classList.length > 1) return;
  blink.classList.add('is-blink');
  setTimeout(() => blink.classList.remove('is-blink'), 330);
}

// ---- Hero scroll ----------------------------------------------------------------------
let lastP = 0;
function heroAt() {
  const h = motion!.hero;
  if (h.p >= 0.4 && lastP < 0.4 && h.p - lastP < 0.2 && mode === 'hero') shoot();
  lastP = h.p;
  heroCopy.style.opacity = heroPlay.style.opacity = String(h.copy);
  heroCopy.style.visibility = heroPlay.style.visibility = h.copy < 0.02 ? 'hidden' : '';
  heroAfter.style.opacity = String(h.after);
  // The camera steps into the middle for its close-up, then back to its side.
  const box = heroPin.getBoundingClientRect();
  const slot = slotOf('hero').parentElement!;
  const middle = small() ? 0 : box.width / 2 - (slot.offsetLeft + slot.offsetWidth / 2);
  heroPin.style.setProperty('--shift', (middle * h.shift).toFixed(1) + 'px');
  // The red disc is an aperture too: nine sides, turning as it opens.
  heroPhoto.style.visibility = h.reveal > 0 ? 'visible' : 'hidden';
  if (h.reveal > 0) {
    const d = disc.getBoundingClientRect();
    const x = d.left - box.left + d.width / 2,
      y = d.top - box.top + d.height / 2;
    const far = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) * 1.07;
    const r = far * h.reveal,
      turn = h.reveal * 0.9;
    const corner = (i: number) => {
      const a = (i / 9) * Math.PI * 2 + turn;
      return `${(x + Math.cos(a) * r).toFixed(1)}px ${(y + Math.sin(a) * r).toFixed(1)}px`;
    };
    heroPhoto.style.clipPath =
      h.reveal >= 1 ? 'none' : `polygon(${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(corner).join(',')})`;
  }
  loop.kick(200);
}

// ---- Inside the lens ------------------------------------------------------------------
let active = -1;
function insideAt() {
  const t = motion!.inside.turn;
  const next = t <= 0 || t >= 6 ? -1 : Math.floor(t);
  insidePin.toggleAttribute('data-finished', t >= 6);
  if (next !== active) {
    active = next;
    labels.forEach((li, i) => li.toggleAttribute('data-active', i === next));
  }
  if (!ready) placeLeaders();
  loop.kick(300);
}
// Thin lines from each label to its part.
export function placeLeaders() {
  const calm = !motion;
  const share = calm ? 1 : motion!.inside.explode;
  const strength = clamp(share * 2 - 1);
  insidePin.style.setProperty('--out', strength.toFixed(3));
  leaders.style.opacity = String(strength);
  if (!strength || (small() && calm)) return void (leaders.innerHTML = '');
  const pin = insidePin.getBoundingClientRect(),
    slot = slotOf('inside').getBoundingClientRect();
  let html = '';
  labels.forEach((li, i) => {
    const on = i === active;
    if (small() && !on) return;
    const id = li.dataset.part as keyof typeof EDGE;
    const above = ABOVE.includes(id);
    let x: number, y: number;
    if (ready) {
      const at = scene!.point(id, EDGE[id], small() ? -1 : above ? 1 : -1);
      x = at.x - pin.left;
      y = at.y - pin.top;
    } else {
      const [px, py] = points.parts[id];
      x = slot.left - pin.left + (px / 100) * slot.width;
      y = slot.top - pin.top + (py / 100) * slot.height;
    }
    const b = li.getBoundingClientRect();
    const down = !small() && above;
    const sx = b.left - pin.left,
      sy = (down ? b.bottom + 12 : b.top - 12) - pin.top;
    // A short shelf under or over the label, then straight to the part.
    const d = small()
      ? `M${sx} ${sy}H${clamp(x, sx + 20, pin.width - 20)}L${x} ${y}`
      : `M${sx} ${sy}h44L${x} ${y}`;
    html += `<g${on ? ' class="on"' : ''}><path d="${d.replace(/\d+\.\d+/g, (n) => (+n).toFixed(1))}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 5 : 3.5}"/></g>`;
  });
  leaders.innerHTML = html;
}

// ---- Where the camera should be ----------------------------------------------------------
const flat = (v: View): Pose => ({
  yaw: v.yaw,
  pitch: v.pitch,
  distance: v.distance,
  x: v.target[0],
  y: v.target[1],
  z: v.target[2],
  open: 1,
  zoom: 0,
});
const pose: Pose = flat(FRONT.portrait);
function goal(m: Mode): Pose {
  const zoom = lens[m] === 'zoom' && !fitting ? 1 : 0;
  if (m === 'work') return { ...flat(FRONT[lens.work]), open: openAt(ring), zoom };
  if (m === 'plan') {
    const v =
      planned.face === 'back' ? BACK : planned.face === 'blades' ? BLADES : FRONT[lens.plan];
    // The long zoom needs a step back before you can see down it.
    const extra = planned.face === 'blades' && lens.plan === 'zoom' ? 14 : 0;
    const g = flat(v);
    return {
      ...g,
      distance: g.distance + extra,
      open: planned.open,
      zoom: planned.face === 'blades' ? 0 : zoom,
    };
  }
  if (!motion) return flat(FRONT.portrait);
  if (m === 'hero') {
    const { yaw, pitch, distance, x, y, z, open, p } = motion.hero;
    const own = clamp(1 - p / 0.1);
    return { yaw, pitch, distance, x, y, z, open: open + (openAt(ring) - open) * own, zoom: 0 };
  }
  const i = motion.inside;
  const l = scene!.lens();
  let mid = i.explode * ((l.exploded - 0.5) / 2) + (1 - i.explode) * (l.length / 2);
  let { distance } = i;
  if (small()) {
    // No room for the whole line on a phone, so follow the part being shown.
    const n = clamp(Math.floor(i.turn), 0, 5);
    const near = ease(clamp(i.explode * 1.5 - 0.5)) * (i.turn < 6 ? 1 : i.explode);
    mid += (scene!.middle(labels[n].dataset.part as keyof typeof EDGE) - mid) * near;
    distance += (58 - distance) * near;
  }
  const [x, y, z] = along(i.yaw, mid);
  const body = FRONT.portrait.target;
  const k = ease(i.away);
  return {
    yaw: i.yaw,
    pitch: i.pitch,
    distance,
    open: i.open,
    zoom: 0,
    x: body[0] + (x - body[0]) * k,
    y: body[1] + (y - body[1]) * k,
    z: body[2] + (z - body[2]) * k,
  };
}

function locate() {
  const best = pickAnchor(anchors, 0.2)?.dataset.anchor as Mode | undefined;
  if (best && best !== mode) {
    const old = mode && ready ? slotOf(mode).getBoundingClientRect() : undefined;
    // Too far apart to glide between: just be there.
    from = old && old.bottom > -200 && old.top < innerHeight + 200 ? old : undefined;
    moved = from ? 0 : 1;
    mode = best;
    userYaw = velocity = 0;
    layer.dataset.mode = mode;
    void project();
    fit();
  }
  return best;
}

const box = { left: 0, top: 0, width: 1, height: 1 };
function tick(now: number, dt: number) {
  const best = locate();
  if (!best || !scene) {
    if (canvas) canvas.style.opacity = '0';
    return !!fitting;
  }
  canvas!.style.opacity = '';
  const r = slotOf(best).getBoundingClientRect();
  moved = Math.min(1, moved + dt / 0.7);
  const t = from && moved < 1 ? ease(moved) : 1;
  for (const key of ['left', 'top', 'width', 'height'] as const)
    box[key] = from && t < 1 ? from[key] + (r[key] - from[key]) * t : r[key];

  const taking = best === 'inside' ? motion!.inside : { away: 0, explode: 0 };
  // Scrolled into the lens while another one was still going on.
  if (taking.away > 0.05 && scene.lens().id !== 'portrait') fitNow('portrait');
  scene.state.away = taking.away;
  scene.state.explode = taking.explode;
  scene.state.press = press.t;
  scene.pulse(press.focus);

  const want = goal(best);
  const rate = best === 'hero' || best === 'inside' ? 11 : 5;
  const k = fresh ? 1 : 1 - Math.exp(-dt * rate);
  let gap = 0;
  for (const key of Object.keys(pose) as (keyof Pose)[]) {
    const d = want[key] - pose[key];
    pose[key] += d * k;
    gap = Math.max(gap, Math.abs(d));
  }
  fresh = false;

  const held = drag.some((z) => z.dragging()) && !onLens;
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
  // On its plinth in the hero, the camera turns slowly from side to side.
  const rest = best === 'hero' ? clamp(1 - motion!.hero.p / 0.12) : 0;
  const idle = held ? 0 : Math.sin(now * 0.00045) * 0.16 * rest;
  scene.view.yaw = pose.yaw + userYaw + idle;
  scene.view.pitch = pose.pitch;
  scene.view.distance =
    pose.distance * (best === 'inside' ? 1 : Math.max(1, ASPECT / (r.width / r.height)));
  if (best === 'inside' && !small()) scene.view.distance *= Math.max(1, 1.8 / (r.width / r.height));
  scene.view.target.set(pose.x, pose.y, pose.z);
  scene.state.open = pose.open;
  scene.state.zoom = pose.zoom;
  scene.light(
    best === 'inside' && active >= 0 ? (labels[active].dataset.part as keyof typeof EDGE) : null,
    taking.explode,
  );
  scene.frameTo(box, innerWidth, innerHeight);
  // On phones the questions scroll under the pinned camera, so it stops there too.
  const edge =
    best === 'plan' && small()
      ? Math.max(0, innerHeight - planPin.getBoundingClientRect().bottom)
      : 0;
  canvas!.style.clipPath = edge ? `inset(0 0 ${edge.toFixed(1)}px)` : '';
  scene.render();
  if (best === 'inside') placeLeaders();
  return gap > 0.002 || moved < 1 || rest > 0 || velocity !== 0 || userYaw !== 0 || !!fitting;
}

// ---- Start, stop, fall back --------------------------------------------------------
function fallback(reason: string) {
  loop.stop();
  ready = false;
  root.dataset.three = 'fallback';
  root.dataset.fallback = reason;
  root.dataset.rendering = 'paused';
  fitting = undefined;
  scene?.dispose();
  scene = undefined;
  canvas?.remove();
  canvas = undefined;
  onScreen = '';
  still('work');
  still('plan');
  placeLeaders();
}
async function start() {
  if (scene || ready) return;
  if (reducedMotion.matches) return calm();
  // The scroll scenes run with or without 3D.
  try {
    motion ??= await import('./motion').then((m) => {
      m.heroScroll(heroTrack, () => motion && heroAt());
      m.insideScroll(insideTrack, () => motion && insideAt());
      return m;
    });
  } catch {
    return calm();
  }
  heroAt();
  insideAt();
  // Ask for a real context first: without one, the 3D is never downloaded.
  const probe = webgl2() && document.createElement('canvas').getContext('webgl2');
  if (!probe) return fallback('webgl-unavailable');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  try {
    const [{ createCameraScene }] = await Promise.all([
      import('./scene'),
      document.fonts.load("700 40px 'Imbue'").catch(() => undefined),
    ]);
    if (reducedMotion.matches) return;
    canvas = document.createElement('canvas');
    layer.append(canvas);
    const dark = getComputedStyle(root).getPropertyValue('--plinth').trim();
    const made = await createCameraScene(canvas, {
      base: assets,
      mobile: phone.matches,
      plinth: dark || undefined,
    });
    scene = made;
    made.size(innerWidth, innerHeight, pixelRatio());
    locate();
    if (mode) fitNow(lens[mode]);
    named();
    await made.prepare();
    if (scene !== made) return;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (ready) fallback('context-lost');
    });
    ready = true;
    fresh = true;
    void project();
    tick(performance.now(), 1 / 60);
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    loop.kick(2000);
  } catch (error) {
    console.warn(error);
    fallback('webgl-unavailable');
  }
}
// Reduced motion: stills, no pinned scroll scenes, everything else the same.
function calm() {
  root.dataset.three = 'static';
  root.dataset.fallback = 'reduced-motion';
  still('work');
  still('plan');
  placeLeaders();
}
// The business name on the front plate, in 3D and on the stills.
const measure = document.createElement('canvas').getContext('2d')!;
function named() {
  const name = nameNode.textContent?.trim() ?? '';
  scene?.name(name);
  measure.font = "700 62px 'Imbue', Georgia, serif";
  const size = Math.min(62, (62 * 520) / Math.max(1, measure.measureText(name).width));
  for (const text of document.querySelectorAll('[data-plate] text')) {
    text.setAttribute('font-size', size.toFixed(1));
    text.setAttribute('y', (size * 0.31).toFixed(1));
  }
  loop.kick(300);
}
named();
void document.fonts.load("700 40px 'Imbue'").then(named, () => undefined);
new MutationObserver(named).observe(nameNode, {
  childList: true,
  characterData: true,
  subtree: true,
});

// ---- Input ------------------------------------------------------------------------
addEventListener('scroll', () => (ready ? loop.kick(500) : locate()), { passive: true });
addEventListener('resize', () => {
  scene?.size(innerWidth, innerHeight, level ? 1 : pixelRatio());
  if (!ready) placeLeaders();
  loop.kick(400);
});
// Panels that open or close move everything below them.
let settle = 0;
new ResizeObserver(() => {
  clearTimeout(settle);
  settle = window.setTimeout(() => motion?.refresh(), 120);
}).observe($('main'));
const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16];
function setRing(t: number, by: 'lens' | 'slider') {
  ring = clamp(t);
  const f = 1.4 / openAt(ring);
  const stop = STOPS.reduce((a, b) =>
    Math.abs(Math.log(b / f)) < Math.abs(Math.log(a / f)) ? b : a,
  );
  if (by === 'lens') aperture.value = String(Math.round(ring * 100));
  aperture.style.setProperty('--at', ring.toFixed(3));
  if (stopWord.textContent !== 'f/' + stop) {
    stopWord.textContent = 'f/' + stop;
    aperture.setAttribute(
      'aria-valuetext',
      `f ${stop}${stop === 1.4 ? ', wide open' : stop === 16 ? ', nearly shut' : ''}`,
    );
    play('stop');
  }
  loop.kick(800);
}
aperture.addEventListener('input', () => setRing(Number(aperture.value) / 100, 'slider'));

// Drag over the lens to open and close it; drag anywhere else to turn the camera.
let onLens = false;
const overLens = (e: PointerEvent) => {
  if (!ready || !mode || mode === 'plan') return false;
  const c = scene!.lensCircle();
  return (
    Math.cos(scene!.view.yaw) > 0.3 && Math.hypot(e.clientX - c.x, e.clientY - c.y) < c.r * 0.92
  );
};
const zones = [...document.querySelectorAll<HTMLElement>('[data-drag]')];
for (const zone of zones) {
  zone.addEventListener('pointerdown', (e) => (onLens = overLens(e)), true);
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !drag.some((z) => z.dragging()))
      zone.toggleAttribute('data-over-lens', overLens(e));
  });
}
const drag = zones.map((zone) =>
  onDrag(zone, {
    ready: () => ready,
    start: () => {
      lastDrag = performance.now();
      loop.kick(800);
    },
    move: (dx) => {
      if (onLens) return setRing(ring + dx * 0.005, 'lens');
      userYaw += dx * 0.008;
      velocity = dx * 0.0025;
      lastDrag = performance.now();
      loop.kick(800);
    },
    end: () => {
      onLens = false;
      loop.kick(4500);
    },
    key: (direction) => {
      velocity = direction * 0.04;
      lastDrag = performance.now();
      loop.kick(4500);
    },
  }),
);
// Switched to reduced motion while the page is open: put everything back in
// place and stay still until the next visit.
reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;
  motion?.stop();
  motion = undefined;
  for (const el of [heroCopy, heroPlay, heroAfter, heroPhoto]) el.removeAttribute('style');
  heroPin.style.removeProperty('--shift');
  if (scene) fallback('reduced-motion');
  calm();
});

// The still already shows the camera, so 3D (and its download) waits for the
// first scroll, touch, key or mouse move, or a few quiet seconds.
const WAKE = ['pointermove', 'pointerdown', 'wheel', 'scroll', 'keydown', 'touchstart'] as const;
const wake = () => {
  for (const type of WAKE) removeEventListener(type, wake);
  startWhenIdle(() => void start(), 0);
};
if (reducedMotion.matches) calm();
else {
  for (const type of WAKE) addEventListener(type, wake, { passive: true });
  setTimeout(wake, 3500);
}
