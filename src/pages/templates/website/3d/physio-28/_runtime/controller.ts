// Runs the single WebGL canvas. It sits inside whichever [data-anchor] box is most in
// view, so it scrolls with the page and only ever draws that box. Boxes it has left
// keep a picture of their last frame. Nothing here hides content: the still pictures
// stay in the page until 3D is live, and every control works without it.
import type { JointId } from '../../../../../../content/physio-demo';
import { JOINTS, type Layer } from './joints';
import { LAYER_POINTS } from './points';
import type { Pose } from './motion';
import type { JointScene } from './scene';
import {
  businessName,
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

type Mode = 'hero' | 'help' | 'inside' | 'visit' | 'book';
type Spot = {
  slot: HTMLElement;
  snap: HTMLCanvasElement;
  seen: number[]; // where the camera is now: width, height, up, across, stand size
  stale: boolean; // its picture is out of date
};
const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) =>
  from.querySelector<T>(s)!;
const pin = $('.inside-pin');
const lines = $<SVGSVGElement>('[data-lines]'),
  dots = $<SVGSVGElement>('[data-dots]');
const labels = [...pin.querySelectorAll<HTMLElement>('li')];
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const assets = new URL('.', $<HTMLImageElement>('.still img').src).pathname;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const small = () => innerWidth <= 900;
const theme = getComputedStyle(root);

const spots = Object.fromEntries(
  anchors.map((slot) => {
    const snap = document.createElement('canvas');
    snap.className = 'snap';
    slot.append(snap);
    return [slot.dataset.anchor, { slot, snap, seen: [], stale: true }];
  }),
) as unknown as Record<Mode, Spot>;

// The joint people play with. The same one stands in the first two scenes.
const move = {
  joint: 'knee' as JointId, // picked
  shown: 'knee' as JointId, // on the stand
  target: 0,
  bend: 0,
  speed: 0,
  apart: 0,
  fold: 0,
  lit: [] as string[],
};
const visit: Pose = { bend: 0.06, apart: 0, turn: 0 };
const booking: Pose = { bend: 0.08, apart: 0, turn: 0 };
// Which way a drag has to go to bend each one further.
const ALONG: Record<JointId, 1 | -1> = { knee: 1, shoulder: -1, ankle: -1, spine: -1 };

let scene: JointScene | undefined;
let canvas: HTMLCanvasElement | undefined;
let motion: typeof import('./motion') | undefined;
let ready = false,
  mode: Mode | '' = '',
  level = 0,
  loading = false,
  swapping = 0,
  touched = false,
  told = -1,
  momentAt = 0;
// Someone has found out that it moves, so the hint can go.
function touch() {
  touched = true;
  $('.hint').classList.add('is-done');
}
const plays = (m: Mode | '') => m === 'hero' || m === 'help';
const jointFor = (m: Mode): JointId => (plays(m) ? move.shown : 'knee');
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

// ---- What the page hears back ---------------------------------------------------------
type Hooks = { bend: (v: number) => void; tap: (piece: string) => void; still: () => void };
let hooks: Hooks = { bend() {}, tap() {}, still() {} };
export const listen = (h: Hooks) => {
  hooks = h;
  if (!ready) h.still();
};

// ---- What the page can ask for ----------------------------------------------------------
const draws = { onUpdate: () => loop.kick(250) };
function settle(id: JointId) {
  move.shown = id;
  move.target = move.bend = JOINTS[id].rest;
  move.speed = 0;
  spots.hero.stale = spots.help.stale = true;
}
// The old joint folds down into the stand, and the new one unfolds from it.
async function swap(id: JointId) {
  const mine = ++swapping;
  if (!motion || !scene || !ready || !plays(mode)) {
    settle(id);
    move.fold = 0;
    return loop.kick(600);
  }
  const { gsap } = motion;
  gsap.killTweensOf(move);
  const away = gsap.to(move, { fold: 1, apart: 0, target: JOINTS[move.shown].rest, duration: 0.45, ease: 'power2.in', ...draws });
  try {
    const [data] = await Promise.all([scene.fetchJoint(id), away.then()]);
    if (mine !== swapping || !scene) return;
    scene.put(id, data);
    settle(id);
    gsap.to(move, { fold: 0, duration: 0.75, ease: 'power3.out', ...draws });
    // A small stretch to show it moves.
    const { rest } = JOINTS[id];
    gsap
      .timeline({ delay: 0.45 })
      .to(move, { target: rest < 0.5 ? rest + 0.42 : rest - 0.4, duration: 0.7, ease: 'sine.inOut' })
      .to(move, { target: rest, duration: 0.9, ease: 'sine.inOut' });
  } catch {
    fallback('joint-unavailable');
  }
}
export const stage = {
  live: () => ready,
  joint(id: JointId) {
    if (id === move.joint) return;
    touch();
    move.joint = id;
    move.lit = [];
    move.apart = ready ? move.apart : 0;
    void swap(id);
  },
  bend(v: number) {
    touch();
    motion?.gsap.killTweensOf(move, 'target');
    move.target = v;
    if (!ready) move.bend = v;
    loop.kick(900);
  },
  apart(open: boolean) {
    touch();
    if (!motion || !ready) return void (move.apart = open ? 1 : 0);
    motion.gsap.to(move, { apart: open ? 1 : 0, duration: 1.15, ease: 'power2.inOut', overwrite: 'auto', ...draws });
  },
  light(pieces: string[]) {
    move.lit = pieces;
    loop.kick(700);
  },
  moment(index: number) {
    momentAt = index;
    if (ready) motion?.moment(visit, index, () => loop.kick(250));
  },
  // The knee bends a little further with every step of the booking.
  book(step: number) {
    const to = [0.08, 0.3, 0.55, 0.8][step - 1];
    if (!motion || !ready) return void (booking.bend = to);
    motion.gsap.to(booking, { bend: to, duration: 1.1, ease: 'elastic.out(1, 0.7)', ...draws });
  },
  renamed() {
    scene?.name(businessName());
    for (const s of Object.values(spots)) s.stale = true;
    loop.kick(800);
  },
};

// ---- What's inside -------------------------------------------------------------------------
function insideAt() {
  const { turn, explode } = motion!.inside;
  const on = explode < 0.35 || turn <= 0 || turn >= labels.length ? -1 : Math.floor(turn);
  labels.forEach((li, i) => li.toggleAttribute('data-on', i === on));
  pin.style.setProperty('--out', clamp(explode * 2.4 - 1.2).toFixed(3));
  pin.dataset.active = on < 0 ? '' : labels[on].dataset.layer!;
  loop.kick(400);
}
// Thin lines from each label to its layer. They run behind the knee, so they never
// cross a part; only the dot at the end sits on top.
function placeLines() {
  if (motion!.inside.explode < 0.5) return void (lines.innerHTML = dots.innerHTML = '');
  const box = pin.getBoundingClientRect(),
    slot = spots.inside.slot.getBoundingClientRect();
  const f = (n: number) => n.toFixed(1);
  let under = '',
    over = '';
  for (const li of labels) {
    const on = li.hasAttribute('data-on');
    if (small() && !on) continue;
    const q = scene!.point(...LAYER_POINTS[li.dataset.layer as keyof typeof LAYER_POINTS]);
    const x = q.x + slot.left - box.left,
      y = q.y + slot.top - box.top;
    const r = $('strong', li).getBoundingClientRect();
    const cls = on ? ' class="on"' : '';
    let path: string;
    if (small()) {
      // Round the side of the knee, and in to the label underneath.
      const left = x < box.width / 2,
        rim = left ? 12 : box.width - 12;
      const row = r.top - box.top + r.height / 2;
      path = `H${f(rim)}V${f(left ? r.top - box.top - 8 : row)}${left ? '' : `H${f(r.right - box.left + 12)}`}`;
    } else {
      const to = r.left - box.left > x ? r.left - box.left - 14 : r.right - box.left + 14;
      path = `L${f(to)} ${f(r.top - box.top + r.height / 2)}`;
    }
    under += `<path${cls} d="M${f(x)} ${f(y)}${path}"/>`;
    over += `<circle${cls} cx="${f(x)}" cy="${f(y)}" r="${on ? 7 : 5}"/>`;
  }
  lines.innerHTML = under;
  dots.innerHTML = over;
}

// ---- Drawing -----------------------------------------------------------------------------------
const SWAY: Record<Mode, number> = { hero: 15, help: 8, inside: 0, visit: 6, book: 7 };
const poseOf = (m: Mode): Pose =>
  m === 'visit'
    ? visit
    : m === 'book'
      ? booking
      : m === 'inside'
        ? { bend: 0.06, apart: motion?.inside.explode ?? 0, turn: 0 }
        : { bend: move.bend, apart: move.apart, turn: 0 };
function draw(m: Mode, now: number, dt: number) {
  const s = spots[m],
    g = scene!;
  const width = s.slot.clientWidth,
    height = s.slot.clientHeight;
  if (!width || !height) return 0;
  // Large screens are capped, so the widest scene costs no more than the others.
  const ratio = level ? 1 : Math.min(pixelRatio(), Math.sqrt(4.2e6 / (width * height)));
  g.size(width, height, ratio);
  const joint = JOINTS[jointFor(m)];
  const pose = poseOf(m);
  const k = ease(clamp(pose.apart));
  const want = [...joint.box.map((v, i) => v + (joint.open[i] - v) * k), joint.disc ?? 1];
  const fresh = !s.seen.length;
  if (fresh) s.seen = [...want];
  const pace = 1 - Math.exp(-dt * (m === 'inside' ? 14 : 5));
  let gap = 0;
  want.forEach((v, i) => {
    const d = v - s.seen[i];
    s.seen[i] += d * pace;
    gap = Math.max(gap, Math.abs(d));
  });
  const [w, h, y, x, disc] = s.seen;
  Object.assign(g.view, { w, h, y, x });
  const lit = m === 'inside' ? (pin.dataset.active as Layer | '') : '';
  Object.assign(g.state, {
    bend: pose.bend,
    apart: pose.apart,
    turn: pose.turn + Math.sin(now * 0.00042) * SWAY[m] * (1 - 0.6 * k),
    fold: plays(m) ? move.fold : 0,
    disc,
    lit: plays(m) ? move.lit : lit ? [lit] : [],
  });
  const fading = g.render(dt);
  return gap + (fading || SWAY[m] ? 1 : 0);
}
// Keeps a picture of the frame just drawn, for when the canvas moves on.
function keep(s: Spot) {
  if (!canvas?.width) return;
  s.snap.width = canvas.width;
  s.snap.height = canvas.height;
  s.snap.getContext('2d')!.drawImage(canvas, 0, 0);
  s.slot.dataset.drawn = '';
  s.stale = false;
}
// Brings the right joint for the scene that has just come into view.
function bringJoint(id: JointId) {
  if (loading) return;
  loading = true;
  scene!
    .fetchJoint(id)
    .then((data) => {
      loading = false;
      if (!scene || !mode) return;
      // Scrolled on, or swapped, while it was on its way.
      if (jointFor(mode) === id && scene.loaded() !== id) scene.put(id, data);
      loop.kick(900);
    })
    .catch(() => {
      loading = false;
      fallback('joint-unavailable');
    });
}
function tick(now: number, dt: number) {
  if (!scene || !canvas) return false;
  const best = pickAnchor(anchors, 0.02)?.dataset.anchor as Mode | undefined;
  const right = (m: Mode) => scene!.loaded() === jointFor(m);
  if (best && best !== mode) {
    if (mode && right(mode) && !move.fold) {
      draw(mode, now, 0);
      keep(spots[mode]);
    }
    // Leaving partway through a swap: finish it at once.
    if (plays(mode) && !plays(best) && move.shown !== move.joint) {
      swapping++;
      motion?.gsap.killTweensOf(move);
      settle(move.joint);
      move.fold = 0;
    }
    mode = best;
    spots[mode].slot.append(canvas);
    spots[mode].seen = [];
  }
  if (!best || !mode) return false;
  if (!visibleShare(spots[mode].slot.getBoundingClientRect())) return false;
  if (!right(mode)) {
    canvas.hidden = true;
    bringJoint(jointFor(mode));
    return false;
  }
  // Another box coming into view needs a picture of its own first.
  for (const a of anchors) {
    const m = a.dataset.anchor as Mode;
    if (m === mode || !spots[m].stale || !right(m) || move.fold) continue;
    const r = a.getBoundingClientRect();
    if (!r.width || r.top > innerHeight + 240 || r.bottom < -240) continue;
    draw(m, now, 1);
    keep(spots[m]);
    spots[m].seen = [];
  }
  // The bend follows like something on elastic: quick, with a little give.
  let moving = false;
  if (plays(mode)) {
    const d = move.target - move.bend;
    move.speed += (d * 210 - move.speed * 21) * dt;
    move.bend += move.speed * dt;
    if (Math.abs(d) < 0.0006 && Math.abs(move.speed) < 0.002) {
      move.bend = move.target;
      move.speed = 0;
    } else moving = true;
    if (Math.abs(move.bend - told) > 0.001) hooks.bend(clamp((told = move.bend)));
  }
  const gap = draw(mode, now, dt);
  canvas.hidden = false;
  spots[mode].slot.dataset.drawn = '';
  if (mode === 'inside') placeLines();
  return moving || gap > 0.002;
}

// ---- Start, stop, fall back ------------------------------------------------------------------
// Back to still pictures. The pinned scene shrinks, so hold the reader's place.
function unpin() {
  if (root.dataset.scenes !== 'pinned') return;
  const at = [...document.querySelectorAll('main > section')].find(
    (s) => s.getBoundingClientRect().bottom > 80,
  );
  const top = at?.getBoundingClientRect().top ?? 0;
  motion?.stop();
  delete root.dataset.scenes;
  pin.removeAttribute('style');
  const hold = at?.matches('.inside') ? Math.max(top, -40) : top;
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
  lines.innerHTML = dots.innerHTML = '';
  motion?.gsap.killTweensOf([move, visit, booking]);
  settle(move.joint);
  move.fold = 0;
  scene?.dispose();
  scene = undefined;
  canvas?.remove();
  canvas = undefined;
  mode = '';
  for (const s of Object.values(spots)) {
    s.snap.width = 0;
    delete s.slot.dataset.drawn;
  }
  hooks.still();
}
async function start() {
  if (scene || ready || reducedMotion.matches) return;
  // Ask for a real context first: without one, the 3D is never downloaded.
  const probe = webgl2() && document.createElement('canvas').getContext('webgl2');
  if (!probe || !root.dataset.scenes) return fallback('webgl-unavailable');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  try {
    const [{ createJointScene }, timelines] = await Promise.all([
      import('./scene'),
      import('./motion'),
      document.fonts.load('800 100px Sansita'),
    ]);
    if (reducedMotion.matches) return;
    motion = timelines;
    canvas = document.createElement('canvas');
    canvas.className = 'live';
    canvas.setAttribute('aria-hidden', 'true');
    const made = await createJointScene(canvas, {
      assets,
      phone: phone.matches,
      font: 'Sansita',
      stand: theme.getPropertyValue('--stand').trim(),
      letters: '#f8f1ea',
      accent: theme.getPropertyValue('--accent').trim(),
    });
    await made.show(move.shown);
    if (reducedMotion.matches) return made.dispose();
    scene = made;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (ready) fallback('context-lost');
    });
    made.name(businessName());
    await made.prepare();
    motion.insideScroll($('[data-inside]'), labels.length, insideAt);
    insideAt();
    ready = true;
    tick(performance.now(), 1 / 60);
    root.dataset.three = 'live';
    delete root.dataset.fallback;
    motion.moment(visit, momentAt, () => loop.kick(250));
    // One slow bend, unasked, so it's plain that it moves.
    if (!touched && move.joint === 'knee')
      motion.gsap
        .timeline({ delay: 0.5, ...draws })
        .to(move, { target: 0.5, duration: 1.3, ease: 'sine.inOut' })
        .to(move, { target: 0, duration: 1.5, ease: 'sine.inOut' });
    loop.kick(2000);
  } catch (error) {
    console.warn(error);
    fallback('webgl-unavailable');
  }
}

// ---- Input -------------------------------------------------------------------------------------
addEventListener('scroll', () => loop.kick(400), { passive: true });
addEventListener('resize', () => {
  for (const s of Object.values(spots)) {
    s.stale = true;
    s.seen = [];
  }
  loop.kick(500);
});
for (const zone of document.querySelectorAll<HTMLElement>('[data-drag]')) {
  let gone = 0;
  onDrag(zone, {
    ready: () => ready && !move.fold,
    start: () => {
      gone = 0;
      touch();
      motion?.gsap.killTweensOf(move, 'target');
    },
    move: (dx) => {
      gone += Math.abs(dx);
      move.target = clamp(move.target + (dx * ALONG[move.shown]) / (zone.clientWidth * 0.5));
      loop.kick(900);
    },
    end: () => loop.kick(900),
    // The labelled slider is the keyboard's way in, so this box takes no focus.
    key() {},
  });
  // A tap that didn't drag names the part under it.
  zone.addEventListener('click', (event) => {
    if (!ready || !scene || gone > 6 || zone !== spots[mode as Mode]?.slot) return;
    const r = zone.getBoundingClientRect();
    hooks.tap(scene.pick(event.clientX - r.left, event.clientY - r.top));
  });
}
// Switched to reduced motion while the page is open: still pictures from here on.
reducedMotion.addEventListener('change', () => {
  if (!reducedMotion.matches) return;
  fallback('reduced-motion');
  motion = undefined;
  root.dataset.three = 'static';
});

// The still already shows the knee, so 3D (and its download) waits for the first
// scroll, touch, key or mouse move, or a few quiet seconds.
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
