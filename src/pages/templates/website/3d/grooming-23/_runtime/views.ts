// Where the camera stands for each part of the page, and the stills that stand
// in when 3D is off. Both use the same numbers, so a still always matches.
import type { CoatType, ColourId } from './fur';
import type { Drive, Focus, Wear } from './scene';
import type { Size, V3 } from './dog';

export type View = { yaw: number; pitch: number; distance: number; target: V3; look: number };
export const VIEWS = {
  whole: { yaw: -0.5, pitch: 0.12, distance: 8.7, target: [0, 0.8, 0], look: 0.26 },
  // Side on, so the clipper can be seen working from tail to nose.
  work: { yaw: -0.98, pitch: 0.15, distance: 8.3, target: [0, 0.88, 0], look: 0.5 },
  tidy: { yaw: -0.72, pitch: 0.12, distance: 7.7, target: [0, 0.86, 0], look: 0.36 },
  paws: { yaw: -0.52, pitch: 0.2, distance: 4.3, target: [-0.05, 0.4, 0.35], look: 0.2 },
  ears: { yaw: -0.62, pitch: 0.1, distance: 5.8, target: [0.3, 1.46, 0.2], look: 0.3 },
  face: { yaw: -0.4, pitch: 0.1, distance: 6, target: [0, 1.2, 0.1], look: 0.24 },
  // Behind the footer edge: head up, tail going.
  peek: { yaw: -0.62, pitch: 0.06, distance: 6.6, target: [0, 1.32, 0], look: 0.42 },
} satisfies Record<string, View>;
export type ViewName = keyof typeof VIEWS;

// Bigger dogs need the camera a little further back and higher.
export const FIT: Record<Size, { back: number; up: number }> = {
  small: { back: 0.97, up: -0.06 },
  medium: { back: 1, up: 0 },
  large: { back: 1.09, up: 0.14 },
};

export type Still = {
  view: ViewName;
  drive?: Partial<Drive>;
  size?: Size;
  coat?: CoatType;
  colour?: ColourId;
  knots?: number;
  wear?: Wear;
  focus?: Focus;
  words?: string;
};
const COATS = ['smooth', 'double', 'curly', 'wiry'] as const;
const coats = Object.fromEntries(
  COATS.flatMap((coat) => [
    [`${coat}-scruffy`, { view: 'whole', coat }],
    [`${coat}-groomed`, { view: 'whole', coat, drive: { g: 1 }, words: '' }],
  ]),
) as Record<`${(typeof COATS)[number]}-${'scruffy' | 'groomed'}`, Still>;
// The bandana is left blank in stills: the page says whose it is in words.
export const STILLS = {
  ...coats,
  knotted: { view: 'whole', knots: 2 },
  bath: { view: 'whole', drive: { g: 0.235 } },
  dry: { view: 'whole', drive: { g: 0.5 } },
  trim: { view: 'work', drive: { g: 0.7 } },
  nails: { view: 'paws', drive: { g: 0.84, nails: 0.62 }, focus: 'paws' },
  ears: { view: 'ears', drive: { g: 0.84, nails: 1 }, focus: 'ears' },
  tidy: { view: 'tidy', drive: { g: 0.8, tidy: 1 } },
  shed: { view: 'work', drive: { g: 0.56, shed: 0.55 } },
  puppy: { view: 'whole', size: 'small', drive: { g: 0.24 } },
  peek: { view: 'peek', drive: { g: 1 } },
  strip: { view: 'work', coat: 'wiry', colour: 'pewter', drive: { g: 0.72, tool: 'comb' } },
} satisfies Record<string, Still>;
export type StillName = keyof typeof STILLS;
