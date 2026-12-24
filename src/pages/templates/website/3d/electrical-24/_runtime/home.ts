// The drawn homes on the page. All of them follow the one circuit state; each
// also has its own extras, such as a charger or a shed, for the job in hand.
import { gsap } from 'gsap';
import type { CircuitId, createCircuits } from './circuits';

const homes = new Map(
  [...document.querySelectorAll<HTMLElement>('[data-home]')].map((box) => [
    box.dataset.home!,
    box.querySelector<SVGSVGElement>('.home')!,
  ]),
);
export const homeOf = (name: string) => homes.get(name)!;
// What this home shows, as class names (see "The drawn home" in styles.css).
export function dress(name: string, ...with_: (string | false | undefined)[]) {
  homeOf(name).setAttribute('class', ['home', ...with_.filter(Boolean)].join(' '));
}
export const ticks = (name: string, done: readonly CircuitId[]) =>
  homeOf(name)
    .querySelectorAll<SVGElement>('[data-tested]')
    .forEach((t) => t.toggleAttribute('data-done', done.includes(t.dataset.tested as CircuitId)));

export function followCircuits(state: ReturnType<typeof createCircuits>) {
  state.watch(({ id, on, tripped }) => {
    for (const svg of homes.values())
      svg.querySelectorAll(`[data-circuit="${id}"]`).forEach((g) => {
        g.toggleAttribute('data-off', !on);
        g.toggleAttribute('data-tripped', tripped);
      });
  });
}
// Two slow dips, the way a circuit struggles before it lets go. Never faster
// than three a second, and only ever one part of the drawing.
export function flicker(id: CircuitId) {
  const lights = document.querySelectorAll(
    `[data-circuit="${id}"] .glow, [data-circuit="${id}"] .halo`,
  );
  return gsap
    .timeline()
    .set(lights, { transition: 'none' })
    .to(lights, { opacity: 0.25, duration: 0.1 })
    .to(lights, { opacity: 0.9, duration: 0.2 })
    .to(lights, { opacity: 0.12, duration: 0.12, delay: 0.16 })
    .to(lights, { opacity: 0.75, duration: 0.22 })
    .set(lights, { clearProps: 'opacity,transition', delay: 0.12 });
}
