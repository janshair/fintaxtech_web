// How each part of the page looks at the glasses. Everything is in centimetres,
// measured from the middle of the box the glasses sit in, with up as positive,
// so the 3D and the still pictures frame the same way at any size.
import type { Glasses } from './scene';

export type View = {
  w: number; // the smallest stretch that has to fit, across and up
  h: number;
  x: number;
  y: number;
  spin: number;
  tilt: number;
  centreY: number;
  centreZ: number;
  letters: { x: number; y: number; size: number; room: number };
};
const ON_BLOCK = { centreY: 1.6, centreZ: 7.1 };
export const VIEWS = {
  hero: {
    ...{ w: 24.4, h: 10.6, x: 0.3, y: 0.15, spin: -0.36, tilt: 0.13 },
    ...ON_BLOCK,
    letters: { x: 0, y: 1.45, size: 4.7, room: 27.5 },
  },
  // Eye care: one for each thing we do.
  exam: {
    ...{ w: 22, h: 12.4, x: 0, y: 0.1, spin: -0.12, tilt: 0.1 },
    ...ON_BLOCK,
    letters: { x: 0, y: 1.2, size: 5.5, room: 27 },
  },
  contacts: {
    ...{ w: 22, h: 12.4, x: 0, y: -0.3, spin: 0.34, tilt: 0.24 },
    ...ON_BLOCK,
    letters: { x: 0, y: 1.9, size: 5.5, room: 27 },
  },
  styling: {
    ...{ w: 22.6, h: 12.4, x: 0, y: 0, spin: -0.44, tilt: 0.14 },
    ...ON_BLOCK,
    letters: { x: 0, y: 1.3, size: 5.5, room: 27 },
  },
  sun: {
    ...{ w: 21.6, h: 12, x: 0.3, y: 0, spin: 0.3, tilt: 0.1 },
    ...ON_BLOCK,
    letters: { x: 0, y: 1.2, size: 5.5, room: 27 },
  },
  adjust: {
    ...{ w: 21, h: 11.4, x: -0.7, y: -0.1, spin: -0.8, tilt: 0.3 },
    ...ON_BLOCK,
    letters: { x: 0, y: 1.9, size: 5.3, room: 25 },
  },
  collect: {
    ...{ w: 22, h: 12.4, x: 0, y: -0.2, spin: -0.3, tilt: 0.3 },
    ...ON_BLOCK,
    letters: { x: 0, y: 2.1, size: 5.5, room: 27 },
  },
  // Put together, then pulled apart. A tall screen looks down the length of them.
  whole: {
    ...{ w: 26, h: 12, x: 0, y: 0, spin: -0.5, tilt: 0.14, centreY: 2.1, centreZ: 4 },
    letters: { x: 0, y: 0, size: 4, room: 24 },
  },
  apart: {
    ...{ w: 37.4, h: 13.6, x: -2.5, y: 0, spin: -0.98, tilt: 0.2, centreY: 1.75, centreZ: -1.2 },
    letters: { x: 0, y: 0, size: 4, room: 24 },
  },
  wholeTall: {
    ...{ w: 17, h: 12, x: 0, y: 0, spin: -0.4, tilt: 0.3, centreY: 2, centreZ: 4 },
    letters: { x: 0, y: 0, size: 4, room: 24 },
  },
  apartTall: {
    ...{ w: 27.6, h: 25, x: -2.7, y: -2.4, spin: -0.66, tilt: 0.74, centreY: 0.2, centreZ: -1.4 },
    letters: { x: 0, y: 0, size: 4, room: 24 },
  },
  frames: {
    ...{ w: 20.4, h: 10.6, x: 0.25, y: 0.1, spin: -0.4, tilt: 0.14 },
    ...ON_BLOCK,
    letters: { x: 0, y: 1.3, size: 5, room: 26 },
  },
  tag: {
    ...{ w: 17, h: 7.4, x: 0, y: 0, spin: 0.2, tilt: 0.06, centreY: 2.3, centreZ: 0 },
    letters: { x: 0, y: 0, size: 4, room: 24 },
  },
} satisfies Record<string, View>;
export type ViewName = keyof typeof VIEWS;

export function frame(g: Glasses, v: View, width: number, height: number) {
  const scale = Math.min(width / v.w, height / v.h);
  const l = v.letters;
  Object.assign(g.pose, {
    scale,
    x: v.x * scale,
    y: v.y * scale,
    spin: v.spin,
    tilt: v.tilt,
    centreY: v.centreY,
    centreZ: v.centreZ,
  });
  Object.assign(g.pose.letters, {
    x: l.x * scale,
    y: l.y * scale,
    size: l.size * scale,
    room: l.room * scale,
  });
  return scale;
}
