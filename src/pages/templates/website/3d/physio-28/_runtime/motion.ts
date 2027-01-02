// GSAP timelines. They only change plain numbers; controller.ts turns those into
// movement. Loaded with the first scroll or touch, and never under reduced motion.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export { gsap };
export const stop = () => ScrollTrigger.getAll().forEach((t) => (t.animation?.kill(), t.kill()));

// The knee comes apart, each layer has its turn, and it settles back together.
export const inside = { explode: 0, turn: 0 };
export function insideScroll(trigger: Element, count: number, onUpdate: () => void) {
  gsap
    .timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.45 },
      onUpdate,
    })
    .to(inside, { explode: 1, duration: 0.2 }, 0.03)
    .to(inside, { turn: count, duration: 0.58, ease: 'none' }, 0.2)
    .to(inside, { explode: 0, duration: 0.17 }, 0.81)
    .to({}, { duration: 0.02 }, 0.98);
}

// What the knee does while each part of a first visit is described.
export type Pose = { bend: number; apart: number; turn: number };
export function moment(pose: Pose, index: number, onUpdate: () => void) {
  gsap.killTweensOf(pose);
  const t = gsap.timeline({ defaults: { ease: 'sine.inOut' }, onUpdate });
  // Listening: a small nod.
  if (index === 0)
    t.to(pose, { bend: 0.06, apart: 0, turn: 0, duration: 0.8 })
      .to(pose, { bend: 0.2, duration: 0.55 })
      .to(pose, { bend: 0.06, duration: 0.7 });
  // All the way, and back to halfway.
  if (index === 1)
    t.to(pose, { apart: 0, turn: 6, bend: 0.9, duration: 1.5 })
      .to(pose, { bend: 0.12, duration: 1.4 })
      .to(pose, { bend: 0.55, duration: 1.1 });
  // Opened up to show what's what.
  if (index === 2) t.to(pose, { bend: 0.06, apart: 0.62, turn: -8, duration: 1.5 });
  // Back in one piece, and off it goes.
  if (index === 3)
    t.to(pose, { apart: 0, bend: 0.1, turn: 0, duration: 1.1 })
      .to(pose, { bend: 0.5, duration: 0.7 })
      .to(pose, { bend: 0.16, duration: 0.7 })
      .to(pose, { bend: 0.34, duration: 0.9 });
}
