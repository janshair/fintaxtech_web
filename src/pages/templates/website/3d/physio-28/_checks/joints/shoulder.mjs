// A left shoulder, simplified. The middle of the ball is at 0,0,0. The shoulder blade lies
// in the x-y plane with its shallow socket facing +x; +z is towards the chest.
import { clamp, curve, ellipse, ellipsoid, mix, outline, rod, smax, smin, step, tube } from '../sdf.mjs';
const { abs, max, min, hypot, sqrt } = Math;
export const RANGE = [0, 80];
const BALL = 2.35,
  CAP = 0.2,
  OUT = BALL + CAP; // the ball with its cartilage
const SOCKET = OUT + 0.06;

const sx = curve([[-16, 0.95], [-9, 0.95], [-5, 0.95], [-2.6, 0.7], [0, 0.3]]);
const sr = curve([[-16, 1.16], [-11, 1.18], [-7, 1.24], [-4.6, 1.5], [-2.8, 2.02], [-1.2, 2.2], [0.4, 1.9]]);
const LOW = -12.8;
export const humerus = (x, y, z) => {
  const r = hypot(x, y, z);
  let d = max(ellipse(x - sx(y), z, sr(y), sr(y) * 0.95) * 0.92, y - 0.6);
  d = smin(d, r - BALL, 0.35);
  // The two bumps the cuff holds on to, and the groove between them.
  d = smin(d, ellipsoid(x - 1.72, y - 0.42, z + 0.3, 1.12, 1.35, 1.45), 0.7);
  d = smin(d, ellipsoid(x - 0.95, y + 0.55, z - 1.72, 0.72, 0.95, 0.74), 0.6);
  d = smax(d, -rod(x, y, z, [1.95, 1.2, 1.75], [1.6, -5, 1.75], 0.34, 0.16), 0.4);
  // Where the big shoulder muscle would fix on.
  d = smin(d, ellipsoid(x - 1.95, y + 10.6, z - 0.1, 0.34, 1.9, 0.5), 0.9);
  d = smax(d, r - 3.02, 0.25);
  const shaft = y + 1.2;
  if (shaft < 0) d = min(d, max(ellipse(x - sx(y), z, sr(y), sr(y) * 0.95) * 0.92, y + 1.2));
  return smax(d, LOW - y, 0.16);
};
export const ballCartilage = (x, y, z) => {
  // Half the ball, facing up and in towards the socket.
  const r = hypot(x, y, z),
    face = (-0.8 * x + 0.58 * y + 0.06 * z) * 1;
  const d = smax(r - OUT, 0.35 - face, 0.16);
  return smax(d, -(r - BALL + 0.09), 0.08);
};

const blade = outline([[-3.2, 1.4], [-4.6, 2.5], [-7.4, 3.5], [-10.3, 4.5], [-11.6, 3.5], [-12.1, 1.2], [-11.9, -2.6], [-11.0, -7.2], [-10.2, -9.8], [-9.1, -10.6], [-8.1, -9.5], [-6.9, -7.0], [-5.1, -4.2], [-3.5, -1.7]]);
const border = tube([[-9.3, -9.9, 0.05, 0.42], [-8.2, -8.4, 0.02, 0.42], [-6.6, -5.9, 0.0, 0.44], [-5.1, -3.7, 0.04, 0.5], [-3.9, -1.7, 0.1, 0.78]]);
const crest = tube([[-11.7, 1.35, -0.35, 0.2], [-9.6, 1.7, -1.25, 0.34], [-7.2, 2.3, -2.1, 0.36], [-4.8, 3.15, -2.8, 0.4], [-2.6, 4.02, -3.0, 0.46], [-0.7, 4.36, -2.3, 0.4]], 26);
const hook = tube([[-4.3, 1.5, 0.3, 0.85], [-4.05, 2.7, 1.1, 0.66], [-3.45, 3.15, 2.2, 0.55], [-2.6, 2.85, 3.2, 0.52], [-1.9, 2.3, 3.8, 0.46]], 16);
// The blade is gently dished, hollow on the chest side.
const dish = (x, y) => -0.85 * step(0, 5, 5 - hypot((x + 8) * 0.95, (y + 2) * 0.62)) + 0.1;
export const scapula = (x, y, z) => {
  const o = blade(x, y);
  const zz = z - dish(x, y);
  const thick = 0.17 + 0.16 * step(-1.8, -0.1, o) + 0.3 * step(-7.5, -4, x);
  let d = smax(o - 0.25, abs(zz) - thick, 0.3);
  // A firm outer edge, running up to the neck of the socket.
  d = smin(d, border(x, y, z), 0.5);
  d = smin(d, rod(x, y, z, [-5.2, 0.3, 0.05], [-3.5, 0, 0.05], 0.72, 1.2), 1.1);
  d = smin(d, ellipsoid(x + 2.95, y + 0.05, z, 0.95, 1.95, 1.42), 0.6);
  // The ridge across the back, rising into the shelf over the ball.
  const t = clamp((x + 11.7) / 9.1),
    reach = 0.35 + 2.65 * Math.pow(t, 0.85),
    lean = clamp((-z - 0.2) / reach, 0, 1.1);
  const wall = mix(1.3, 1.35 + 2.6 * Math.pow(t, 1.15), lean);
  const ridge = smax(smax(abs(y - wall) * 0.8 - 0.17, max(z - 0.1, -(z + reach)), 0.2), max(-11.7 - x, x + 4.6), 0.5);
  d = smin(d, ridge, 0.6);
  d = smin(d, crest(x, y, z), 0.4);
  const shelf = smax(ellipse(x + 0.15 + (z + 1) * -0.12, z + 1.15, 1.85, 2.35), abs(y - 4.4 + 0.05 * (x * x) * 0.6 + 0.08 * x) - 0.36, 0.38);
  d = smin(d, shelf, 0.6);
  // The hooked finger of bone at the front.
  d = smin(d, hook(x, y, z), 0.45);
  return smax(d, -(hypot(x, y, z) - SOCKET - 0.16), 0.14);
};
export const socketCartilage = (x, y, z) => {
  const r = hypot(x, y, z);
  const d = smax(-(r - SOCKET), hypot(y / 1.72, z / 1.22) * 1.3 - 1.3, 0.06);
  return max(d, x + 1.2, r - SOCKET - 0.26);
};
// The soft rim that deepens the socket.
export const labrum = (x, y, z) => {
  const r = hypot(x, y, z);
  const ring = (hypot(y / 1.86, z / 1.36) - 1) * 1.5;
  let d = hypot(ring, r - SOCKET - 0.14) - 0.27;
  d = smax(d, -(r - SOCKET), 0.1);
  return max(d, x + 0.8);
};
const collar = tube([[-0.55, 4.72, 1.05, 0.44], [-2.8, 5.2, 0.95, 0.42], [-5.2, 5.45, 1.75, 0.46], [-7.6, 5.4, 3.0, 0.5], [-10, 5.05, 3.7, 0.55], [-12.4, 4.8, 3.5, 0.74]], 26);
export const clavicle = (x, y, z) => smax(collar(x, y, z), -12.3 - x, 0.2);
export const parts = {
  humerus: { f: humerus, bounds: [[-3.2, -13.4, -3.4], [3.8, 3.2, 3.4]], step: 0.12, keep: 0.24 },
  ballCartilage: { f: ballCartilage, bounds: [[-3, -3, -3], [3, 3, 3]], step: 0.08, keep: 0.14 },
  scapula: { f: scapula, bounds: [[-13, -11.6, -4.6], [3, 6, 5]], step: 0.1, keep: 0.22 },
  socketCartilage: { f: socketCartilage, bounds: [[-3.6, -2.4, -2], [-0.8, 2.4, 2]], step: 0.06, keep: 0.14 },
  labrum: { f: labrum, bounds: [[-3.6, -2.8, -2.4], [-0.6, 2.8, 2.4]], step: 0.06, keep: 0.2 },
  clavicle: { f: clavicle, bounds: [[-13.4, 3.4, -0.4], [0.6, 6.8, 5.2]], step: 0.09, keep: 0.24 },
};
const rad = Math.PI / 180;
export const frames = (a) => ({
  S: { at: [0, 0, 0], turn: [0, 0, 0] },
  H: { at: [0, 0, 0], turn: [0, 0, a * rad] },
});
export const solids = { H: [humerus, ballCartilage], S: [scapula, socketCartilage, labrum, clavicle] };
export const strings = {
  supra: { from: ['S', -10.5, 2.95, -0.7], to: ['H', 2.35, 1.55, 0.1], via: [['S', -4.6, 2.9, -1.2, 0.48]], face: [0, 1, -0.5], slack: 0, under: true },
  infra: { from: ['S', -10.4, -2.6, -1.1], to: ['H', 2.6, 0.25, -1.4], face: [0, 0, -1] },
  teres: { from: ['S', -7.0, -6.6, -0.6], to: ['H', 2.3, -1.05, -1.4], face: [0, 0, -1] },
  subscap: { from: ['S', -10.4, -2.6, 0.2], to: ['H', 1.05, -0.45, 2.6], face: [0, 0, 1] },
  hook: { from: ['S', -2.7, 3.2, 3.0], to: ['S', 0.1, 4.0, 1.2], face: [0, 0.6, 1] },
  tie: { from: ['S', -3.9, 3.3, 1.7], to: ['S', -3.9, 5.1, 1.2], face: [0, 0, 1] },
};
