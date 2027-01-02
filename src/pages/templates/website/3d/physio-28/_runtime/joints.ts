// The joints the page can show: which bones move, how far everything lifts when the
// layers come apart, and where it is seen from. Angles are in degrees.
import { ANKLE_BANDS, KNEE_BANDS, SHOULDER_BANDS, SPINE_BANDS, spineFrames, type BandSpec, type Frame } from './bands';
import type { JointId } from '../../../../../../content/physio-demo';
export type { JointId };
export type Layer = 'bone' | 'cartilage' | 'meniscus' | 'discs' | 'ligaments' | 'muscles';
type V3 = [number, number, number];
export type Joint = {
  centre?: V3; // what the stand sits under
  id: JointId;
  range: [number, number];
  moves: string; // what the slider does, in plain words
  bands: BandSpec[];
  frames: (angle: number) => Record<string, Frame>;
  bones: Record<string, { mesh?: string; frame: string; layer: Layer; look: 'wood' | 'cartilage' | 'meniscus'; seed?: V3; lean?: [number, number] }>;
  apart: Record<string, V3>;
  pins: { at: V3; r: number }[]; // steel pins down to the stand
  stand: number; // height of the top of the stand
  face: number; // turn that shows its best side
  rest: number; // where the slider starts, 0 to 1
  box: [number, number, number, number]; // width, height and middle (up, across) of its picture
  open: [number, number, number, number]; // the same with its layers apart
  disc?: number; // how much larger its stand is
  discs?: [string, string][]; // pairs of bones with a soft disc between them
};
const rad = Math.PI / 180;
const ease = (t: number) => t * t * (3 - 2 * t);
export const knee: Joint = {
  id: 'knee',
  range: [0, 110],
  moves: 'Bend the knee',
  bands: KNEE_BANDS,
  frames: (a) => ({
    F: { at: [0, 0, 0], turn: [-a * rad, 0, 0] },
    T: { at: [0, 0, 0], turn: [0, 0, 0] },
    P: { at: [0, 0, 0], turn: [0.05 * ease(Math.min(1, Math.max(0, a / 110))), 0, 0] },
  }),
  bones: {
    femur: { frame: 'F', layer: 'bone', look: 'wood', seed: [0, 0, 0], lean: [0.05, 0.03] },
    femurCartilage: { frame: 'F', layer: 'cartilage', look: 'cartilage' },
    tibia: { frame: 'T', layer: 'bone', look: 'wood', seed: [3, 20, 9], lean: [-0.06, 0.02] },
    tibiaCartilage: { frame: 'T', layer: 'cartilage', look: 'cartilage' },
    meniscus: { frame: 'T', layer: 'meniscus', look: 'meniscus' },
    patella: { frame: 'P', layer: 'bone', look: 'wood', seed: [7, 5, 2], lean: [0.1, 0.2] },
    patellaCartilage: { frame: 'P', layer: 'cartilage', look: 'cartilage' },
  },
  // The shin stays on its stand; everything else lifts off it.
  apart: {
    femur: [0, 9.8, 0],
    femurCartilage: [0, 5.1, 0],
    meniscus: [0, 2.7, 0],
    tibiaCartilage: [0, 1.3, 0],
    patella: [0, 5.8, 5.2],
    patellaCartilage: [0, 5.8, 2.8],
    rectus: [0, 8.8, 7.6],
    lateralis: [0, 8.8, 6.8],
    medialis: [0, 8.8, 6.8],
    patellar: [0, 3.2, 6],
    biceps: [0, 9.6, -6.2],
    semimem: [0, 9.6, -6.2],
    mcl: [-4.2, 2.4, 2.4],
    lcl: [2.4, 3.9, -2.6],
    acl: [0, 3.4, 0],
    pcl: [0, 3.4, 0],
  },
  pins: [
    { at: [0.05, -12.3, 0], r: 0.3 },
    { at: [2.62, -12.3, -1.2], r: 0.2 },
  ],
  stand: -13.6,
  face: -58,
  rest: 0,
  box: [28, 32, 10.6, 1],
  open: [24, 43.5, 15.4, -1.2],
};
export const shoulder: Joint = {
  id: 'shoulder',
  range: [0, 80],
  moves: 'Lift the arm',
  centre: [-5.2, 0, 0],
  bands: SHOULDER_BANDS,
  frames: (a) => ({
    S: { at: [0, 0, 0], turn: [0, 0, 0] },
    H: { at: [0, 0, 0], turn: [0, 0, a * rad] },
  }),
  bones: {
    humerus: { frame: 'H', layer: 'bone', look: 'wood', seed: [1, 4, 3], lean: [0.04, 0.05] },
    ballCartilage: { frame: 'H', layer: 'cartilage', look: 'cartilage' },
    scapula: { frame: 'S', layer: 'bone', look: 'wood', seed: [2, 9, 6], lean: [0.2, 0.05] },
    socketCartilage: { frame: 'S', layer: 'cartilage', look: 'cartilage' },
    labrum: { frame: 'S', layer: 'meniscus', look: 'meniscus' },
    clavicle: { frame: 'S', layer: 'bone', look: 'wood', seed: [5, 2, 8], lean: [6, -1] },
  },
  // The shoulder blade stays on its pins; the rest comes off it.
  apart: {
    humerus: [6.4, -1.2, 0],
    ballCartilage: [4.1, 0, 0],
    labrum: [1.9, 0, 0],
    socketCartilage: [1, 0, 0],
    clavicle: [0, 3.4, 2],
    supra: [0, 1.5, -5],
    infra: [0.8, -1.2, -7],
    teres: [0.8, -3.6, -6],
    subscap: [0, 0, 6],
    hook: [0, 1.4, 3],
    tie: [0, 1.7, 1],
  },
  pins: [
    { at: [-9.3, -10.3, 0.05], r: 0.22 },
    { at: [-5.1, -3.9, 0.05], r: 0.22 },
  ],
  stand: -15,
  face: 158,
  rest: 0,
  box: [35, 30, 8.7, -4.5],
  open: [31, 33.5, 10.4, -3.5],
};
export const ankle: Joint = {
  id: 'ankle',
  range: [-22, 18],
  moves: 'Rock the ankle',
  centre: [0, 0, 3.4],
  bands: ANKLE_BANDS,
  frames: (a) => ({
    L: { at: [0, 0, 0], turn: [a * rad, 0, 0] },
    T: { at: [0, 0, 0], turn: [0, 0, 0] },
  }),
  bones: {
    tibia: { frame: 'L', layer: 'bone', look: 'wood', seed: [2, 7, 1], lean: [0.05, 0.03] },
    fibula: { frame: 'L', layer: 'bone', look: 'wood', seed: [6, 1, 4], lean: [0.02, 0.05] },
    tibiaCartilage: { frame: 'L', layer: 'cartilage', look: 'cartilage' },
    talus: { frame: 'T', layer: 'bone', look: 'wood', seed: [1, 3, 8], lean: [0.1, 4] },
    talusCartilage: { frame: 'T', layer: 'cartilage', look: 'cartilage' },
    calcaneus: { frame: 'T', layer: 'bone', look: 'wood', seed: [4, 2, 5], lean: [0.1, -5] },
    midfoot: { frame: 'T', layer: 'bone', look: 'wood', seed: [8, 6, 2], lean: [0.2, 3] },
    forefoot: { frame: 'T', layer: 'bone', look: 'wood', seed: [3, 5, 7], lean: [0, -3] },
  },
  apart: {
    tibia: [0, 6.4, 0],
    fibula: [3.2, 6.4, 0],
    tibiaCartilage: [0, 4.2, 0],
    talusCartilage: [0, 2.6, 0],
    talus: [0, 1.4, 0],
    calf: [0, 5.2, -4.2],
    shin: [0, 6.6, 4.4],
    outer: [4.6, 5.4, -2],
    front: [3, 1.6, 1.2],
    side: [3, 0.9, 0],
    inner: [-3.4, 1.2, 0],
  },
  pins: [
    { at: [0.3, -6.1, -4.0], r: 0.26 },
    { at: [0.4, -5.2, 11.2], r: 0.2 },
  ],
  stand: -8.1,
  face: -72,
  rest: 0.55,
  box: [32.5, 30.5, 7.3, -0.7],
  open: [33, 38, 10.8, 0],
  disc: 1.34,
};
export const spine: Joint = {
  id: 'spine',
  range: [-8, 36],
  moves: 'Bend the back',
  centre: [0, 0, -1.6],
  bands: SPINE_BANDS,
  frames: spineFrames,
  bones: Object.fromEntries(
    [1, 2, 3, 4, 5].map((n) => [
      'v' + n,
      { mesh: 'vertebra', frame: 'V' + n, layer: 'bone', look: 'wood', seed: [n * 3.1, n * 7.7, n * 1.9], lean: [0.1 * n - 0.3, 0.06 * n] },
    ]),
  ),
  apart: {
    v2: [0, 1.5, 0],
    v3: [0, 3, 0],
    v4: [0, 4.5, 0],
    v5: [0, 6, 0],
    longL: [3, 3, -4.4],
    longR: [-3, 3, -4.4],
    deep: [-4.4, 3, 1],
    front: [0, 3, 3.6],
    tips: [0, 3, -2.6],
  },
  pins: [{ at: [0, -8.9, 0.2], r: 0.34 }],
  stand: -11.4,
  face: -62,
  rest: 0.18,
  box: [23, 29, 8.6, 0.4],
  open: [25, 36, 11.8, 0.6],
  discs: [
    ['V1', 'V2'],
    ['V2', 'V3'],
    ['V3', 'V4'],
    ['V4', 'V5'],
  ],
};
export const JOINTS: Record<JointId, Joint> = { knee, shoulder, ankle, spine };
