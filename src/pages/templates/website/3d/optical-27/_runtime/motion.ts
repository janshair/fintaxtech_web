// GSAP timelines. The scroll scenes are scrubbed by ScrollTrigger and only change
// plain numbers; controller.ts turns those into movement. Loaded with the first
// scroll or touch, and never under reduced motion.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
export { gsap };
export const stop = () => ScrollTrigger.getAll().forEach((t) => (t.animation?.kill(), t.kill()));

// The temples open and the lenses find their focus. Near the end the letters
// behind come into focus as well. `self` does the first part unasked, for anyone
// who looks at the page without scrolling.
export const hero = { scroll: 0, self: 0 };
export function heroScroll(trigger: Element, pinned: boolean, onUpdate: () => void) {
  gsap.to(hero, {
    scroll: 1,
    ease: 'none',
    scrollTrigger: {
      trigger,
      start: 'top top',
      end: pinned ? 'bottom bottom' : 'bottom 45%',
      scrub: 0.5,
    },
    onUpdate,
  });
  gsap.to(hero, { self: 1, duration: 2.6, delay: 0.9, ease: 'none', onUpdate });
}

// Apart, one part at a time, and back together.
export const pair = { explode: 0, turn: 0 };
export function pairScroll(trigger: Element, parts: number, onUpdate: () => void) {
  gsap
    .timeline({
      defaults: { ease: 'sine.inOut' },
      scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: 0.4 },
      onUpdate,
    })
    .to(pair, { explode: 1, duration: 0.2 }, 0.03)
    .to(pair, { turn: parts, duration: 0.56, ease: 'none' }, 0.24)
    .to(pair, { explode: 0, duration: 0.15 }, 0.83)
    .to({}, { duration: 0.02 }, 0.98);
}
