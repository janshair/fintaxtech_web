// Geometry for the real parts of the board. Units: one unit is about 60 mm, so
// a standard 18 mm module is 0.3 wide. x runs along the rail, y is up and +z
// faces the visitor.
import {
  BufferGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Path,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const M = 0.3; // one module
export const NOSE = 1.06; // front face of every device
export const PIVOT = 0.99;

export function roundedRect(shape: Shape | Path, w: number, h: number, r: number, x = 0, y = 0) {
  const l = x - w / 2,
    b = y - h / 2;
  shape.moveTo(l + r, b);
  shape.lineTo(l + w - r, b);
  shape.absarc(l + w - r, b + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(l + w, b + h - r);
  shape.absarc(l + w - r, b + h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(l + r, b + h);
  shape.absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(l, b + r);
  shape.absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}
export type Hole = { w: number; h: number; r: number; x?: number; y?: number };
// A flat plate with softened edges, its back at z = 0.
export function plate(
  w: number,
  h: number,
  r: number,
  depth: number,
  bevel: number,
  holes: Hole[] = [],
  steps = 4,
) {
  const s = roundedRect(new Shape(), w - bevel * 2, h - bevel * 2, r) as Shape;
  for (const o of holes)
    s.holes.push(
      roundedRect(new Path(), o.w + bevel * 2, o.h + bevel * 2, o.r, o.x ?? 0, o.y ?? 0) as Path,
    );
  const g = new ExtrudeGeometry(s, {
    depth: Math.max(0.001, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: steps,
    curveSegments: 8,
  });
  g.translate(0, 0, bevel);
  return g;
}
export const ring = (w: number, h: number, r: number, wall: number, depth: number, bevel = 0) =>
  plate(
    w,
    h,
    r,
    depth,
    bevel,
    [{ w: w - wall * 2, h: h - wall * 2, r: Math.max(0.02, r - wall) }],
    2,
  );

// A DIN-rail device: a stepped side profile pulled along x. `notch` leaves a
// scoop for the lever to swing in.
type P = [z: number, y: number];
function slab(points: P[], x0: number, x1: number, bevel: number) {
  const s = new Shape();
  points.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y)));
  s.closePath();
  const g = new ExtrudeGeometry(s, {
    depth: x1 - x0 - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
  });
  g.rotateY(Math.PI / 2);
  g.translate(x0 + bevel, 0, 0);
  return g;
}
const outline = (notch: boolean): P[] => {
  const scoop: P[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = 0.12 + (i / 10) * (Math.PI - 0.24);
    scoop.push([PIVOT + 0.07 - Math.sin(a) * 0.22, -Math.cos(a) * 0.185]);
  }
  return [
    [0.18, -0.71],
    [0.78, -0.71],
    [0.8, -0.69],
    [0.8, -0.4],
    [0.84, -0.37],
    [NOSE - 0.03, -0.37],
    [NOSE, -0.34],
    ...(notch ? scoop : []),
    [NOSE, 0.34],
    [NOSE - 0.03, 0.37],
    [0.84, 0.37],
    [0.8, 0.4],
    [0.8, 0.69],
    [0.78, 0.71],
    [0.18, 0.71],
  ];
};
// `lever`: [start, end] of the scoop along x, measured from the left edge.
export function deviceGeometry(modules: number, lever?: [number, number]) {
  const w = modules * M - 0.008,
    b = 0.007;
  if (!lever) return slab(outline(false), -w / 2, w / 2, b);
  const [a, z] = lever;
  return mergeGeometries([
    slab(outline(false), -w / 2, -w / 2 + a, b),
    slab(outline(true), -w / 2 + a - 0.004, -w / 2 + z + 0.004, 0.002),
    slab(outline(false), -w / 2 + z, w / 2, b),
  ]);
}
// The lever itself: a round hub and a flared thumb grip, pivoting on x.
export function leverGeometry(width: number, reach = 0.29) {
  const s = new Shape();
  const hub = 0.125;
  s.absarc(0, 0, hub, 0.42, Math.PI * 2 - 0.42, false);
  s.lineTo(-0, -hub);
  const t = new Shape();
  t.moveTo(0.02, -0.085);
  t.lineTo(-reach + 0.05, -0.062);
  t.quadraticCurveTo(-reach, -0.068, -reach, -0.03);
  t.quadraticCurveTo(-reach + 0.035, 0, -reach, 0.03);
  t.quadraticCurveTo(-reach, 0.068, -reach + 0.05, 0.062);
  t.lineTo(0.02, 0.085);
  t.closePath();
  const round = new Shape();
  round.absarc(0, 0, hub, 0, Math.PI * 2, false);
  const pull = (shape: Shape, w: number, bevel: number) => {
    const g = new ExtrudeGeometry(shape, {
      depth: w - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 3,
      curveSegments: 14,
    });
    g.rotateY(Math.PI / 2);
    g.translate(-w / 2 + bevel, 0, 0);
    return g;
  };
  return mergeGeometries([pull(round, width, 0.006), pull(t, width - 0.012, 0.016)]);
}

// The copper comb: a bar with a finger for every way.
export function busbarGeometry(xs: number[], from: number, to: number) {
  const s = new Shape();
  const top = 0.085,
    finger = 0.24,
    f = 0.045;
  s.moveTo(from, -0.085);
  s.lineTo(to, -0.085);
  s.lineTo(to, top);
  for (const x of [...xs].sort((a, b) => b - a)) {
    s.lineTo(x + f, top);
    s.lineTo(x + f, finger - 0.02);
    s.lineTo(x + f - 0.02, finger);
    s.lineTo(x - f + 0.02, finger);
    s.lineTo(x - f, finger - 0.02);
    s.lineTo(x - f, top);
  }
  s.lineTo(from, top);
  s.closePath();
  return new ExtrudeGeometry(s, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

// A cable that turns neat corners, the way a tidy board is dressed.
export function cableGeometry(
  points: [number, number, number][],
  radius: number,
  bend = 0.12,
  sides = 10,
) {
  const v = points.map((p) => new Vector3(...p));
  const path: Vector3[] = [v[0]];
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1].clone().sub(v[i]),
      b = v[i + 1].clone().sub(v[i]);
    const r = Math.min(bend, a.length() * 0.48, b.length() * 0.48);
    const p = v[i].clone().addScaledVector(a.normalize(), r),
      q = v[i].clone().addScaledVector(b.normalize(), r);
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      path.push(
        p
          .clone()
          .multiplyScalar((1 - t) * (1 - t))
          .addScaledVector(v[i], 2 * t * (1 - t))
          .addScaledVector(q, t * t),
      );
    }
  }
  path.push(v[v.length - 1]);
  const curve = new CatmullRomCurve3(path, false, 'centripetal');
  return new TubeGeometry(curve, Math.max(6, path.length * 3), radius, sides, false);
}

export const join = (list: BufferGeometry[]) =>
  mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
