// What each service looks like when it's played, and how the dog ends up.
import { gsap } from 'gsap';
import type { ServiceId } from '../../../../../../content/grooming-demo';
import type { Drive } from './scene';
import type { Focus } from './scene';
import type { ViewName } from './views';

const START: Drive = {
  g: 0,
  tidy: 0,
  shed: 0,
  nails: 0,
  shake: 0,
  worn: 0,
  spritz: 0,
  tool: 'clipper',
};
export const ENDS: Record<ServiceId, Partial<Drive>> = {
  full: { g: 1 },
  bath: { g: 0.56, worn: 1 },
  puppy: { g: 0.56, worn: 1 },
  tidy: { g: 0.84, tidy: 1, worn: 1 },
  nails: { nails: 1, worn: 1 },
  deshed: { g: 0.56, shed: 1, worn: 1 },
  strip: { g: 1, tool: 'comb', worn: 1 },
};
type Look = (view: ViewName, focus?: Focus) => void;

export function playGroom(
  id: ServiceId,
  drive: Drive,
  look: Look,
  frame: () => void,
  done?: () => void,
) {
  const t = gsap.timeline({
    onUpdate: frame,
    onComplete: () => {
      Object.assign(drive, START, ENDS[id]);
      frame();
      done?.();
    },
  });
  const run = (to: gsap.TweenVars, at?: string) => t.to(drive, { ease: 'none', ...to }, at);
  Object.assign(
    drive,
    START,
    id === 'tidy' || id === 'deshed' || id === 'strip' ? { g: 0.56 } : {},
  );
  look(
    id === 'strip' || id === 'deshed'
      ? 'work'
      : id === 'tidy'
        ? 'tidy'
        : id === 'nails'
          ? 'paws'
          : 'whole',
    id === 'nails' ? 'paws' : '',
  );
  if (id === 'full') run({ g: 1, duration: 4.8 });
  if (id === 'bath' || id === 'puppy') run({ g: 0.56, duration: 3.3 });
  if (id === 'tidy') {
    drive.tidy = 1;
    run({ g: 0.84, duration: 2.8 });
  }
  if (id === 'strip') {
    drive.tool = 'comb';
    run({ g: 0.84, duration: 2.6 });
  }
  if (id === 'deshed') run({ shed: 1, duration: 2.8 });
  if (id === 'nails') run({ nails: 1, duration: 3, delay: 0.5 });
  if (id !== 'full') {
    t.add(() => look('whole'));
    // The big shake, then whatever they go home in.
    if (id !== 'nails')
      run({ shake: 1, duration: 0.14 }).to(drive, { shake: 0, duration: 0.55, ease: 'power1.in' });
    if (id === 'strip') run({ g: 1, duration: 0.5 }, '<');
    run({ worn: 1, duration: 0.45, ease: 'power2.out' });
  }
  return t;
}
