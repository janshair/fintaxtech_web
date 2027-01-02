// A left knee, simplified from the general form of the real one.
// The middle of the bend is at 0,0,0. The ends of the thigh bone that roll on the
// shin are turned shapes about that axis, so they keep the same gap at every angle.
import { clamp, curve, ellipse, ellipsoid, path, rod, smax, smin, step } from '../sdf.mjs';
const { abs, max, min, hypot, atan2 } = Math;
export const RANGE = [0, 110];
const ROLL = 2.9; // bone, without its cartilage
export const CAP = 0.24; // cartilage
const crest = 2.15;

// The two rounded ends and the groove between them, as one turned shape.
export const roll = (x, y, z) => {
  const r = hypot(y, z);
  const end = (at, wide, tall) => {
    const u = abs(x - at) / wide,
      v = r / tall;
    const n = 2.5;
    return (Math.pow(Math.pow(u, n) + Math.pow(v, n), 1 / n) - 1) * min(wide, tall);
  };
  const ends = min(end(crest, 1.72, ROLL), end(-crest, 1.82, ROLL));
  const middle = max(r - 2.22, abs(x) - 2.4);
  return smin(ends, middle, 0.75);
};
const notch = (x, y, z, grow = 0) => {
  const d = ellipsoid(x, y + 1.3, z + 2.3, 1.44 + grow, 3.0 + grow, 3.62 + grow);
  return smin(d, ellipsoid(x, y - 0.7, z + 2.5, 1.35 + grow, 1.5 + grow, 1.3 + grow), 0.5);
};
// The two cross ligaments sweep through the notch as the knee bends; this clears their way.
const sweep = [];
for (const [x, y, z, tx, ty, tz] of [[0.8, 0.45, -0.75, 0.3, -3.42, 0.75], [-0.72, 0.35, -0.55, -0.28, -3.42, -1.5]])
  for (let a = 0; a <= 110; a += 10) {
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    const end = [tx, ty * c - tz * s, ty * s + tz * c];
    const from = [x, y, z].map((v, i) => v + (end[i] - v) * 0.14);
    sweep.push([from, end]);
  }
const way = (x, y, z) => {
  if (abs(x) > 2.2 || hypot(y, z) > 4.6) return 2;
  let d = 2;
  for (const [a, b] of sweep) d = min(d, rod(x, y, z, a, b, 0.52));
  return d;
};
const fa = curve([[-1, 3.0], [0, 3.35], [1.4, 3.3], [2.8, 2.72], [4.2, 2.1], [6, 1.68], [8, 1.5], [13, 1.46]]);
const fb = curve([[-1, 1.2], [0, 1.7], [1.4, 1.85], [2.8, 1.72], [4.2, 1.56], [6, 1.46], [8, 1.42], [13, 1.42]]);
const fz = curve([[-1, 0], [0, 0.1], [1.4, 0.2], [2.8, 0.22], [5, 0.2], [9, 0.42], [13, 0.2]]);
const TOP = 11.6;
export const femur = (x, y, z) => {
  const q = ellipse(x, z - fz(y), fa(y), fb(y));
  let d = max(q * 0.9, -0.6 - y);
  // Less filling-in at the back, where the shin has to come right up.
  d = smin(d, roll(x, y, z), 0.9 - 0.7 * step(0.2, -1.4, z) * step(2.4, 1, y));
  // Where the side ligaments hold on.
  d = smin(d, ellipsoid(x - 3.62, y - 0.35, z + 0.35, 0.62, 1.0, 1.0), 0.8);
  d = smin(d, ellipsoid(x + 3.72, y - 0.5, z + 0.35, 0.68, 1.15, 1.1), 0.8);
  // The ridge down the back of the shaft.
  d = smin(d, rod(x, y, z, [0.1, 4.6, -1.22], [0, 12, -1.12], 0.1, 0.24), 0.7);
  d = smax(d, -smin(notch(x, y, z), way(x, y, z), 0.4), 0.35);
  // Room for the shin's rim when the knee is fully bent.
  const back = hypot(y - 2.9, z + 3.02) - 1.78;
  d = smax(d, -back, 0.5);
  return smax(d, y - TOP, 0.16);
};
// A thin layer that covers only the parts that roll or slide.
export const femurCartilage = (x, y, z) => {
  const a = atan2(z, -y); // 0 straight down, positive towards the front
  const r = hypot(y, z);
  const lip = 0.16 * Math.sin(x * 1.25 + 0.5);
  const end = max((a - 1.92 - lip) * r, (-2.1 - lip - a) * r, abs(x) - 3.62);
  let d = smax(roll(x, y, z) - CAP, end, 0.3);
  d = smax(d, -smin(notch(x, y, z, 0.1), way(x, y, z) - 0.1, 0.4), 0.3);
  return smax(d, -(femur(x, y, z) + 0.09), 0.1);
};
export const PLATEAU = -(ROLL + CAP + 0.06 + 0.2); // top of the shin bone
const ta = curve([[-13, 1.22], [-10.5, 1.24], [-8.5, 1.42], [-6.8, 1.88], [-5.4, 2.8], [-4.3, 3.66], [-3.3, 3.8]]);
const tb = curve([[-13, 1.16], [-10.5, 1.24], [-8.5, 1.4], [-6.8, 1.66], [-5.4, 2.08], [-4.3, 2.5], [-3.3, 2.52]]);
const tz = curve([[-13, 0], [-8, 0], [-5, -0.05], [-3.3, -0.1]]);
const BOTTOM = -12.2;
const top = (x) => PLATEAU - 0.05 * Math.pow(max(0, 1 - Math.pow((abs(x) - crest) / 1.4, 2)), 1);
export const tibiaOnly = (x, y, z) => {
  // Flattened behind, narrowing to a front edge.
  const zz = z - tz(y),
    b = tb(y),
    low = step(-4.6, -7.5, y);
  const pinch = 1 + low * 0.42 * clamp(zz / b, -0.3, 1.2);
  let d = ellipse(x * pinch, zz, ta(y), b + low * 0.28 * step(-0.2, 1, zz / b)) * 0.88;
  d = smax(d, -zz - b * 0.86, 0.9);
  d = smin(d, ellipsoid(x - 0.12, y + 6.1, z - 1.72, 0.8, 1.75, 0.82), 1.1);
  d = smax(d, y - top(x), 0.34);
  // The two small peaks between the plateaus.
  const peak = (at, zc, h) =>
    (hypot((x - at) / 0.42, (z - zc) / 0.75) + (y - PLATEAU - h) / 0.5) * 0.3;
  d = smin(d, max(min(peak(0.46, -0.45, 0.42), peak(-0.46, -0.3, 0.5)), PLATEAU - 0.5 - y), 0.28);
  return smax(d, BOTTOM - y, 0.14);
};
const fx = curve([[-13, 2.62], [-9, 2.84], [-6, 3.16], [-4.2, 3.2]]);
const fzz = curve([[-13, -1.2], [-9, -1.46], [-6, -1.72], [-4.2, -1.86]]);
const fr = curve([[-13, 0.47], [-10, 0.43], [-7.6, 0.45], [-6.3, 0.56], [-5.3, 0.84], [-4.6, 0.84], [-3.9, 0.5]]);
export const fibula = (x, y, z) => {
  let d = hypot(x - fx(y), z - fzz(y)) - fr(y);
  d = smax(d * 0.92, y + 4.25 + 0.25 * (x - 3.2), 0.5);
  return smax(d, BOTTOM - y, 0.12);
};
export const tibia = (x, y, z) => smin(tibiaOnly(x, y, z), fibula(x, y, z), 0.16);
const rim = (x, z, side, grow = 0) =>
  // Outline of each plateau, seen from above.
  ellipse(x - side * 2.0, z + (side > 0 ? 0.05 : 0.12), 1.84 + grow, (side > 0 ? 2.3 : 2.5) + grow);
export const tibiaCartilage = (x, y, z) => {
  const one = (side) => smax(rim(x, z, side, -0.5), -(side * x - 0.62), 0.25);
  // Kept in from the bone's own edge, so it never hangs over it.
  const area = smax(min(one(1), one(-1)), tibiaOnly(x, PLATEAU - 0.5, z) + 0.42, 0.2);
  const d = max(smax(y - (PLATEAU + 0.2), area, 0.12), PLATEAU - 0.3 - y);
  return smax(smax(d, -(roll(x, y, z) - CAP - 0.05), 0.06), -(tibiaOnly(x, y, z) + 0.09), 0.08);
};
// Two C-shaped wedges that fill the gap round the edge of each plateau.
export const meniscus = (x, y, z) => {
  const one = (side) => {
    const outer = rim(x, z, side, 0.02);
    const inner = ellipse(x - side * 1.75, z, side > 0 ? 0.86 : 0.82, side > 0 ? 1.15 : 1.5);
    let d = smax(outer, -inner, 0.2);
    // Open towards the middle of the knee, with horns front and back.
    const open = smax(side * x - 1.25, abs(z + 0.02) - (side > 0 ? 1.15 : 1.5), 0.25);
    d = smax(d, -open, 0.25);
    return smax(d, 0.5 - side * x, 0.2);
  };
  let d = min(one(1), one(-1));
  d = smax(d, -(roll(x, y, z) - CAP - 0.05), 0.24);
  d = smax(d, PLATEAU + 0.225 - y, 0.12);
  return smax(d, y - (PLATEAU + 1.32), 0.3);
};
const PZ = 3.66;
export const patella = (x, y, z) => {
  const yy = y - 0.25,
    zz = z - PZ;
  const narrow = 1.06 - 0.46 * step(0.5, -2.2, yy);
  const q = Math.pow(Math.pow(abs(x / narrow) / 2.05, 2.5) + Math.pow(abs(yy) / 2.0, 2.5), 1 / 2.5);
  let d = (hypot(q, zz / (1.0 - 0.1 * (x * x) / 4)) - 1) * 0.86;
  d = smin(d, ellipsoid(x, yy + 1.75, zz - 0.06, 0.62, 0.72, 0.5), 0.7);
  // Shaped behind to sit in the groove.
  return smax(d, -(roll(x, y, z) - CAP - 0.05 - 0.2), 0.16);
};
export const patellaCartilage = (x, y, z) => {
  const area = ellipsoid(x, y - 0.5, z - PZ + 0.3, 1.66, 1.5, 1.4);
  const d = smax(-(roll(x, y, z) - CAP - 0.05), area, 0.12);
  return max(smax(d, -(patella(x, y, z) + 0.09), 0.1), z - PZ);
};

export const parts = {
  femur: { f: femur, bounds: [[-5, -4, -4.2], [5, 12.2, 4]], step: 0.12, keep: 0.24 },
  femurCartilage: { f: femurCartilage, bounds: [[-4.4, -3.8, -3.8], [4.4, 3.8, 3.8]], step: 0.065, keep: 0.19 },
  tibia: { f: tibia, bounds: [[-4.6, -12.8, -3.4], [4.8, -2, 3.6]], step: 0.12, keep: 0.26 },
  tibiaCartilage: { f: tibiaCartilage, bounds: [[-4.3, -4.2, -3.1], [4.3, -2, 3.1]], step: 0.055, keep: 0.18 },
  meniscus: { f: meniscus, bounds: [[-4.4, -4, -3.2], [4.4, -1.4, 3.2]], step: 0.07, keep: 0.2 },
  patella: { f: patella, bounds: [[-3, -3, 1.6], [3, 3.2, 5.6]], step: 0.09, keep: 0.24 },
  patellaCartilage: { f: patellaCartilage, bounds: [[-2.6, -2, 1.6], [2.6, 2.8, 4.4]], step: 0.07, keep: 0.2 },
};
export { clamp };

// ---- Movement -----------------------------------------------------------------------
// Where each moving piece goes at a bend of `a` degrees. The shin stands still.
const rad = Math.PI / 180;
export const frames = (a) => ({
  F: { at: [0, 0, 0], turn: [-a * rad, 0, 0] },
  T: { at: [0, 0, 0], turn: [0, 0, 0] },
  // The kneecap slides down its groove a little as the knee bends.
  P: { at: [0, 0, 0], turn: [0.05 * step(0, 110, a), 0, 0] },
});
export const solids = {
  F: [femur, femurCartilage],
  T: [tibia, meniscus, tibiaCartilage],
  P: [patella, patellaCartilage],
};
// What each band is pulled tight over, and the points it passes near on the way.
export const strings = {
  lateralis: { from: ['F', 2.2, 11.55, 1.25], to: ['P', 1.35, 1.75, 4.0], via: [['F', 2.35, 6.6, 1.75, 0.45]], beside: ['rectus', 1], face: [0, 0, 1] },
  medialis: { from: ['F', -2.0, 11.55, 1.2], to: ['P', -1.45, 1.2, 4.0], via: [['F', -2.45, 6.4, 1.8, 0.5]], beside: ['rectus', -1], face: [0, 0, 1] },
  rectus: { from: ['F', 0.05, 11.55, 2.35], to: ['P', 0, 1.55, 4.4], beside: ['rectus', 0], face: [0, 0, 1] },
  patellar: { from: ['P', 0, -1.75, 4.1], to: ['T', 0.13, -6.6, 2.72] },
  biceps: { from: ['F', 1.35, 11.55, -2.2], to: ['T', 3.6, -4.95, -2.45], face: [0, 0, -1] },
  semimem: { from: ['F', -1.35, 11.55, -2.2], to: ['T', -2.5, -6.7, -1.9], via: [['T', -2.35, -4.2, -3.0, 0.86]], face: [0, 0, -1] },
  mcl: { from: ['F', -4.35, 0.5, -0.35], to: ['T', -2.25, -7.3, 0.55] },
  lcl: { from: ['F', 4.2, 0.35, -0.35], to: ['T', 3.85, -4.7, -1.7] },
  acl: { from: ['F', 0.8, 0.45, -0.75], to: ['T', 0.3, -3.42, 0.75], free: true },
  pcl: { from: ['F', -0.72, 0.35, -0.55], to: ['T', -0.28, -3.42, -1.5], free: true },
};
