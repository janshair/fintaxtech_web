// GSAP timelines. The two scroll scenes are scrubbed by ScrollTrigger and only
// change plain numbers; controller.ts turns those into camera moves. Loaded with
// the first scroll or touch, and never under reduced motion.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { APART, BACK, FRONT } from './views';

gsap.registerPlugin(ScrollTrigger);
export { gsap };
export const refresh = () => ScrollTrigger.refresh();
export const stop = () => ScrollTrigger.getAll().forEach((t) => (t.animation?.kill(), t.kill()));

const flat = ({ yaw, pitch, distance, target: [x, y, z] }: (typeof FRONT)['portrait']) => ({
  yaw,
  pitch,
  distance,
  x,
  y,
  z,
});

// Hero: look into the lens, blades close and open, click, turn round, and the
// picture on the screen fills the room.
export const hero = {
  ...flat(FRONT.portrait),
  open: 1,
  shift: 0,
  copy: 1,
  after: 0,
  reveal: 0,
  p: 0,
};
export function heroScroll(trigger: Element, onUpdate: () => void) {
  const into = { yaw: -0.1, pitch: 0.07, distance: 42, x: 0.35, y: -0.6, z: 4 };
  const t = gsap.timeline({
    defaults: { ease: 'sine.inOut' },
    scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
    onUpdate: () => {
      hero.p = t.progress();
      onUpdate();
    },
  });
  t.to(hero, { copy: 0, duration: 0.1, ease: 'none' }, 0.05)
    .to(hero, { ...into, shift: 1, duration: 0.2 }, 0.06)
    .to(hero, { open: 0.03, duration: 0.12 }, 0.12)
    .to(hero, { open: 1, duration: 0.13 }, 0.26)
    .to(hero, { ...flat(BACK), shift: 0, duration: 0.24 }, 0.43)
    .to(hero, { reveal: 1, duration: 0.22, ease: 'power1.in' }, 0.63)
    .to(hero, { after: 1, duration: 0.07, ease: 'none' }, 0.8)
    .to(hero, { p: 1, duration: 0.09 }, 0.91);
  return t;
}

// Inside the lens: the camera backs out of the picture, the lens comes apart,
// each part has its turn, and it all goes back together.
export const inside = {
  yaw: -0.86,
  pitch: 0.2,
  distance: 74,
  away: 0,
  explode: 0,
  open: 1,
  turn: 0,
};
export function insideScroll(trigger: Element, onUpdate: () => void) {
  return (
    gsap
      .timeline({
        defaults: { ease: 'sine.inOut' },
        scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.4 },
        onUpdate,
      })
      .to(inside, { away: 1, duration: 0.12, ease: 'power1.in' }, 0.02)
      .to(inside, { ...APART, duration: 0.18 }, 0.04)
      .to(inside, { explode: 1, duration: 0.13, ease: 'power2.inOut' }, 0.13)
      .to(inside, { turn: 6, duration: 0.5, ease: 'none' }, 0.25)
      // The blades close and open again while it's their turn.
      .to(inside, { open: 0.3, duration: 0.045 }, 0.48)
      .to(inside, { open: 0.75, duration: 0.045 }, 0.54)
      .to(inside, { explode: 0, open: 1, duration: 0.1, ease: 'power2.in' }, 0.76)
      .to(inside, { away: 0, yaw: -0.6, distance: 70, duration: 0.09, ease: 'power1.out' }, 0.84)
      // Click. Hold it there for a moment.
      .to({}, { duration: 0.07 })
  );
}
