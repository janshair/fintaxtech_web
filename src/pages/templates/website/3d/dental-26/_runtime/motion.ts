// GSAP timelines. The scroll scenes are scrubbed by ScrollTrigger and only
// change plain numbers; controller.ts turns those into camera moves. Loaded with
// the first scroll or touch, and never under reduced motion.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export { gsap };
// Waits for any scrolling to finish, so a flick is never cut short.
export const refresh = () => ScrollTrigger.refresh(true);
export const stop = () => ScrollTrigger.getAll().forEach((t) => (t.animation?.kill(), t.kill()));

export const hero = { polish: 0, near: 0 };
export function heroScroll(trigger: Element, onUpdate: () => void) {
  gsap
    .timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.5 },
      onUpdate,
    })
    .to(hero, { polish: 1, duration: 0.86 }, 0.02)
    .to(hero, { near: 1, duration: 0.45, ease: 'sine.inOut' }, 0)
    .to(hero, { near: 0.35, duration: 0.45, ease: 'sine.inOut' }, 0.5)
    .to({}, { duration: 0.05 }, 0.95);
}

// The tooth comes apart, each layer has its turn, it settles back together, and
// then the same for an implant.
export const apart = { explode: 0, turn: 0, second: 0 };
export function layersScroll(trigger: Element, onUpdate: () => void) {
  gsap
    .timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.4 },
      onUpdate,
    })
    .to(apart, { explode: 1, duration: 0.11 }, 0.03)
    .to(apart, { turn: 6, duration: 0.4, ease: 'none' }, 0.13)
    .to(apart, { explode: 0, duration: 0.08 }, 0.54)
    .set(apart, { second: 1, turn: 0 }, 0.635)
    .to(apart, { explode: 1, duration: 0.09 }, 0.65)
    .to(apart, { turn: 4, duration: 0.2, ease: 'none' }, 0.74)
    .to(apart, { explode: 0, duration: 0.05 }, 0.94);
}
