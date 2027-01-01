// Where the camera stands for each state, and where each label points. A view is
// set for a box as tall as it is wide or taller; narrower boxes step back.
import type { Show } from '../../../../../../content/dental-demo';

export type View = {
  yaw: number;
  pitch: number;
  distance: number;
  x: number;
  y: number;
  z: number;
};
const view = (v: Partial<View>): View => ({
  yaw: -0.42,
  pitch: 0.25,
  distance: 15.6,
  x: 0,
  y: -0.5,
  z: 0,
  ...v,
});
export const HERO = view({});
export const VIEWS: Record<Show, View> = {
  rest: view({}),
  check: view({ distance: 13.4, y: -0.25, pitch: 0.24 }),
  hygiene: view({ distance: 11.6, y: 0.05, pitch: 0.3, yaw: -0.5 }),
  filling: view({ distance: 10.4, y: 0.5, pitch: 0.72, yaw: -0.2 }),
  crown: view({ distance: 16.8, y: 0.4, pitch: 0.2 }),
  implant: view({ distance: 17.4, y: 0.35, pitch: 0.18 }),
  whitening: view({ distance: 18.4, x: 0.95, y: -0.3, pitch: 0.2, yaw: -0.28 }),
  chip: view({ distance: 11.4, y: 0.35, pitch: 0.42 }),
  aligner: view({ distance: 15.2, y: 0.35, pitch: 0.24 }),
};
// How wide a box has to be for its height before the camera steps back.
export const NEED = { hero: 0.75, show: 0.82, apart: 1.25, apartSmall: 0.84 };
export const APART = {
  tooth: view({ distance: 24, x: 0.9, y: 1.85, z: 0.9, pitch: 0.12, yaw: -0.5 }),
  implant: view({ distance: 20, x: 0.9, y: 0.95, z: 0.8, pitch: 0.12, yaw: -0.5 }),
};
// A phone has no room to spare beside the implant's wider pieces.
export const APART_SMALL = {
  tooth: APART.tooth,
  implant: view({ distance: 23, x: 0.75, y: 1, z: 0.8, pitch: 0.12, yaw: -0.5 }),
};
export const WHOLE = view({ distance: 16, pitch: 0.18, yaw: -0.5 });
// How far through its action each still is taken.
export const STILL_AT: Record<Show, number> = {
  rest: 1,
  check: 0.5,
  hygiene: 0.5,
  filling: 0.5,
  crown: 0.44,
  implant: 0.84,
  whitening: 1,
  chip: 0.48,
  aligner: 0.42,
};
// Seconds each action takes.
export const LASTS: Record<Show, number> = {
  rest: 0.6,
  check: 2,
  hygiene: 1.9,
  filling: 1.6,
  crown: 1.7,
  implant: 2.2,
  whitening: 2,
  chip: 1.6,
  aligner: 1.5,
};
// The point on each part that its label's line reaches for.
export const POINTS: Record<'tooth' | 'implant', Record<string, [number, number, number]>> = {
  tooth: {
    enamel: [0.95, 0.7, 0.3],
    dentine: [0.85, 0.6, 0.3],
    pulp: [0.6, -0.1, 0.1],
    root: [0.75, -0.5, 0.1],
    gum: [-1.5, -0.15, 0.6],
    bone: [-1.5, -1.1, 0.1],
  },
  implant: {
    crown: [0.95, 0.7, 0.3],
    abutment: [0.42, 0.25, 0.1],
    post: [0.3, -1, 0.1],
    bone: [-1.5, -1, 0.1],
  },
};
// The window light at each time of day: direction, and how warm it is.
export const LIGHT: Record<string, number[]> = {
  '': [-4.6, 6.8, 7.4, 0.25],
  morning: [-7.5, 3.6, 6, 0.75],
  afternoon: [-1, 9, 7, 0],
  evening: [7, 3.4, 6, 1],
  saturday: [-6.4, 5, 6.6, 0.5],
};
