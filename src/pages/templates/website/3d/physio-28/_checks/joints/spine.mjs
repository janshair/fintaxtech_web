// Five stacked bones of the lower back with a disc between each pair, simplified.
// One bone is carved and used five times. Its middle is at 0,0,0; the back is -z.
import { curve, ellipse, ellipsoid, rod, smax, smin, step } from '../sdf.mjs';
import { spineFrames } from '../../_runtime/bands.ts';
const { abs, max, min, hypot } = Math;
export const RANGE = [-8, 36];
export const HALF = 1.35; // half the height of each bone's drum
const A = 2.35,
  B = 1.72;
// The drum seen from above: an oval, flattened and slightly hollow behind.
const drum = (x, z, grow = 0) => smax(ellipse(x, z, A + grow, B + grow), -(ellipse(x, z + 3.1, 2.3, 1.75) + grow), 0.7);
const waist = curve([[-1.4, 0.05], [-1.1, 0.03], [0, -0.27], [1.1, 0.03], [1.4, 0.05]]);
export const vertebra = (px, y, z) => {
  const x = abs(px);
  let d = drum(px, z, 0) - waist(y);
  // A faint rim round each flat face, and a shallow dish inside it.
  const dish = 0.13 * step(0.1, -1.1, drum(px, z));
  d = smax(d, abs(y) - HALF + dish, 0.22);
  // The two struts to the arch behind.
  d = smin(d, rod(x, (y - 0.5) * 0.72, z, [1.35, 0, -1.2], [1.5, 0, -3.0], 0.5), 0.5);
  // The arch, closing round the space the nerves run through.
  const arch = rod(x, y * 0.5, z, [1.5, 0.08, -3.05], [0.1, -0.2, -4.15], 0.34, 0.3);
  d = smin(d, arch, 0.4);
  // The fin you can feel down the middle of your back.
  const t = step(-4, -6.9, z);
  const fin = smax(smax(abs(px) - 0.2 - 0.17 * t, abs(y + 0.62 + 0.25 * t) - 0.82 + 0.1 * t, 0.34), max(-7.0 - z, z + 3.7), 0.5);
  d = smin(d, fin, 0.5);
  // The side arms.
  const arm = rod(x, y * 0.8, z * 1.05, [1.6, 0.34, -3.0], [4.15, 0.55, -3.55], 0.4, 0.3);
  d = smin(d, arm, 0.6);
  // Upper and lower pairs of guides. The lower pair sits just inside the upper pair of
  // the bone beneath, with flat faces, so they slide as the back bends.
  let up = rod(x, y, z, [1.98, 0.4, -3.1], [2.02, 2.1, -3.1], 0.55, 0.5);
  up = smax(up, 1.66 - x, 0.12);
  d = smin(d, up, 0.4);
  let low = rod(x, y, z, [1.05, -0.5, -3.75], [1.08, -1.66, -3.5], 0.5, 0.44);
  low = smax(low, x - 1.5, 0.12);
  d = smin(d, smax(low, 0.35 - x, 0.2), 0.35);
  // Keep the channel for the nerves open all the way through.
  return smax(d, -ellipse(px, z + 2.62, 1.02, 0.78), 0.3);
};
const names = ['V1', 'V2', 'V3', 'V4', 'V5'];
export const parts = { vertebra: { f: vertebra, bounds: [[-4.9, -2.9, -7.5], [4.9, 3.1, 2.3]], step: 0.1, keep: 0.3 } };
export const frames = spineFrames;
export const solids = Object.fromEntries(names.map((n) => [n, [vertebra]]));
// Discs are squeezed and stretched between two bones, so they are not fixed to either.
export const between = (angle) => {
  const fr = spineFrames(angle);
  return names.slice(1).map((n, i) => {
    const a = fr[names[i]],
      b = fr[n];
    const turn = (a.turn[0] + b.turn[0]) / 2,
      c = Math.cos(turn),
      s = Math.sin(turn);
    const mid = [0, 1, 2].map((k) => (a.at[k] + b.at[k]) / 2);
    return (x, y, z) => {
      const dy = y - mid[1],
        dz = z - mid[2];
      const ly = dy * c + dz * s,
        lz = -dy * s + dz * c;
      return smax(drum(x, lz, 0.12), abs(ly) - 0.62, 0.3);
    };
  });
};
export const strings = {
  longL: { from: ['V5', 1.5, 1.6, -5.2], to: ['V1', 1.35, -1.0, -4.9], lane: 1.78, face: [0, 0, -1], slack: 0.8 },
  longR: { from: ['V5', -1.5, 1.6, -5.2], to: ['V1', -1.35, -1.0, -4.9], lane: -1.78, face: [0, 0, -1], slack: 0.8 },
  front: { from: ['V5', 0, 1.0, 1.9], to: ['V1', 0, -1.0, 1.9], lane: 0, face: [0, 0, 1], slack: 0.5 },
  tips: { from: ['V5', 0, -0.5, -7.1], to: ['V1', 0, -1.0, -7.1], lane: 0, face: [0, 0, -1], slack: 0.3 },
  deep: { from: ['V5', -2.5, -0.1, 0.1], to: ['V1', -4.2, -1.6, 0.9], face: [-1, 0, 0.1], slack: 1 },
};
