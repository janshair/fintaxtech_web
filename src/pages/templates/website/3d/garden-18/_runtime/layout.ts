// The garden's layout in plot units, shared by the 3D scene and the flat
// plan drawn on the visit card (so the page never needs three.js for it).
// Rectangles are [x0, z0, x1, z1]; x runs left to right, z back (house) to front.
export const LAYOUT = {
  lawn: [-3.85, -1.45, 4.55, 3.75],
  border: [-3.5, 4.0, 4.75, 4.85],
  backBed: [-0.6, -4.85, 1.15, -3.95],
  hedge: [-4.95, -1.35, -4.1, 3.45],
  patio: [-4.85, -4.85, -0.75, -1.75],
  oldPatio: [-4.7, -4.75, -2.3, -3.25],
  deck: [1.3, -4.85, 4.75, -1.85],
  raised: [
    [-2.95, 1.75, -1.25, 2.65],
    [-0.75, 2.4, 0.9, 3.3],
  ],
  fence: [4.6, -4.95, 5.05, 4.95],
  gate: [2.4, 3.8],
} as const;
export const PATH: [number, number][] = [
  [-0.75, -1.0],
  [0.05, -0.42],
  [0.85, 0.15],
  [1.65, 0.78],
  [2.45, 1.42],
  [3.25, 2.05],
  [3.95, 2.72],
];
