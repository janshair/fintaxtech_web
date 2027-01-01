// Runs the single WebGL canvas. It sits inside whichever [data-anchor] box is most
// in view, so it scrolls with the page and only ever draws that box. Boxes it has
// left keep a picture of their last frame. Nothing here hides content: the still
// pictures stay in the page until 3D is live, and every control works without it.
import type { ServiceId } from '../../../../../../content/optical-demo';
import type { Glasses } from './scene';
import { layWords } from './lines.js';
import { HOUSE, PHRASE, SERVICE_LOOKS, type Look } from './looks';
import { settings, type Setting } from './settings';
import { TINTS } from './tints';
import { VIEWS, frame, type View, type ViewName } from './views';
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

type Mode = 'hero' | 'care' | 'pair' | 'frames' | 'book' | 'tag';
type State = Glasses['state'];
type Spot = {
  slot: HTMLElement;
  snap: HTMLCanvasElement;
  setting: Setting;
  view: ViewName;
  look: Look; // what it wears, or is changing into
  state: Pick<
    State,
    'from' | 'to' | 'morph' | 'finish' | 'next' | 'change' | 'tintFrom' | 'tint' | 'tinted'
  > & { sun: number; clear: number; focus: number };
  fold: { f: number; right: number }; // both temples, and a little extra for the right one
  size: number;
  light: number;
  seen: number[]; // where the camera is now
  fresh: boolean; // jump to the first view instead of gliding to it
  stale: boolean; // its picture is out of date
  busy: boolean; // partway through a change of frame
  wish?: Look; // picked during that change: do it next
  waiting?: () => void; // started while out of view: play it on arrival
};
const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document) =>
  from.querySelector<T>(s)!;
const pin = $('.pair-pin');
const leaders = $<SVGSVGElement>('[data-leaders]');
const strings = [...document.querySelectorAll<SVGPathElement>('[data-string] path')];
const assets = new URL('.', $<HTMLImageElement>('.hero .still img').src).pathname;
const anchors = [...document.querySelectorAll<HTMLElement>('[data-anchor]')];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const small = () => innerWidth <= 900;
const theme = getComputedStyle(root);
const colours = settings(
  theme.getPropertyValue('--brand').trim(),
  theme.getPropertyValue('--accent').trim(),
);
const SETTINGS: Record<Mode, Setting> = {
  hero: colours.light,
  care: colours.green,
  pair: colours.light,
  frames: colours.light,
  book: colours.sand,
  tag: colours.green,
};
const STUDIO = { '': 0.72, morning: 0.72, afternoon: 1.25, saturday: 0.25 };

const wearing = (l: Look): Spot['state'] => ({
  ...{ from: l.shape, to: l.shape, morph: 0, finish: l.finish, next: l.finish, change: 0 },
  ...{ tintFrom: l.lens, tint: l.lens, tinted: 1, sun: 0, clear: 1, focus: 0 },
});
const spots = Object.fromEntries(
  anchors.map((slot) => {
    const snap = document.createElement('canvas');
    snap.className = 'snap';
    slot.append(snap);
    const mode = slot.dataset.anchor as Mode;
    const view: Record<Mode, ViewName> = {
      ...{
        hero: 'hero',
        care: 'exam',
        pair: 'whole',
        frames: 'frames',
        book: 'frames',
        tag: 'tag',
      },
    };
    const spot: Spot = {
      slot,
      snap,
      setting: SETTINGS[mode],
      view: view[mode],
      look: HOUSE,
      state: wearing(HOUSE),
      fold: { f: mode === 'tag' ? 1 : 0, right: 0 },
      size: 1,
      light: STUDIO[''],
      seen: [],
      fresh: true,
      stale: true,
      busy: false,
    };
    return [mode, spot];
  }),
) as Record<Mode, Spot>;

let scene: Glasses | undefined;
let canvas: HTMLCanvasElement | undefined;
let motion: typeof import('./motion') | undefined;
let ready = false,
  mode: Mode | '' = '',
  spin = 0,
  velocity = 0,
  lastDrag = -1e9,
  level = 0;
const lit = { front: 0, pads: 0, hinge: 0, temple: 0, lens: 0, coats: 0 };
const labels = [...pin.querySelectorAll<HTMLElement>('li')];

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
type StillData = typeof import('../_parts/stills.json');
let stillData: Promise<StillData> | undefined;
const showing = new WeakMap<HTMLElement, string>();
const METAL = ['gold', 'silver', 'gunmetal', 'rose'];
const dyeFor = (look: Look, sun: number) =>
  TINTS[look.lens][look.lens === 'reactive' && sun ? 1 : 0];
// Swaps a picture, the outlines its lenses are cut to, and their tint.
function still(s: Spot, src: string, key: string, look: Look, alt: string, view?: ViewName) {
  const box = $('.still', s.slot);
  const image = $<HTMLImageElement>('img', box);
  image.alt = alt;
  // While 3D is live the pictures are hidden, so there is no need to fetch them.
  if (ready) return;
  for (const p of box.querySelectorAll<SVGPathElement>('[data-dye]'))
    p.style.fill = dyeFor(look, s.state.sun);
  if (showing.get(box) === src) return;
  showing.set(box, src);
  const next = new Image();
  next.src = assets + src;
  stillData ??= import('../_parts/stills.json').then((m) => m.default);
  void Promise.all([stillData, next.decode().catch(() => undefined)]).then(
    ([{ looks: data, margin }]) => {
      if (showing.get(box) !== src) return;
      box.classList.add('is-changing');
      setTimeout(() => {
        if (showing.get(box) === src) {
          image.src = next.src;
          const { lens } = data[key as keyof typeof data];
          for (const p of box.querySelectorAll<SVGPathElement>('[data-lens]'))
            p.setAttribute('d', lens[Number(p.dataset.lens)].d);
          if (view) {
            // Each service is framed a little differently, letters included.
            const { w, h, letters: l } = VIEWS[view];
            const [W, H] = [w * margin * 100, h * margin * 100];
            box.style.setProperty('--r', String(w / h));
            for (const svg of box.querySelectorAll('svg'))
              svg.setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`);
            for (const g of box.querySelectorAll('[data-words]'))
              g.setAttribute(
                'data-words',
                [l.x, -l.y, l.size, l.room].map((n) => n * 100).join(' '),
              );
            layWords(box, PHRASE);
          }
          for (const g of box.querySelectorAll<SVGGElement>('[data-centre]')) {
            const [x, y] = lens[Number(g.dataset.centre)].c;
            g.setAttribute('transform', `translate(${x} ${y}) scale(1.16) translate(${-x} ${-y})`);
          }
        }
        box.classList.remove('is-changing');
      }, 170);
    },
  );
}
const frameStill = (s: Spot, look: Look, alt: string) =>
  still(
    s,
    `frames/${look.shape}-${look.finish}.webp`,
    `${look.shape}-${METAL.includes(look.finish) ? 'metal' : 'acetate'}`,
    look,
    alt,
  );

// ---- Changing frames ------------------------------------------------------------------
const draws = { onUpdate: () => loop.kick(250) };
// Shape, colour and lenses change together. Another pick during a change waits
// for it to finish, so a run of quick taps never jumps.
function wear(s: Spot, look: Look, time = 0.62) {
  s.look = look;
  s.stale = true;
  if (!motion || !ready) return void Object.assign(s.state, wearing(look), { sun: s.state.sun });
  if (s.busy) return void (s.wish = look);
  const q = s.state;
  const settle = () => {
    Object.assign(q, {
      from: q.to,
      morph: 0,
      finish: q.next,
      change: 0,
      tintFrom: q.tint,
      tinted: 1,
    });
    s.busy = false;
    s.stale = true;
    const wish = s.wish;
    s.wish = undefined;
    if (wish) wear(s, wish, 0.42);
  };
  if (q.to === look.shape && q.next === look.finish && q.tint === look.lens) return;
  s.busy = true;
  Object.assign(q, { to: look.shape, next: look.finish, tint: look.lens, tinted: 0 });
  motion.gsap.to(q, { morph: 1, duration: time, ease: 'power1.inOut', ...draws });
  motion.gsap.to(q, { change: 1, duration: time * 1.05, ease: 'sine.inOut' });
  motion.gsap.to(q, { tinted: 1, duration: time * 0.9, ease: 'sine.inOut', onComplete: () => {} });
  motion.gsap.delayedCall(time * 1.06, settle);
  loop.kick(time * 1000 + 300);
}
function fold(s: Spot, to: number, time = 0.95, done?: () => void) {
  if (!motion || !ready) {
    s.fold.f = to;
    return done?.();
  }
  motion.gsap.killTweensOf(s.fold);
  motion.gsap.to(s.fold, {
    f: to,
    right: 0,
    duration: time,
    ease: 'power2.inOut',
    ...draws,
    onComplete: done,
  });
}
// A temple opened and closed a little, the way you would test a hinge.
function waggle(s: Spot) {
  motion!.gsap
    .timeline(draws)
    .to(s.fold, { f: 0, duration: 0.3 }, 0)
    .to(s.fold, { right: 0.62, duration: 0.7, ease: 'power2.inOut' }, 0.1)
    .to(s.fold, { right: 0, duration: 0.55, ease: 'power2.in' })
    .to(s.fold, { right: 0.3, duration: 0.45, ease: 'power2.inOut' })
    .to(s.fold, { right: 0, duration: 0.4, ease: 'back.out(2)' });
}
// The lenses lose their focus for a moment, then find it again.
function refocus(s: Spot) {
  motion!.gsap.killTweensOf(s.state, 'clear');
  motion!.gsap.fromTo(
    s.state,
    { clear: 0 },
    { clear: 1, duration: 1.5, delay: 0.35, ease: 'power2.inOut', ...draws },
  );
}
// Runs now, or when the glasses next come into view.
function perform(s: Spot, play: () => void) {
  s.stale = true;
  if (!motion || !ready) return;
  if (mode && spots[mode] === s) play();
  else s.waiting = play;
}
function serve(s: Spot, id: ServiceId, tries: Look[] = []) {
  const end = { ...SERVICE_LOOKS[id] };
  const own = s === spots.book ? s.look : end;
  s.state.focus = 0;
  if (id === 'exam') {
    fold(s, 0);
    wear(s, own);
    refocus(s);
  }
  if (id === 'contacts') {
    wear(s, own);
    fold(s, 1, 1.5);
  }
  if (id === 'styling') {
    fold(s, 0);
    const through: Look[] = tries.length
      ? tries
      : s === spots.book
        ? [own]
        : [
            { shape: 'square', finish: 'green', lens: 'clear' },
            { shape: 'oval', finish: 'rose', lens: 'clear' },
            end,
          ];
    through.forEach((look, i) =>
      motion!.gsap.delayedCall(i * 0.95, () => s.look !== null && wear(s, look)),
    );
  }
  if (id === 'sun') {
    fold(s, 0);
    wear(s, { ...end, lens: 'clear' });
    motion!.gsap.delayedCall(0.8, () => s.look.shape === end.shape && wear(s, end, 0.9));
  }
  if (id === 'adjust') {
    wear(s, own);
    waggle(s);
  }
  if (id === 'collect') {
    wear(s, own);
    motion!.gsap.killTweensOf(s.fold);
    motion!.gsap.fromTo(
      s.fold,
      { f: 1, right: 0 },
      { f: 0, duration: 1.5, delay: 0.3, ease: 'power2.inOut', ...draws },
    );
  }
}
export const stage = {
  live: () => ready,
  // Eye care: shows what a service does.
  service(id: ServiceId, alt: string) {
    const s = spots.care;
    const look = SERVICE_LOOKS[id];
    still(s, `care-${id}.webp`, `care-${id}`, look, alt, id);
    s.view = id;
    if (!motion || !ready) {
      s.look = look;
      Object.assign(s.state, wearing(look));
      s.fold.f = look.fold;
      return;
    }
    motion.gsap.killTweensOf(s.fold);
    perform(s, () => serve(s, id));
  },
  // The builder, and the same pair in the booking panel and on the tag.
  wear(look: Look, alt: string) {
    frameStill(spots.frames, look, alt);
    frameStill(spots.book, look, alt);
    wear(spots.frames, look);
    for (const s of [spots.book, spots.tag]) {
      s.look = look;
      Object.assign(s.state, wearing(look));
      s.stale = true;
    }
  },
  fold(folded: boolean, done: () => void) {
    fold(spots.frames, folded ? 1 : 0, 0.95, done);
  },
  sun(out: boolean, look: Look, alt: string) {
    const s = spots.frames;
    if (!motion || !ready) s.state.sun = out ? 1 : 0;
    else
      motion.gsap.to(s.state, {
        sun: out ? 1 : 0,
        duration: out ? 1.6 : 2.2,
        ease: 'sine.inOut',
        ...draws,
      });
    frameStill(s, look, alt);
    s.stale = true;
  },
  // Booking: what was picked, who it is for and when.
  appointment(id: ServiceId | '', picks: Look[]) {
    const s = spots.book;
    if (!id) return fold(s, 0);
    perform(s, () => serve(s, id, picks.length > 1 ? picks : []));
  },
  visit(next: { size: number; time: keyof typeof STUDIO }) {
    spots.book.size = next.size;
    spots.book.light = STUDIO[next.time];
    spots.book.stale = true;
    loop.kick(1500);
  },
  renamed() {
    for (const s of Object.values(spots)) s.stale = true;
    loop.kick(800);
  },
  tie: () => loop.kick(1500),
};

// ---- What's in a pair ----------------------------------------------------------------
function pairAt() {
  const { turn, explode } = motion!.pair;
  const on = explode < 0.35 || turn <= 0 || turn >= labels.length ? -1 : Math.floor(turn);
  labels.forEach((li, i) => li.toggleAttribute('data-on', i === on));
  pin.style.setProperty('--out', clamp(explode * 2 - 1).toFixed(3));
  pin.dataset.active = on < 0 ? '' : labels[on].dataset.part!;
  loop.kick(400);
}
// Thin lines from each label to its part.
function placeLeaders() {
  if (motion!.pair.explode < 0.5) return void (leaders.innerHTML = '');
  const box = pin.getBoundingClientRect(),
    slot = spots.pair.slot.getBoundingClientRect();
  const p = scene!.points();
  const at = (q: { x: number; y: number }) => ({
    x: q.x + slot.left - box.left,
    y: q.y + slot.top - box.top,
  });
  const f = (n: number) => n.toFixed(1);
  let html = '';
  for (const li of labels) {
    const on = li.hasAttribute('data-on');
    if (small() && !on) continue;
    const id = li.dataset.part as keyof typeof p;
    const spot = p[id];
    const to = (Array.isArray(spot) ? spot : [spot]).map(at);
    const r = li.getBoundingClientRect();
    const above = r.bottom - box.top < to[0].y;
    const y = above ? r.bottom - box.top + 8 : r.top - box.top - 10;
    let d = '';
    if (to.length > 1) {
      // One bracket for all three coatings.
      const y0 = y - 16;
      d = `M${f(to[0].x)} ${f(y0)}H${f(to[2].x)}M${f(to[0].x)} ${f(y0)}V${f(y)}`;
      for (const q of to) d += `M${f(q.x)} ${f(q.y)}V${f(y0)}`;
    } else {
      const x = clamp(to[0].x, r.left - box.left + 4, r.right - box.left - 20);
      d = `M${f(to[0].x)} ${f(to[0].y)}L${f(x)} ${f(y)}`;
    }
    html += `<g${on ? ' class="on"' : ''}><path d="${d}"/>${to
      .map((q) => `<circle cx="${f(q.x)}" cy="${f(q.y)}" r="${on ? 5 : 3.4}"/>`)
      .join('')}</g>`;
  }
  leaders.innerHTML = html;
}
// The swing tag's string, from the bridge of the glasses to the hole in the tag.
function placeString() {
  const box = strings[0].ownerSVGElement!.getBoundingClientRect();
  const hole = $('[data-tag] .hole').getBoundingClientRect();
  const slot = spots.tag.slot.getBoundingClientRect();
  if (!box.width || !slot.width) return;
  const bridge = ready && scene && mode === 'tag' ? scene.points().bridge : null;
  const x = (bridge ? bridge.x : slot.width / 2) + slot.left - box.left,
    y = (bridge ? bridge.y : slot.height * 0.4) + slot.top - box.top;
  const hx = hole.left + hole.width / 2 - box.left,
    hy = hole.top + hole.height / 2 - box.top;
  strings.forEach((s, i) => {
    const k = i ? 1 : -1;
    s.setAttribute(
      'd',
      `M${(x + k * 4).toFixed(1)} ${(y - 9).toFixed(1)}C${(x + k * 13).toFixed(1)} ${(y + 20).toFixed(1)} ${(hx + k * 9).toFixed(1)} ${(hy - 46).toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`,
    );
  });
}
export const retie = placeString;

// ---- Where the camera should be ---------------------------------------------------------
const flat = (v: View) => [
  ...[v.w, v.h, v.x, v.y, v.spin, v.tilt, v.centreY, v.centreZ],
  ...[v.letters.x, v.letters.y, v.letters.size, v.letters.room],
];
const unflat = (n: number[]): View => ({
  ...{ w: n[0], h: n[1], x: n[2], y: n[3], spin: n[4], tilt: n[5], centreY: n[6], centreZ: n[7] },
  letters: { x: n[8], y: n[9], size: n[10], room: n[11] },
});
const blend = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
const heroAt = () => Math.max(motion?.hero.scroll ?? 0, (motion?.hero.self ?? 0) * 0.62);
const shrink = (v: number[], k: number) => {
  v[10] *= k;
  v[11] *= k;
};
function goal(m: Mode): number[] {
  const s = spots[m];
  const v = flat(VIEWS[s.view]);
  if (m === 'hero') {
    if (small()) {
      v[0] = 18.6;
      shrink(v, 0.68);
    }
    // Comes forward a little and turns to face you.
    const k = ease(clamp((motion?.hero.scroll ?? 0) * 1.1));
    v[0] /= 1 + 0.1 * k;
    v[1] /= 1 + 0.1 * k;
    v[4] += 0.24 * k;
  }
  // The whole name fits, on a phone and beside the booking form.
  if (small() && (m === 'frames' || m === 'book')) shrink(v, 0.76);
  else if (m === 'book') {
    v[0] = 24;
    shrink(v, 0.92);
  }
  if (m === 'pair') {
    const k = ease(motion?.pair.explode ?? 0);
    return small()
      ? blend(flat(VIEWS.wholeTall), flat(VIEWS.apartTall), k)
      : blend(flat(VIEWS.whole), flat(VIEWS.apart), k);
  }
  return v;
}
function draw(m: Mode, now: number, dt: number) {
  const s = spots[m],
    g = scene!;
  const width = s.slot.clientWidth,
    height = s.slot.clientHeight;
  if (!width || !height) return 0;
  // Large screens are capped, so the widest scene costs no more than the others.
  const ratio = level ? 1 : Math.min(pixelRatio(), Math.sqrt(4.4e6 / (width * height)));
  g.size(width, height, ratio);

  const want = [...goal(m), s.size, s.light];
  const quick = m === 'hero' || m === 'pair';
  const k = s.fresh || !s.seen.length ? 1 : 1 - Math.exp(-dt * (quick ? 12 : 4));
  if (!s.seen.length) s.seen = [...want];
  let gap = 0;
  want.forEach((v, i) => {
    const d = v - s.seen[i];
    s.seen[i] += d * k;
    gap = Math.max(gap, Math.abs(d));
  });
  s.fresh = false;
  const view = unflat(s.seen);
  const size = s.seen[12];
  const scale = frame(g, view, width, height);
  g.pose.scale = scale * size;
  const turning = m !== 'pair';
  // On the block the glasses turn slowly from side to side.
  const sway = turning ? Math.sin(now * 0.00045) * (m === 'hero' ? 0.15 : 0.1) : 0;
  g.pose.spin += sway + (m === mode ? spin : 0);
  Object.assign(g.pose, s.setting);
  g.turnStudio(s.seen[13]);

  let f = s.fold.f;
  Object.assign(g.state, s.state, {
    words: m === 'pair' || m === 'tag' ? '' : m === 'care' ? PHRASE : businessName(),
    explode: 0,
    lift: 0,
    slab: m === 'pair' || m === 'tag' ? 0 : 1,
    lit,
  });
  if (m === 'hero') {
    const p = heroAt();
    f = 1 - ease(clamp(p / 0.52));
    g.state.clear = ease(clamp((p - 0.2) / 0.36));
    g.state.focus = ease(clamp((p - 0.76) / 0.2));
  }
  const [right, left] = g.foldBoth(f);
  g.state.fold = [Math.max(right, s.fold.right), left];
  if (m === 'pair') {
    g.state.explode = motion?.pair.explode ?? 0;
    const active = pin.dataset.active;
    for (const key of Object.keys(lit) as (keyof typeof lit)[]) {
      const to = !active ? 0 : key === active ? 1 : -1;
      lit[key] += (to - lit[key]) * (1 - Math.exp(-dt * 9));
      gap = Math.max(gap, Math.abs(to - lit[key]) * 0.2);
    }
  }
  g.render();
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
    const s = spots[mode];
    s.slot.append(canvas);
    s.waiting?.();
    s.waiting = undefined;
  }
  // Another box coming into view needs a picture of its own first.
  for (const a of anchors) {
    const m = a.dataset.anchor as Mode;
    if (m === mode || !spots[m].stale) continue;
    const r = a.getBoundingClientRect();
    if (!r.width || r.top > innerHeight + 240 || r.bottom < -240) continue;
    draw(m, now, 1);
    keep(spots[m]);
  }
  if (!best || !mode) return false;
  if (!visibleShare(spots[mode].slot.getBoundingClientRect())) return false;
  if (!drags.some((z) => z.dragging())) {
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
  if (mode === 'pair' && motion) placeLeaders();
  if (mode === 'tag') placeString();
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
  const hold = at?.matches('.hero, .pair') ? Math.max(top, -40) : top;
  if (at && scrollY > 0)
    scrollBy({ top: at.getBoundingClientRect().top - hold, behavior: 'instant' });
}
let restill = () => {};
// The page knows what each still should show; it hands that over here.
export const onFallback = (show: () => void) => {
  restill = show;
  if (root.dataset.three === 'fallback') show();
};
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
  for (const s of Object.values(spots)) {
    s.snap.width = 0;
    s.busy = false;
    s.wish = s.waiting = undefined;
  }
  restill();
  placeString();
}
async function start() {
  if (scene || ready || reducedMotion.matches) return;
  // Ask for a real context first: without one, the 3D is never downloaded.
  const probe = webgl2() && document.createElement('canvas').getContext('webgl2');
  if (!probe || !root.dataset.scenes) return fallback('webgl-unavailable');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  try {
    const [{ createGlasses }, timelines] = await Promise.all([
      import('./scene'),
      import('./motion'),
      document.fonts.load('100px Gloock'),
    ]);
    if (reducedMotion.matches) return;
    motion = timelines;
    canvas = document.createElement('canvas');
    canvas.className = 'live';
    canvas.setAttribute('aria-hidden', 'true');
    const made = await createGlasses(canvas, {
      assets,
      phone: phone.matches,
      font: 'Gloock',
      accent: colours.light.slab,
    });
    if (reducedMotion.matches) return made.dispose();
    scene = made;
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (ready) fallback('context-lost');
    });
    await made.prepare();
    motion.heroScroll($('[data-hero]'), !small(), () => loop.kick(300));
    motion.pairScroll($('[data-pair]'), labels.length, pairAt);
    pairAt();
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
  placeString();
});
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

// The still already shows the glasses, so 3D (and its download) waits for the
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
