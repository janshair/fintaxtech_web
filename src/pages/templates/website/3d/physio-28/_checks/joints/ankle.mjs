// A left ankle on a simplified foot. The ankle's own hinge runs along x through 0,0,0.
// The foot stays flat on its stand and the shin rocks over it, as it does when you walk.
import { curve, ellipse, ellipsoid, mix, rod, smax, smin, step, tube } from '../sdf.mjs';
const { abs, max, min, hypot, atan2 } = Math;
export const RANGE = [-22, 18];
const CAP = 0.2, // cartilage
  WIDE = 1.4; // half the width of the dome
// The dome on top of the foot, turned about the hinge with a shallow groove.
const dome = (x) => 1.95 - 0.13 * Math.exp(-((x / 0.55) ** 2));
const IN = CAP + 0.05 + CAP; // from the dome's bone to the shin's bone
const block = (x, y, z, [a, b, c], r) => {
  const q = [abs(x) - a + r, abs(y) - b + r, abs(z) - c + r];
  return hypot(...q.map((v) => max(v, 0))) + min(0, max(...q)) - r;
};
// Nothing in the foot may sit where the two ankle knuckles swing.
const swing = (x, y, z) => smax(WIDE + 0.1 - abs(x), hypot(y, z) - 2.72, 0.2);

export const talus = (x, y, z) => {
  const r = hypot(y, z);
  let d = smax(r - dome(x), abs(x) - WIDE, 0.32);
  d = smin(d, block(x - 0.02, y + 1.35, z + 0.15, [WIDE, 0.95, 1.95], 0.5), 0.5);
  d = smin(d, rod(x, y, z, [-0.05, -0.95, 1.1], [-0.45, -1.5, 2.9], 1.02, 0.98), 0.5);
  d = smin(d, ellipsoid(x + 0.55, y + 1.65, z - 3.3, 1.34, 1.16, 1.02), 0.35);
  // A small knuckle behind.
  d = smin(d, ellipsoid(x - 0.1, y + 1.75, z + 2.05, 0.75, 0.5, 0.62), 0.4);
  return smax(d, -swing(x, y, z), 0.2);
};
export const talusCartilage = (x, y, z) => {
  const r = hypot(y, z),
    a = atan2(z, y);
  const d = smax(r - dome(x) - CAP, max((abs(a + 0.03) - 1.24) * r, abs(x) - WIDE + 0.06), 0.18);
  return smax(d, -(talus(x, y, z) + 0.09), 0.08);
};
const keel = tube([[0.28, -4.75, -5.0, 1.55], [0.4, -4.55, -3.2, 1.4], [0.62, -4.3, -0.9, 1.32], [0.95, -4.15, 1.4, 1.24], [1.25, -4.1, 3.5, 1.12]], 18);
export const calcaneus = (x, y, z) => {
  let d = keel(x * (1 + 0.1 * step(-4, 0, z)), y, z);
  d = smin(d, ellipsoid(x - 0.25, y + 4.7, z + 5.15, 1.62, 1.95, 1.42), 0.7);
  d = smin(d, ellipsoid(x - 0.35, y + 3.15, z + 0.75, 1.3, 0.95, 1.5), 0.7);
  // The little shelf on the inner side that the ankle rests on.
  d = smin(d, ellipsoid(x + 1.0, y + 3.15, z - 0.95, 1.05, 0.42, 0.95), 0.45);
  d = smax(d, -(talus(x, y, z) - 0.15), 0.16);
  d = smax(d, -swing(x, y, z), 0.2);
  return smax(d, -6.5 - y, 0.35);
};
const cuboid = (x, y, z) => block(x - 1.95 - 0.06 * (z - 5.4), y + 3.5 - 0.1 * (z - 5.4), z - 5.45, [1.08, 1.02, 1.48], 0.72);
const middle = [
  [-1.55, -2.95, 6.55, 0.8, 1.18, 1.03, 0.62],
  [-0.38, -2.2, 6.4, 0.58, 0.88, 0.88, 0.46],
  [0.7, -2.5, 6.6, 0.58, 0.88, 1.08, 0.46],
];
export const midfoot = (x, y, z) => {
  let d = cuboid(x, y, z);
  // Cupped round the ball in front of the ankle.
  const boat = ellipsoid(x + 0.68, y + 1.95, z - 4.6 - 0.1 * x * x * 0.3, 1.62, 1.34, 0.72);
  d = min(d, smax(boat, -(talus(x, y, z) - 0.14), 0.1));
  for (const [a, b, c, h, k, l, r] of middle) d = min(d, smax(block(x - a, y - b, z - c, [h, k, l], r), -(boat - 0.12), 0.1));
  return smax(d, -(calcaneus(x, y, z) - 0.14), 0.14);
};
const long = (base, head, thin, knob) => {
  const at = (t, lift, r) => [...[0, 1, 2].map((k) => mix(base[k], head[k], t) + (k === 1 ? lift : 0)), r];
  const shaft = tube([at(0, 0, base[3]), at(0.22, 0.14, mix(base[3], thin, 0.75)), at(0.5, 0.2, thin), at(0.8, 0.1, thin * 1.05), at(1, 0, knob)], 12);
  return (x, y, z) => smin(shaft(x, y, z), ellipsoid(x - head[0], y - head[1], z - head[2], knob * 0.98, knob * 1.08, knob * 1.12), 0.2);
};
const rays = [
  long([-1.6, -3.15, 8.35, 0.74], [-2.3, -5.25, 12.2, 1], 0.5, 0.84),
  long([-0.45, -2.45, 7.95, 0.5], [-0.72, -5.3, 12.9, 1], 0.34, 0.54),
  long([0.68, -2.75, 8.25, 0.5], [0.7, -5.4, 12.5, 1], 0.33, 0.52),
  long([1.55, -3.55, 7.6, 0.5], [2.05, -5.5, 11.8, 1], 0.33, 0.52),
  long([2.6, -4.1, 7.35, 0.5], [3.35, -5.62, 10.9, 1], 0.35, 0.54),
];
const heel5 = (x, y, z) => ellipsoid(x - 3.0, y + 4.45, z - 6.9, 0.45, 0.45, 0.75);
// Small toe bones: [from, to, thickness, thickness].
const toes = [
  [[-2.42, -5.35, 13.75], [-2.5, -5.35, 15.0], 0.62, 0.56],
  [[-2.52, -5.42, 16.15], [-2.45, -5.6, 16.95], 0.56, 0.4],
  ...[[-0.8, 13.95, 0.4], [0.72, 13.5, 0.39], [2.2, 12.75, 0.38], [3.55, 11.85, 0.36]].flatMap(([x, z, r], i) => [
    [[x, -5.38, z], [x + 0.03 * i, -5.25, z + 0.95], r, r * 0.86],
    [[x + 0.04 * i, -5.35, z + 1.95 - 0.1 * i], [x + 0.05 * i, -5.68, z + 2.45 - 0.12 * i], r * 0.9, r * 0.8],
  ]),
];
export const forefoot = (x, y, z) => {
  let d = 1e9;
  rays.forEach((f, i) => {
    let q = f(x, y, z);
    if (i === 4) q = smin(q, heel5(x, y, z), 0.4);
    d = min(d, q);
  });
  for (const [a, b, r, s] of toes) d = min(d, rod(x, y, z, a, b, r, s) * 0.96);
  return z < 9.8 ? smax(d, -(midfoot(x, y, z) - 0.13), 0.1) : d;
};

// ---- The shin ------------------------------------------------------------------------
const TOP = 12.6;
const ta = curve([[1, 2.1], [2.2, 2.12], [3.4, 1.72], [5, 1.34], [7.5, 1.18], [13, 1.34]]);
const tb = curve([[1, 1.95], [2.2, 1.98], [3.4, 1.66], [5, 1.34], [7.5, 1.26], [13, 1.5]]);
const outer = tube([[2.95, 13, -0.75, 0.5], [2.72, 9, -0.7, 0.46], [2.5, 5.2, -0.62, 0.5], [2.42, 2.6, -0.5, 0.66], [2.42, 0.4, -0.38, 0.78], [2.3, -1.45, -0.42, 0.56]], 22);
export const fibula = (x, y, z) => {
  let d = smin(outer(x, y, z), ellipsoid(x - 2.42, y + 0.25, z + 0.35, 0.78, 1.5, 0.98), 0.5);
  d = smax(d, WIDE + 0.17 - x, 0.16);
  return smax(d, y - TOP, 0.12);
};
export const tibia = (x, y, z) => {
  const pinch = 1 + 0.3 * step(3, 6, y) * max(0, z / tb(y));
  let d = smax(ellipse(x * pinch, z + 0.05, ta(y), tb(y)) * 0.9, 1.35 - y, 0.3);
  // Hollowed underneath to sit on the dome, right across its width.
  const roof = hypot(y, z) - dome(min(abs(x), 0.9)) - IN;
  d = smax(d, -roof, 0.2);
  // The inner ankle knuckle.
  let knob = smin(rod(x, y, z, [-1.25, 3.9, 0.0], [-2.15, -0.35, 0.25], 1.05, 0.74), ellipsoid(x + 2.2, y - 0.1, z - 0.2, 0.74, 1.2, 1.05), 0.5);
  knob = smax(knob, min(x + WIDE + 0.17, -roof), 0.16);
  d = smax(smin(d, knob, 1.1), -max(roof, abs(x) - WIDE - 0.1, -y), 0.1);
  d = smax(d, -(fibula(x, y, z) - 0.1), 0.15);
  return smax(d, y - TOP, 0.15);
};
export const tibiaCartilage = (x, y, z) => {
  const r = hypot(y, z);
  const d = smax(dome(x) + CAP + 0.05 - r, smax(abs(x) - WIDE - 0.02, (abs(atan2(z, y) - 0.02) - 0.62) * r, 0.2), 0.06);
  return max(smax(d, -(tibia(x, y, z) + 0.09), 0.08), r - 2.6);
};
export const parts = {
  tibia: { f: tibia, bounds: [[-3.6, -2, -3], [3, 13.2, 3]], step: 0.1, keep: 0.24 },
  fibula: { f: fibula, bounds: [[1, -2.8, -2.2], [4, 13.2, 1.4]], step: 0.1, keep: 0.24 },
  tibiaCartilage: { f: tibiaCartilage, bounds: [[-2, 0.8, -2.4], [2, 3, 2.4]], step: 0.06, keep: 0.2 },
  talus: { f: talus, bounds: [[-2.6, -3.6, -3.4], [2.4, 2.6, 5]], step: 0.09, keep: 0.24 },
  talusCartilage: { f: talusCartilage, bounds: [[-2, -0.6, -2.7], [2, 2.7, 2.7]], step: 0.065, keep: 0.18 },
  calcaneus: { f: calcaneus, bounds: [[-2.8, -7.2, -7.3], [3.2, -1.4, 5.4]], step: 0.11, keep: 0.24 },
  midfoot: { f: midfoot, bounds: [[-3, -5.2, 3], [3.6, 0, 8.3]], step: 0.085, keep: 0.24 },
  forefoot: { f: forefoot, bounds: [[-3.8, -7, 5.6], [4.6, -1.2, 18]], step: 0.095, keep: 0.26 },
};
const rad = Math.PI / 180;
export const frames = (a) => ({
  L: { at: [0, 0, 0], turn: [a * rad, 0, 0] },
  T: { at: [0, 0, 0], turn: [0, 0, 0] },
});
export const solids = { L: [tibia, fibula, tibiaCartilage], T: [talus, talusCartilage, calcaneus, midfoot, forefoot] };
export const strings = {
  calf: { from: ['L', 0.35, 12.55, -2.55], to: ['T', 0.28, -4.0, -6.5], face: [0, 0, -1], slack: 1 },
  shin: { from: ['L', 0.75, 12.55, 1.95], to: ['T', -1.75, -2.2, 7.0], via: [['L', 0.5, 6.4, 1.7, 0.32], ['L', -0.35, 1.6, 2.45, 0.56]], hold: 6, face: [-0.15, 0.55, 1], slack: 0.5 },
  outer: { from: ['L', 3.75, 12.55, -0.95], to: ['T', 3.3, -4.35, 6.9], via: [['L', 3.2, 7, -0.95, 0.28], ['L', 2.75, 2.6, -1.5, 0.48], ['L', 2.85, -0.9, -1.6, 0.66]], hold: 2.5, face: [1, 0, -0.55], slack: 0.3 },
  front: { from: ['L', 2.7, -0.75, 0.45], to: ['T', 0.75, -1.25, 2.35], face: [1, 0.35, 0.4], slack: 0.3 },
  side: { from: ['L', 2.55, -1.6, -0.55], to: ['T', 2.1, -4.5, -1.9], face: [1, 0, 0], slack: 0.3 },
  inner: { from: ['L', -2.75, 0.1, 0.25], to: ['T', -1.9, -3.15, 0.85], face: [-1, 0, 0], slack: 0.3 },
  sole: { from: ['T', -0.1, -6.3, -5.0], to: ['T', -0.2, -6.0, 12.3], face: [0, -1, 0], slack: 0.3 },
};
