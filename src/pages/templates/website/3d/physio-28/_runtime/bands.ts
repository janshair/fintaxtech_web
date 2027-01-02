// What each coloured band is like: how wide, how thick and where muscle turns to
// tendon. The sculpting script and the page both read this, so they always agree.
export type Tone = 'coral' | 'teal' | 'plum' | 'tendon';
export type Frame = { at: [number, number, number]; turn: [number, number, number] };
export type BandSpec = {
  id: string;
  name: string;
  tone: Tone;
  layer: 'ligaments' | 'muscles';
  wide: number[]; // evenly spaced from one end to the other
  thick: number[];
  tendon: [number, number]; // share at each end that is tendon
  cut: [boolean, boolean]; // ends sliced level with the bone, or fixed onto it
};
export const ALONG = 26; // points stored along each band
// Smooth value from evenly spaced keys.
export function along(keys: number[], u: number) {
  const n = keys.length - 1,
    q = Math.min(n - 1e-6, Math.max(0, u * n)),
    i = Math.floor(q),
    t = q - i;
  const a = keys[Math.max(0, i - 1)],
    b = keys[i],
    c = keys[i + 1],
    d = keys[Math.min(n, i + 2)];
  const v =
    b +
    0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  return Math.max(Math.min(b, c) * 0.8, v);
}
// A band keeps its volume: pulled longer it gets narrower and flatter.
export const slim = (stretch: number) => Math.min(1.22, Math.max(0.74, Math.pow(stretch, -0.55)));

export const KNEE_BANDS: BandSpec[] = [
  { id: 'rectus', name: 'Thigh muscle', tone: 'coral', layer: 'muscles', wide: [1.9, 2.3, 2.3, 1.9, 1.3, 1.3], thick: [0.8, 1.05, 1.0, 0.7, 0.42, 0.1], tendon: [0, 0.34], cut: [true, false] },
  { id: 'lateralis', name: 'Thigh muscle', tone: 'coral', layer: 'muscles', wide: [1.9, 2.35, 2.4, 2.0, 1.15, 1.0], thick: [0.8, 1.0, 1.0, 0.8, 0.42, 0.1], tendon: [0, 0.24], cut: [true, false] },
  { id: 'medialis', name: 'Thigh muscle', tone: 'coral', layer: 'muscles', wide: [1.5, 1.9, 2.35, 2.5, 1.7, 1.0], thick: [0.7, 0.9, 1.1, 1.15, 0.5, 0.1], tendon: [0, 0.2], cut: [true, false] },
  { id: 'patellar', name: 'Kneecap tendon', tone: 'tendon', layer: 'muscles', wide: [1.15, 1.5, 1.5, 1.35, 1.0], thick: [0.1, 0.4, 0.42, 0.36, 0.08], tendon: [3, 3], cut: [false, false] },
  { id: 'biceps', name: 'Hamstring', tone: 'teal', layer: 'muscles', wide: [1.7, 2.1, 1.95, 1.3, 0.85, 0.8], thick: [0.9, 1.25, 1.1, 0.7, 0.5, 0.24], tendon: [0, 0.36], cut: [true, false] },
  { id: 'semimem', name: 'Hamstring', tone: 'teal', layer: 'muscles', wide: [1.8, 2.2, 2.1, 1.5, 0.95, 0.9], thick: [0.9, 1.25, 1.15, 0.75, 0.5, 0.22], tendon: [0, 0.34], cut: [true, false] },
  { id: 'mcl', name: 'Inner side ligament', tone: 'plum', layer: 'ligaments', wide: [1.0, 1.25, 1.3, 1.15, 0.95], thick: [0.08, 0.26, 0.26, 0.24, 0.08], tendon: [0, 0], cut: [false, false] },
  { id: 'lcl', name: 'Outer side ligament', tone: 'plum', layer: 'ligaments', wide: [0.7, 0.62, 0.58, 0.6, 0.66], thick: [0.1, 0.38, 0.42, 0.38, 0.1], tendon: [0, 0], cut: [false, false] },
  { id: 'acl', name: 'Front cross ligament', tone: 'plum', layer: 'ligaments', wide: [0.7, 0.56, 0.5, 0.56, 0.72], thick: [0.14, 0.36, 0.38, 0.36, 0.14], tendon: [0, 0], cut: [false, false] },
  { id: 'pcl', name: 'Back cross ligament', tone: 'plum', layer: 'ligaments', wide: [0.7, 0.56, 0.5, 0.56, 0.72], thick: [0.14, 0.36, 0.38, 0.36, 0.14], tendon: [0, 0], cut: [false, false] },
];

export const SHOULDER_BANDS: BandSpec[] = [
  { id: 'supra', name: 'Rotator cuff, top', tone: 'coral', layer: 'muscles', wide: [1.1, 1.7, 1.45, 1.05, 1.0, 1.1], thick: [0.16, 0.8, 0.8, 0.42, 0.28, 0.1], tendon: [0, 0.3], cut: [false, false] },
  { id: 'infra', name: 'Rotator cuff, back', tone: 'teal', layer: 'muscles', wide: [2.7, 3.9, 3.4, 2.1, 1.3, 1.25], thick: [0.12, 0.75, 0.8, 0.6, 0.34, 0.1], tendon: [0, 0.26], cut: [false, false] },
  { id: 'teres', name: 'Rotator cuff, lower back', tone: 'coral', layer: 'muscles', wide: [0.9, 1.3, 1.35, 1.2, 0.95, 1.0], thick: [0.2, 0.7, 0.75, 0.55, 0.32, 0.1], tendon: [0, 0.24], cut: [false, false] },
  { id: 'subscap', name: 'Rotator cuff, front', tone: 'coral', layer: 'muscles', wide: [3.0, 4.8, 4.3, 2.9, 1.9, 1.6], thick: [0.12, 0.75, 0.85, 0.65, 0.36, 0.1], tendon: [0, 0.24], cut: [false, false] },
  { id: 'hook', name: 'Ligament', tone: 'plum', layer: 'ligaments', wide: [0.6, 0.8, 0.9, 0.9, 0.8], thick: [0.1, 0.2, 0.2, 0.2, 0.1], tendon: [0, 0], cut: [false, false] },
  { id: 'tie', name: 'Ligament', tone: 'plum', layer: 'ligaments', wide: [0.5, 0.6, 0.65, 0.65, 0.5], thick: [0.1, 0.3, 0.32, 0.3, 0.1], tendon: [0, 0], cut: [false, false] },
];

export const ANKLE_BANDS: BandSpec[] = [
  { id: 'calf', name: 'Calf muscle and Achilles tendon', tone: 'teal', layer: 'muscles', wide: [3.5, 3.8, 3.3, 2.0, 1.2, 1.2, 1.8], thick: [1.6, 2.1, 1.75, 1.0, 0.58, 0.5, 0.12], tendon: [0, 0.52], cut: [true, false] },
  { id: 'shin', name: 'Shin muscle', tone: 'coral', layer: 'muscles', wide: [1.9, 2.2, 1.8, 1.1, 0.8, 0.78, 0.85], thick: [0.9, 1.1, 0.9, 0.55, 0.38, 0.34, 0.1], tendon: [0, 0.56], cut: [true, false] },
  { id: 'outer', name: 'Outer calf muscle', tone: 'coral', layer: 'muscles', wide: [1.3, 1.5, 1.2, 0.75, 0.6, 0.6, 0.6], thick: [0.75, 0.9, 0.7, 0.45, 0.36, 0.32, 0.1], tendon: [0, 0.56], cut: [true, false] },
  { id: 'front', name: 'Outer ankle ligament, front', tone: 'plum', layer: 'ligaments', wide: [0.65, 0.7, 0.68, 0.6], thick: [0.08, 0.24, 0.24, 0.08], tendon: [0, 0], cut: [false, false] },
  { id: 'side', name: 'Outer ankle ligament, side', tone: 'plum', layer: 'ligaments', wide: [0.6, 0.62, 0.62, 0.7], thick: [0.08, 0.28, 0.28, 0.08], tendon: [0, 0], cut: [false, false] },
  { id: 'inner', name: 'Inner ankle ligament', tone: 'plum', layer: 'ligaments', wide: [1.0, 1.25, 1.2, 0.95], thick: [0.08, 0.28, 0.28, 0.1], tendon: [0, 0], cut: [false, false] },
  { id: 'sole', name: 'Sole of the foot', tone: 'tendon', layer: 'ligaments', wide: [1.1, 1.4, 1.9, 2.6, 3.6], thick: [0.1, 0.3, 0.28, 0.24, 0.1], tendon: [3, 3], cut: [false, false] },
];

export const SPINE_BANDS: BandSpec[] = [
  { id: 'longL', name: 'Long back muscle', tone: 'coral', layer: 'muscles', wide: [1.5, 2.2, 2.7, 2.9, 2.7, 1.9], thick: [0.7, 1.05, 1.3, 1.45, 1.3, 0.8], tendon: [0, 0], cut: [true, true] },
  { id: 'longR', name: 'Long back muscle', tone: 'coral', layer: 'muscles', wide: [1.5, 2.2, 2.7, 2.9, 2.7, 1.9], thick: [0.7, 1.05, 1.3, 1.45, 1.3, 0.8], tendon: [0, 0], cut: [true, true] },
  { id: 'deep', name: 'Deep hip muscle', tone: 'teal', layer: 'muscles', wide: [0.9, 1.5, 1.9, 2.0, 1.9], thick: [0.14, 0.9, 1.3, 1.5, 1.4], tendon: [0.16, 0], cut: [false, true] },
  { id: 'front', name: 'Front ligament', tone: 'plum', layer: 'ligaments', wide: [1.0, 1.35, 1.35, 1.35, 1.1], thick: [0.08, 0.22, 0.22, 0.22, 0.08], tendon: [0, 0], cut: [false, false] },
  { id: 'tips', name: 'Back ligament', tone: 'plum', layer: 'ligaments', wide: [0.5, 0.6, 0.6, 0.6, 0.5], thick: [0.1, 0.3, 0.3, 0.3, 0.1], tendon: [0, 0], cut: [false, false] },
];
// Where each bone of the back goes. The lowest stays on the stand; each of the others
// tips on the disc beneath it, a little further back than its middle, as real ones do.
const PITCH = 3.8,
  HINGE = -0.45;
export function spineFrames(angle: number) {
  const rad = Math.PI / 180;
  const out: Record<string, Frame> = {};
  let y = -7.6,
    z = 0.6,
    t = 17 * rad;
  for (let i = 1; i <= 5; i++) {
    out['V' + i] = { at: [0, y, z], turn: [t, 0, 0] };
    const c = Math.cos(t),
      s = Math.sin(t);
    const hy = y + (PITCH / 2) * c - HINGE * s,
      hz = z + (PITCH / 2) * s + HINGE * c;
    t += (-8.5 + angle / 4) * rad;
    y = hy + (PITCH / 2) * Math.cos(t) + HINGE * Math.sin(t);
    z = hz + (PITCH / 2) * Math.sin(t) - HINGE * Math.cos(t);
  }
  return out;
}
