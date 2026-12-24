// What each job looks like on the board and on the drawn home. The same short
// scenes play in "What needs doing?" and at the first step of the booking.
import { gsap } from 'gsap';
import { circuits, type CircuitId, type createCircuits } from './circuits';
import { stage, type Mode } from './controller';
import { dress, flicker, ticks } from './home';
import { REST } from './views';
import type { ServiceId } from '../../../../../../content/electrical-demo';
import { reducedMotion } from '../../../../../../lib/three-template/runtime';

type Box = 'work' | 'book';
const quiet = () => reducedMotion.matches;
export const wired = circuits.map((c) => c.id).filter((id) => id !== 'ev');

// Each box keeps its own picture of which circuits are off. The one in view is
// the one the shared state shows.
type Wanted = { off: Set<CircuitId>; tripped: CircuitId | null };
export const wanted: Record<Mode, Wanted> = {
  hero: { off: new Set(), tripped: null },
  work: { off: new Set(), tripped: null },
  inside: { off: new Set(), tripped: null },
  book: { off: new Set(), tripped: null },
};
let state: ReturnType<typeof createCircuits>;
export const useCircuits = (s: typeof state) => (state = s);
export function flip(m: Mode, id: CircuitId, on: boolean, trip = false) {
  const w = wanted[m];
  if (on) w.off.delete(id);
  else w.off.add(id);
  if (trip && !on) w.tripped = id;
  else if (on && w.tripped === id) w.tripped = null;
  if (stage.mode() === m) state.set(id, on, trip);
}
export function applyWanted(m: Mode) {
  const w = wanted[m];
  for (const { id } of circuits) state.set(id, !w.off.has(id), w.tripped === id);
}

let line: gsap.core.Timeline | undefined;
let playing: Box | '' = '';
export const finish = (box?: Box) => {
  if (!box || playing === box) line?.progress(1);
};
export function clear(box: Box) {
  if (playing === box) line?.kill();
  playing = '';
  for (const id of circuits) flip(box, id.id, true);
  dress(box);
  ticks(box, []);
  stage.tick([]);
}

export function perform(box: Box, job: ServiceId, done?: () => void) {
  clear(box);
  playing = box;
  const look = stage.looks[box];
  gsap.killTweensOf(look);
  Object.assign(look, REST);
  const t = gsap.timeline({
    paused: true,
    onUpdate: () => stage.kick(400),
    onComplete() {
      playing = '';
      done?.();
    },
  });
  line = t;
  const at = (time: number, f: () => void) => t.call(f, undefined, time);
  if (job === 'fault') {
    stage.show(box, { view: 'front', still: 'tripped' });
    if (!quiet()) at(0.9, () => void flicker('kitchen'));
    at(1.95, () => flip(box, 'kitchen', false, true));
  }
  if (job === 'upgrade') {
    look.era = 1;
    stage.show(box, { view: 'front', still: 'closed' });
    // Power off while the work is done, then back on, one circuit at a time.
    at(0.7, () => wired.forEach((id) => flip(box, id, false)));
    t.to(look, { era: 0, duration: 4.8, ease: 'none' }, 0.9);
    wired.forEach((id, i) => at(5.9 + i * 0.14, () => flip(box, id, true)));
  }
  if (job === 'rewire') {
    stage.show(box, { view: 'open', open: 1, still: 'open' });
    at(0.3, () => wired.forEach((id) => flip(box, id, false)));
    at(0.9, () => dress(box, 'wiring'));
    wired.forEach((id, i) => at(1.5 + i * 0.26, () => flip(box, id, true)));
  }
  if (job === 'sockets') {
    stage.show(box, { view: 'open', open: 1, still: 'open' });
    at(0.7, () => (flip(box, 'sockets-up', false), flip(box, 'sockets-down', false)));
    const rooms = ['living', 'bedroom', 'kitchen', 'loft'];
    rooms.forEach((_, i) =>
      at(1.1 + i * 0.28, () => dress(box, ...rooms.slice(0, i + 1).map((r) => `x-${r}`))),
    );
    at(2.4, () => (flip(box, 'sockets-up', true), flip(box, 'sockets-down', true)));
  }
  if (job === 'ev') {
    stage.show(box, { view: 'open', open: 1, still: 'ev' });
    at(0, () => flip(box, 'ev', false));
    t.to(look, { ev: 1, duration: 1.1, ease: 'none' }, 0.8);
    at(1.7, () => dress(box, 'has-ev'));
    at(2.3, () => flip(box, 'ev', true));
  }
  if (job === 'eicr') {
    stage.show(box, { view: 'open', open: 1, still: 'open' });
    wired.forEach((id, i) => {
      const start = 0.9 + i * 0.44;
      at(start, () => flip(box, id, false));
      at(start + 0.3, () => {
        flip(box, id, true);
        ticks(box, wired.slice(0, i + 1));
        stage.tick(wired.slice(0, i + 1));
      });
    });
  }
  if (job === 'outdoor') {
    look.outside = 0;
    stage.show(box, { view: 'open', open: 1, still: 'open' });
    at(0, () => (dress(box, 'no-outside'), flip(box, 'outside', false)));
    t.to(look, { outside: 1, duration: 1.1, ease: 'none' }, 0.8);
    at(1.7, () => dress(box));
    at(2.3, () => flip(box, 'outside', true));
  }
  if (quiet()) t.progress(1);
  else t.play();
}
