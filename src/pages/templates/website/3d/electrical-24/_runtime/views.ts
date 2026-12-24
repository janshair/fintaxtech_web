// How the board is framed. `wide` and `high` are what has to fit in the box the
// page gives it, in scene units, so the same view works on any screen shape.
import type { CircuitId } from './circuits';

export type View = {
  yaw: number;
  pitch: number;
  target: [number, number, number];
  wide: number;
  high: number;
};
export const VIEWS = {
  hero: { yaw: -0.34, pitch: 0.1, target: [0.08, -0.2, 0.3], wide: 7.75, high: 6.9 },
  front: { yaw: -0.3, pitch: 0.12, target: [0, -0.2, 0.3], wide: 8.2, high: 7 },
  open: { yaw: 0.34, pitch: 0.12, target: [-1.25, -0.2, 0.6], wide: 10.6, high: 7.2 },
  row: { yaw: 0.1, pitch: 0.14, target: [0.36, -0.06, 1], wide: 4.05, high: 1.75 },
  inside: { yaw: 0.62, pitch: 0.17, target: [-2.2, -0.1, 1], wide: 18.6, high: 10.4 },
  // On a phone the camera goes to the part being talked about.
  insideShut: { yaw: 0.5, pitch: 0.17, target: [0.05, -0.2, 0.3], wide: 8.4, high: 7.2 },
  insideChart: { yaw: 0.72, pitch: 0.1, target: [-6.6, -0.5, 1.6], wide: 7.4, high: 5 },
  insideClose: { yaw: 0.5, pitch: 0.16, target: [0.05, 0.1, 1], wide: 7.4, high: 7.4 },
  insidePhone: { yaw: 0.5, pitch: 0.17, target: [-2.3, -0.2, 1], wide: 13.8, high: 7.2 },
  insideStill: { yaw: 0.62, pitch: 0.17, target: [-2.75, -0.35, 1], wide: 16.6, high: 8 },
} satisfies Record<string, View>;
export type ViewName = keyof typeof VIEWS;
export const FOV = 22;
// Far enough back for a view to fit a box of this shape.
export function distanceFor(v: View, aspect: number) {
  const k = 2 * Math.tan((FOV * Math.PI) / 360);
  return Math.max(v.high, v.wide / aspect) / k;
}

// The pictures used when 3D is off, rendered from the same scene.
export type Pose = {
  open: number;
  lift: number;
  explode: number;
  era: number;
  ev: number;
  outside: number;
};
export const REST: Pose = { open: 0, lift: 0, explode: 0, era: 0, ev: 0, outside: 1 };
export const STILLS = {
  closed: {
    view: 'hero',
    size: [1100, 960],
    alt: 'A modern white consumer unit on a green wall, every switch on.',
  },
  tripped: {
    view: 'hero',
    size: [1100, 960],
    off: ['kitchen'],
    alt: 'The consumer unit with the Kitchen breaker flipped down and its label turned amber.',
  },
  open: {
    view: 'open',
    size: [1200, 860],
    pose: { open: 1 },
    alt: 'The consumer unit with its door open, showing the row of labelled breakers and a handwritten circuit chart.',
  },
  ev: {
    view: 'open',
    size: [1200, 860],
    pose: { open: 1, ev: 1 },
    alt: 'The open consumer unit with a new breaker labelled EV charger in the row.',
  },
  old: {
    view: 'front',
    size: [1100, 960],
    pose: { era: 1 },
    alt: 'An old grey fuse box on a timber board, with fuse carriers and handwritten tape labels.',
  },
  inside: {
    view: 'insideStill',
    size: [1300, 760],
    pose: { open: 1, lift: 1, explode: 1 },
    alt: 'The consumer unit taken apart: cover to one side, devices drawn forward off the rail, copper busbar and wiring behind.',
  },
} satisfies Record<
  string,
  { view: ViewName; size: [number, number]; pose?: Partial<Pose>; off?: CircuitId[]; alt: string }
>;
export type StillName = keyof typeof STILLS;
