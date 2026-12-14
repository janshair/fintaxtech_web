// Boards and joints, built in code. Every board is made in its own frame
// (centred on 0,0,0) so its grain, end grain and joints stay true however the
// piece is resized: nothing is ever scaled, it is rebuilt.
//
// Each vertex carries aWood = (kind, seed, joint, glue): kind 0 long grain, 1
// end grain, 2 a recess (housing, mortise, groove); joint 1 where the vertex
// is part of a joint, for "Show the joints"; glue, the width in cm of the
// boards a wide panel is glued up from (0 for a single board). UVs are in centimetres with the
// grain running along u; the material scales them to the texture.
import { BoxGeometry, BufferAttribute, BufferGeometry, ExtrudeGeometry, Shape, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Axis = 0 | 1 | 2;
export type V3 = [number, number, number];

// A stable random number from a string, so a board keeps its figure.
export function seeded(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

// Writes uv and aWood for one piece of a board. `half` is the half size of
// the board the piece belongs to: long-grain faces unwrap around it, so the
// figure runs over an edge the way it does on a real board.
function paint(
  g: BufferGeometry,
  grain: Axis,
  half: V3,
  seed: number,
  kind: number,
  joint: number,
  axisOf: (tri: number, n: Vector3) => Axis,
  glue = 0,
) {
  const pos = g.attributes.position;
  const count = pos.count;
  const uv = new Float32Array(count * 2);
  const wood = new Float32Array(count * 4);
  const [c1, c2] = ([0, 1, 2] as Axis[]).filter((a) => a !== grain);
  const A = half[c1],
    B = half[c2];
  const offU = seed * 517.3,
    offV = seed * 91.7;
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3();
  for (let t = 0; t < count; t += 3) {
    a.fromBufferAttribute(pos, t);
    b.fromBufferAttribute(pos, t + 1);
    c.fromBufferAttribute(pos, t + 2);
    n.subVectors(c, b).cross(a.clone().sub(b)).normalize();
    const axis = axisOf(t / 3, n);
    const sign = Math.sign(n.getComponent(axis)) || 1;
    for (let k = 0; k < 3; k++) {
      const p = [a, b, c][k];
      const i = t + k;
      const P = [p.x, p.y, p.z];
      let end = kind;
      if (axis === grain && kind === 0) {
        end = 1;
        uv[i * 2] = P[c1];
        uv[i * 2 + 1] = P[c2];
      } else {
        let s: number;
        if (axis === c2 && sign > 0) s = P[c1];
        else if (axis === c1 && sign > 0) s = A + (B - P[c2]);
        else if (axis === c2) s = A + 2 * B + (A - P[c1]);
        else s = 3 * A + 2 * B + (P[c2] + B);
        uv[i * 2] = P[grain] + offU;
        uv[i * 2 + 1] = s + offV;
      }
      wood[i * 4] = end;
      wood[i * 4 + 1] = seed;
      wood[i * 4 + 2] = joint;
      wood[i * 4 + 3] = glue;
    }
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('aWood', new BufferAttribute(wood, 4));
  return g;
}

const dominant = (n: Vector3): Axis => {
  const x = Math.abs(n.x),
    y = Math.abs(n.y),
    z = Math.abs(n.z);
  return x >= y && x >= z ? 0 : y >= z ? 1 : 2;
};

// A board piece: a box with eased (slightly rounded) arrises.
export type Piece = {
  size: V3;
  at?: V3; // centre, in the board's frame
  ease?: number; // corner radius, cm
  kind?: 0 | 2;
  joint?: boolean;
};
function boxPiece(p: Piece, grain: Axis, half: V3, seed: number, glue: number) {
  const [w, h, d] = p.size;
  const r = Math.min(p.ease ?? 0.35, Math.min(w, h, d) / 2 - 0.01);
  // RoundedBoxGeometry with no rounding is a unit box: use a plain one.
  let g: BufferGeometry =
    r > 0.02 ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d);
  if (g.index) g = g.toNonIndexed();
  const faceTris = g.attributes.position.count / 3 / 6;
  const rounded = r > 0.02;
  if (p.at) g.translate(...p.at);
  return paint(
    g,
    grain,
    half,
    seed,
    p.kind ?? 0,
    p.joint ? 1 : 0,
    (tri, n) => (rounded ? (Math.floor(Math.floor(tri / faceTris) / 2) as Axis) : dominant(n)),
    p.joint || p.kind ? 0 : glue,
  );
}

// A prism: a 2D outline in the plane of two axes, extruded along the third.
// Used for dovetail tails and pins.
export type Prism = {
  outline: [number, number][]; // in (u, v) of the plane
  plane: [Axis, Axis]; // which board axes u and v run along
  from: number; // extrusion start along the remaining axis
  to: number;
  joint?: boolean;
};
function prismPiece(p: Prism, grain: Axis, half: V3, seed: number) {
  const shape = new Shape(p.outline.map(([u, v]) => ({ x: u, y: v }) as never));
  const depth = p.to - p.from;
  let g: BufferGeometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: 1 });
  if (g.index) g = g.toNonIndexed();
  // Extruded along z in shape space: map (x, y, z) to the board's axes.
  const [ua, va] = p.plane;
  const wa = ([0, 1, 2] as Axis[]).find((a) => a !== ua && a !== va)!;
  const src = g.attributes.position;
  const out = new Float32Array(src.count * 3);
  for (let i = 0; i < src.count; i++) {
    out[i * 3 + ua] = src.getX(i);
    out[i * 3 + va] = src.getY(i);
    out[i * 3 + wa] = src.getZ(i) + p.from;
  }
  const g2 = new BufferGeometry();
  g2.setAttribute('position', new BufferAttribute(out, 3));
  // An odd axis permutation mirrors the shape: flip the winding back.
  const mirrored = (wa - ua + 3) % 3 === 1;
  if (mirrored) {
    const pos = g2.attributes.position.array as Float32Array;
    for (let t = 0; t < pos.length; t += 9)
      for (let k = 0; k < 3; k++) [pos[t + 3 + k], pos[t + 6 + k]] = [pos[t + 6 + k], pos[t + 3 + k]];
  }
  g2.computeVertexNormals();
  g.dispose();
  return paint(g2, grain, half, seed, 0, p.joint ? 1 : 0, (_t, n) => dominant(n));
}

// One whole board: its main body plus any tails, pins, tenons or recesses,
// merged into a single geometry.
export function board(
  key: string,
  grain: Axis,
  half: V3,
  pieces: Piece[],
  prisms: Prism[] = [],
  glue = 0,
) {
  const seed = seeded(key);
  const parts = [
    ...pieces.map((p) => boxPiece(p, grain, half, seed, glue)),
    ...prisms.map((p) => prismPiece(p, grain, half, seed)),
  ];
  for (const g of parts) {
    for (const name of Object.keys(g.attributes))
      if (!['position', 'normal', 'uv', 'aWood'].includes(name)) g.deleteAttribute(name);
    g.clearGroups();
  }
  const merged = parts.length === 1 ? parts[0] : mergeGeometries(parts, false)!;
  if (parts.length > 1) parts.forEach((g) => g.dispose());
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

// A plain board of w × h × d with the grain along `grain`.
export function plank(key: string, size: V3, grain: Axis, ease?: number, glue = 0) {
  const half: V3 = [size[0] / 2, size[1] / 2, size[2] / 2];
  return board(key, grain, half, [{ size, ease }], [], glue);
}

// Through dovetails where a vertical side (tails) meets a horizontal top
// (pins). Both are drawn in the side's frame: x across the side's thickness,
// y up, z front to back. Returns the outlines for the tails (on the side)
// and the pins (on the top), both in the y–z plane, extruded across x.
export function dovetails(depth: number, thick: number, baseY: number) {
  const n = Math.max(2, Math.round(depth / 7.5));
  const pitch = depth / n;
  const flare = thick / 6; // 1 in 6
  const pinTop = Math.min(1.2, pitch * 0.18); // narrow end of a pin
  const tails: [number, number][][] = [];
  const pins: [number, number][][] = [];
  const z0 = -depth / 2;
  const y0 = baseY,
    y1 = baseY + thick;
  // Pins at every pitch line, half pins at both edges.
  for (let i = 0; i <= n; i++) {
    const zc = z0 + i * pitch;
    const half = pinTop / 2;
    const lo = Math.max(z0, zc - half - flare),
      hi = Math.min(-z0, zc + half + flare);
    const loT = Math.max(z0, zc - half),
      hiT = Math.min(-z0, zc + half);
    pins.push([
      [lo, y0],
      [hi, y0],
      [hiT, y1],
      [loT, y1],
    ]);
    if (i < n) {
      const zn = zc + pitch;
      tails.push([
        [zc + half + flare, y0],
        [zn - half - flare, y0],
        [zn - half, y1],
        [zc + half, y1],
      ]);
    }
  }
  return { tails, pins };
}
