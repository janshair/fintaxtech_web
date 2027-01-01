// The six frame shapes. Every shape is sampled at the same number of points, in
// the same order, so any shape can turn into any other by moving points in
// straight lines: nothing can twist, tear or leave a lens outside its rim.
// Units are centimetres. x runs out from the nose, y up, z towards the viewer.
import { BufferAttribute, BufferGeometry } from 'three';

export const SHAPES = ['round', 'oval', 'rectangle', 'square', 'cat-eye', 'pilot'] as const;
export type Shape = (typeof SHAPES)[number];

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Blended minimum and maximum: they round off the join between two outlines.
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

type Spec = {
  a: number; // half width of the lens
  b: number; // half height
  n: number; // 2 is an ellipse; higher is squarer
  gap: number; // half the distance between the lenses
  rim: [number, number, number]; // rim width: top, side, bottom
  hinge: number; // height of the hinge
  bridge: number; // height of the bridge
  deep: number; // half height of the bridge
  warp: (x: number, y: number) => [number, number]; // x and y from -1 to 1
};
const SPECS: Record<Shape, Spec> = {
  round: {
    a: 2.34,
    b: 2.26,
    n: 2.06,
    gap: 1.02,
    rim: [0.4, 0.37, 0.34],
    hinge: 0.98,
    bridge: 0.72,
    deep: 0.27,
    warp: () => [0, 0],
  },
  oval: {
    a: 2.58,
    b: 1.78,
    n: 2.2,
    gap: 0.92,
    rim: [0.4, 0.38, 0.33],
    hinge: 0.72,
    bridge: 0.55,
    deep: 0.25,
    warp: (x, y) => [0.05 * y, 0.05 * x],
  },
  rectangle: {
    a: 2.68,
    b: 1.66,
    n: 3.7,
    gap: 0.86,
    rim: [0.46, 0.42, 0.34],
    hinge: 0.86,
    bridge: 0.62,
    deep: 0.27,
    warp: (x, y) => [0.1 * y * x + 0.07 * y * (x < 0 ? -1 : 0.4), 0.05 * x],
  },
  square: {
    a: 2.56,
    b: 2.1,
    n: 3.6,
    gap: 0.94,
    rim: [0.5, 0.45, 0.37],
    hinge: 1.16,
    bridge: 0.86,
    deep: 0.3,
    warp: (x, y) => [0.15 * y * x, 0.06 * x],
  },
  'cat-eye': {
    a: 2.62,
    b: 1.84,
    n: 2.75,
    gap: 0.88,
    rim: [0.52, 0.42, 0.31],
    hinge: 1.62,
    bridge: 0.5,
    deep: 0.27,
    warp: (x, y) => [
      0.3 * y * smooth(-0.3, 1, x) + 0.12 * y * x,
      0.78 * Math.pow(clamp((x + 0.55) / 1.55), 2.2) * smooth(-0.7, 0.9, y) +
        0.3 * Math.pow(clamp(x), 1.5) * smooth(0.5, -0.8, y) -
        0.1 * smooth(0.2, -1, x) * smooth(0, 1, y),
    ],
  },
  pilot: {
    a: 2.84,
    b: 2.36,
    n: 2.7,
    gap: 0.86,
    rim: [0.42, 0.35, 0.32],
    hinge: 1.38,
    bridge: 0.74,
    deep: 0.25,
    warp: (x, y) => [
      1.02 * Math.pow(clamp(-y * 0.5 + 0.5), 1.7) * smooth(0.75, -1, x) -
        0.34 * Math.pow(clamp(-y), 1.4) * smooth(-0.1, 1, x),
      -0.34 * smooth(0, 1, y) - 0.12 * x * smooth(0.1, 1, y) - 0.1 * smooth(0.3, 1, -y),
    ],
  },
};

export const HINGE_X = 6.6; // the hinge pin, both materials
export const TIP_X = 7.0; // outer edge of the front
export const HALF = 0.2; // half the thickness of an acetate front
const BEVEL = 0.165; // how far the polished edge rolls over
export const WRAP = 0.0115; // the front curves gently round the face
export const wrapZ = (x: number) => -WRAP * x * x;
const DOME = 0.034; // curve of the lens

export const CUT = 30; // points along the join at the middle of the bridge
export const ROUND = 246; // points round the rest
export const N = CUT + ROUND;

export type Anchors = {
  hinge: number;
  centre: number;
  low: number; // lowest point of the acetate front
  lowMetal: number; // and of the metal one
  pad: [number, number]; // where an acetate nose pad sits
  padMetal: [number, number];
  top: number;
  rivet: number;
  bridge: number; // height of the bridge
};
export type Built = {
  front: { p: Float32Array; n: Float32Array };
  metal: { p: Float32Array; n: Float32Array };
  lens: { p: Float32Array; n: Float32Array };
  edge: { p: Float32Array; n: Float32Array };
  anchors: Anchors;
  // The same outlines flat, for the line drawings: one lens, and half the front.
  flat: { lens: Float64Array; half: Float64Array };
};

// The lens outline as a radius for every direction from the lens centre.
function outline(s: Spec) {
  const M = 1440,
    angle = new Float64Array(M),
    radius = new Float64Array(M);
  const pow = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (let i = 0; i < M; i++) {
    const t = (i / M) * TAU;
    const u = pow(Math.cos(t), 2 / s.n),
      v = pow(Math.sin(t), 2 / s.n);
    const [dx, dy] = s.warp(u, v);
    const x = u * s.a + dx,
      y = v * s.b + dy;
    angle[i] = Math.atan2(y, x);
    radius[i] = Math.hypot(x, y);
  }
  // Resample evenly by direction, then ease out any tight spots.
  const E = 720;
  let even = new Float64Array(E);
  for (let i = 0; i < M; i++) {
    const j = (i + 1) % M;
    const a = angle[i];
    let b = angle[j];
    if (b < a - Math.PI) b += TAU;
    for (let k = Math.ceil((a / TAU) * E); k <= (b / TAU) * E; k++)
      even[((k % E) + E) % E] = mix(
        radius[i],
        radius[j],
        clamp(((k / E) * TAU - a) / (b - a || 1)),
      );
  }
  for (let pass = 0; pass < 24; pass++) {
    const next = new Float64Array(E);
    for (let i = 0; i < E; i++)
      next[i] = (even[(i + E - 1) % E] + 2 * even[i] + even[(i + 1) % E]) / 4;
    even = next;
  }
  return (a: number) => {
    const f = ((((a / TAU) % 1) + 1) % 1) * E,
      i = Math.floor(f);
    return mix(even[i % E], even[(i + 1) % E], f - i);
  };
}

const ROWS = (() => {
  // Close together over the rounded edge, far apart on the flat.
  const edge: number[] = [];
  for (let i = 0; i <= 6; i++) edge.push(BEVEL * (1 - Math.cos((i / 6) * (Math.PI / 2))));
  return edge;
})();
const FLAT = 3;
export const ACROSS = ROWS.length * 2 + FLAT; // front rows, rim to rim
const RING = ACROSS * 2;
const rowAt = (j: number, width: number, bevel: number) => {
  const reach = bevel / BEVEL;
  if (j < ROWS.length) return ROWS[j] * reach;
  if (j >= ACROSS - ROWS.length) return width - ROWS[ACROSS - 1 - j] * reach;
  const a = bevel,
    b = width - a;
  return mix(a, b, (j - ROWS.length + 1) / (FLAT + 1));
};

function nearest(px: number, py: number, line: Float64Array, out: number[]) {
  let best = Infinity;
  for (let i = 0; i + 3 < line.length; i += 2) {
    const ax = line[i],
      ay = line[i + 1];
    const bx = line[i + 2] - ax,
      by = line[i + 3] - ay;
    const t = clamp(((px - ax) * bx + (py - ay) * by) / (bx * bx + by * by || 1));
    const dx = px - ax - bx * t,
      dy = py - ay - by * t;
    const d = dx * dx + dy * dy;
    if (d < best) {
      best = d;
      out[1] = dx;
      out[2] = dy;
      // The direction across the line, for points that sit right on it.
      out[3] = by;
      out[4] = -bx;
    }
  }
  out[0] = Math.sqrt(best);
}

export function buildShape(shape: Shape): Built {
  const s = SPECS[shape];
  const r = outline(s);
  const cx = s.gap + s.a;
  const tip = TIP_X - cx;
  const rimAt = (a: number) => {
    const v = Math.sin(a);
    return v > 0 ? mix(s.rim[1], s.rim[0], v * v) : mix(s.rim[1], s.rim[2], v * v);
  };
  // Distance to the edge of the front, in lens coordinates: below zero is inside.
  const field = (out: number, y: number) => {
    // Flattened at the middle, so the two halves meet in one smooth curve.
    const x = Math.hypot(out + cx, 0.2) - cx;
    const a = Math.atan2(y, x),
      rho = Math.hypot(x, y);
    const e = 0.01,
      slope = (r(a + e) - r(a - e)) / (2 * e * r(a));
    const rim = (rho - r(a)) / Math.sqrt(1 + slope * slope) - rimAt(a);
    const wx = x + cx;
    const top = y - (s.bridge + s.deep - 0.1 * wx * wx),
      bottom = s.bridge - s.deep - 0.42 * wx * wx - y;
    const bridge = Math.max(smax(top, bottom, 0.06), x + s.a * 0.7);
    const half = 0.235;
    const under = (s.hinge - half) * Math.max(0.2, x / tip) * 0.94 + 0.02;
    const end = Math.max(
      smax(smax(y - s.hinge - half - 0.05 * (tip - x), under - y, 0.14), x - tip, 0.16),
      1 - x,
    );
    return smin(smin(rim, bridge, 0.55), end, 0.42);
  };
  const corner = (from: number, to: number) => {
    // Where the front's edge crosses the middle of the bridge.
    let a = from,
      b = to;
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (field(-cx, m) < 0) a = m;
      else b = m;
    }
    return a;
  };
  const yTop = corner(s.bridge, s.bridge + 2),
    yLow = corner(s.bridge, s.bridge - 2);
  const first = Math.PI - Math.atan2(yTop, cx),
    last = Math.PI - Math.atan2(yLow, cx);
  // Closer together beside the bridge, where the outline runs almost away from the lens.
  const spread = (t: number) => t - (0.9 * Math.sin(t * TAU)) / TAU;
  const theta = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++)
    theta[i] =
      i <= CUT ? mix(first, last, i / CUT) : mix(last, first + TAU, spread((i - CUT) / ROUND));
  const inner = new Float64Array((N + 1) * 2),
    outer = new Float64Array((N + 1) * 2);
  for (let i = 0; i <= N; i++) {
    const c = Math.cos(theta[i]),
      q = Math.sin(theta[i]);
    const from = r(theta[i]);
    inner[i * 2] = cx + c * from;
    inner[i * 2 + 1] = q * from;
    let reach = 0;
    if (i <= CUT) reach = -cx / c;
    else {
      let a = from + 0.1,
        b = a;
      while (b < from + 5 && field(c * b, q * b) < 0) ((a = b), (b += 0.03));
      for (let k = 0; k < 14; k++) {
        const m = (a + b) / 2;
        if (field(c * m, q * m) < 0) a = m;
        else b = m;
      }
      reach = a;
    }
    outer[i * 2] = cx + c * reach;
    outer[i * 2 + 1] = q * reach;
  }
  const edge = outer.slice(CUT * 2);
  const mirror = edge.slice();
  for (let i = 0; i < mirror.length; i += 2) mirror[i] = -mirror[i];

  // ---- Acetate front: a slab with every edge rolled over and polished.
  const half = N * RING;
  const fp = new Float32Array(half * 2 * 3),
    fn = new Float32Array(half * 2 * 3);
  const near = [0, 0, 0, 0, 0],
    other = [0, 0, 0, 0, 0];
  for (let i = 0; i < N; i++) {
    const ix = inner[i * 2],
      iy = inner[i * 2 + 1];
    const ox = outer[i * 2],
      oy = outer[i * 2 + 1];
    const width = Math.hypot(ox - ix, oy - iy);
    // On a slim rim the two rolled edges share the width, so they never meet in a crease.
    const bevel = Math.min(BEVEL, width * 0.44);
    for (let j = 0; j < ACROSS; j++) {
      const t = rowAt(j, width, bevel) / width;
      const x = mix(ix, ox, t),
        y = mix(iy, oy, t);
      nearest(x, y, inner, near);
      nearest(x, y, edge, other);
      let inside = true;
      if (other[0] < near[0]) ((inside = false), near.splice(0, 5, ...other));
      if (x < 1.4) {
        nearest(x, y, mirror, other);
        if (other[0] < near[0]) near.splice(0, 5, ...other);
      }
      const d = near[0];
      // Direction straight out of the solid, in the plane of the front.
      let gx: number, gy: number;
      if (d > 1e-4) ((gx = -near[1] / d), (gy = -near[2] / d));
      else {
        const l = Math.hypot(near[3], near[4]) || 1;
        gx = near[3] / l;
        gy = near[4] / l;
        const side = inside ? -1 : 1;
        const away = ((x - cx) * gx + y * gy) * side;
        if (away < 0) ((gx = -gx), (gy = -gy));
      }
      const roll = clamp(1 - d / bevel);
      const up = Math.sqrt(Math.max(0, 1 - roll * roll));
      const z = HALF - bevel + bevel * up;
      for (const face of [1, -1]) {
        const k = (i * RING + (face > 0 ? j : RING - 1 - j)) * 3;
        fp[k] = x;
        fp[k + 1] = y;
        fp[k + 2] = z * face + wrapZ(x);
        let nx = gx * roll;
        const nz = up * face;
        if (x < 1e-5) nx = 0;
        const bent = nx + 2 * WRAP * x * nz;
        const l = Math.hypot(bent, gy * roll, nz) || 1;
        fn[k] = bent / l;
        fn[k + 1] = (gy * roll) / l;
        fn[k + 2] = nz / l;
      }
    }
  }
  for (let i = 0; i < half * 3; i += 3) {
    const o = half * 3 + i;
    fp[o] = -fp[i];
    fp[o + 1] = fp[i + 1];
    fp[o + 2] = fp[i + 2];
    fn[o] = -fn[i];
    fn[o + 1] = fn[i + 1];
    fn[o + 2] = fn[i + 2];
  }

  // ---- Lens: a thin dome that fills the opening.
  const lensZ = (x: number, y: number) => {
    const u = x - cx;
    return 0.17 + wrapZ(cx) - 2 * WRAP * cx * u - DOME * (u * u + y * y);
  };
  const lp = new Float32Array(LENS_COUNT * 2 * 3),
    ln = new Float32Array(LENS_COUNT * 2 * 3);
  const ep = new Float32Array(N * 4 * 2 * 3),
    en = new Float32Array(N * 4 * 2 * 3);
  for (const side of [1, -1]) {
    const base = side > 0 ? 0 : LENS_COUNT;
    for (let j = 0; j <= LENS_ROWS; j++)
      for (let i = 0; i < N; i++) {
        const t = j / LENS_ROWS;
        const grow = 1 + 0.03 / Math.hypot(inner[i * 2] - cx, inner[i * 2 + 1]);
        const x = cx + (inner[i * 2] - cx) * t * grow,
          y = inner[i * 2 + 1] * t * grow;
        const k = (base + j * N + i) * 3;
        const nx = 2 * WRAP * cx + 2 * DOME * (x - cx),
          ny = 2 * DOME * y;
        const l = Math.hypot(nx, ny, 1);
        lp.set([x * side, y, lensZ(x, y)], k);
        ln.set([(nx / l) * side, ny / l, 1 / l], k);
      }
    const at = side > 0 ? 0 : N * 4;
    for (let i = 0; i < N; i++) {
      const dx = inner[i * 2] - cx,
        dy = inner[i * 2 + 1];
      const l = Math.hypot(dx, dy);
      const q = (i + 1) % N,
        p = (i + N - 1) % N;
      let ox = inner[q * 2 + 1] - inner[p * 2 + 1],
        oy = -(inner[q * 2] - inner[p * 2]);
      const ol = Math.hypot(ox, oy);
      ox /= ol;
      oy /= ol;
      const x = inner[i * 2] + (dx / l) * 0.03,
        y = inner[i * 2 + 1] + (dy / l) * 0.03;
      const z = lensZ(x, y);
      [0, 0.05, 0.13, 0.18].forEach((deep, j) => {
        const k = (at + j * N + i) * 3;
        const swell = j === 1 || j === 2 ? 0.03 : 0;
        ep.set([(x + ox * swell) * side, y + oy * swell, z - deep], k);
        const tilt = j < 2 ? 0.5 : -0.5;
        const m = Math.hypot(1, tilt);
        en.set([(ox / m) * side, oy / m, tilt / m], k);
      });
    }
  }

  // ---- Metal front: a fine rim, a bridge and a folded end piece.
  const at = (a: number, out = 0.055) => {
    const rr = r(a),
      e = 0.01;
    const slope = (r(a + e) - r(a - e)) / (2 * e);
    let nx = rr * Math.cos(a) + slope * Math.sin(a),
      ny = rr * Math.sin(a) - slope * Math.cos(a);
    const l = Math.hypot(nx, ny);
    nx /= l;
    ny /= l;
    return [cx + rr * Math.cos(a) + nx * out, rr * Math.sin(a) + ny * out] as const;
  };
  // The direction whose point on the rim sits at height y, on the nose side or the far side.
  const towards = (y: number, nose: boolean) => {
    let a = nose ? Math.PI / 2 : 0,
      b = nose ? Math.PI * 1.5 : Math.PI / 2;
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      const above = at(m)[1] > y;
      if (above === nose) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  const pieces: Piece[] = [];
  const rimPath = (side: number) =>
    Array.from({ length: N }, (_, i) => {
      const [x, y] = at(theta[i]);
      return [x * side, y, wrapZ(x) - 0.02] as Point;
    });
  const wire = { hu: () => 0.066, hv: () => 0.095, n: 2.8 };
  for (const side of [1, -1]) pieces.push(sweep(rimPath(side), wire, 10, true));
  const arch = (y: number, rise: number, thick: number) => {
    const [x0, y0] = at(towards(y, true), 0.07);
    return sweep(
      Array.from({ length: 29 }, (_, i) => {
        const t = (i / 28) * 2 - 1;
        const lift = Math.pow(1 - t * t, 0.75);
        return [t * x0, y0 + rise * lift, wrapZ(x0) + 0.03 + 0.13 * lift] as Point;
      }),
      { hu: () => thick, hv: () => thick * 1.15, n: 2.3 },
      12,
      false,
    );
  };
  const pilot = shape === 'pilot';
  pieces.push(arch(s.bridge - (pilot ? 0.55 : 0.05), pilot ? 0.16 : 0.24, 0.082));
  pieces.push(pilot ? arch(s.bridge + 0.62, 0.06, 0.07) : arch(s.bridge - 0.05, 0.24, 0.05));
  const join = at(towards(s.hinge - 0.02, false), 0.03);
  for (const side of [1, -1]) {
    const from = [join[0], join[1], wrapZ(join[0])] as Point;
    const path: Point[] = [];
    const cornerX = 6.79,
      back = -0.78,
      fz = wrapZ(6.6) + 0.02,
      bend = 0.17;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      path.push([
        mix(from[0], cornerX - bend, t),
        mix(from[1], s.hinge, smooth(0, 1, t)),
        mix(from[2], fz, t),
      ]);
    }
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      path.push([cornerX - bend + Math.sin(a) * bend, s.hinge, fz - (1 - Math.cos(a)) * bend]);
    }
    for (let i = 1; i <= 4; i++) path.push([cornerX, s.hinge, mix(fz - bend, back, i / 4)]);
    pieces.push(
      sweep(
        path.map(([x, y, z]) => [x * side, y, z] as Point),
        { hu: () => 0.055, hv: (t) => mix(0.1, 0.17, smooth(0, 0.5, t)), n: 4 },
        14,
        false,
        [0, 1, 0],
      ),
    );
  }
  // Pad arms: a small bent wire from the rim to the back of each nose pad.
  const padAngle = towards(-0.28, true);
  const [ax, ay] = at(padAngle, 0);
  const pad: [number, number] = [Math.max(0.56, ax - 0.34), ay - 0.3];
  for (const side of [1, -1]) {
    const key: Point[] = [
      [ax, ay, wrapZ(ax) - 0.08],
      [ax + 0.12, ay - 0.02, wrapZ(ax) - 0.3],
      [ax + 0.06, ay - 0.12, -0.55],
      [pad[0] + 0.2, pad[1] + 0.05, -0.62],
      [pad[0] + 0.07, pad[1], -0.56],
    ];
    pieces.push(
      sweep(
        curve(key, 20).map(([x, y, z]) => [x * side, y, z] as Point),
        {
          hu: () => 0.034,
          hv: () => 0.034,
          n: 2,
        },
        8,
        false,
        [0, 1, 0],
      ),
    );
  }
  const metal = join2(pieces);
  let lowest = 0;
  for (let i = 1; i < metal.p.length; i += 3) lowest = Math.min(lowest, metal.p[i]);

  let low = 0,
    top = 0;
  for (let i = 0; i < N; i++) {
    low = Math.min(low, outer[i * 2 + 1]);
    top = Math.max(top, outer[i * 2 + 1]);
  }
  // The flank beside the nose, where an acetate front carries its pads.
  let flank = 0,
    gapAt = Infinity;
  for (let i = CUT; i < N; i++) {
    const y = outer[i * 2 + 1];
    if (outer[i * 2] < cx && Math.abs(y + 0.5) < gapAt)
      ((gapAt = Math.abs(y + 0.5)), (flank = outer[i * 2]));
  }
  return {
    front: { p: fp, n: fn },
    metal,
    lens: { p: lp, n: ln },
    edge: { p: ep, n: en },
    flat: { lens: inner, half: edge },
    anchors: {
      hinge: s.hinge,
      centre: cx,
      low,
      lowMetal: lowest,
      top,
      pad: [flank + 0.1, -0.52],
      padMetal: pad,
      rivet: s.hinge,
      bridge: s.bridge,
    },
  };
}

// ---- Small modelling kit -------------------------------------------------------------
export type Point = [number, number, number];
type Section = { hu: (t: number) => number; hv: (t: number) => number; n: number };
type Piece = { p: number[]; n: number[]; index: number[]; core: number[] };

export function curve(key: Point[], count: number): Point[] {
  const out: Point[] = [];
  for (let i = 0; i <= count; i++) {
    const f = (i / count) * (key.length - 1),
      k = Math.min(key.length - 2, Math.floor(f)),
      t = f - k;
    const a = key[Math.max(0, k - 1)],
      b = key[k],
      c = key[k + 1],
      d = key[Math.min(key.length - 1, k + 2)];
    out.push(
      [0, 1, 2].map(
        (q) =>
          0.5 *
          (2 * b[q] +
            (c[q] - a[q]) * t +
            (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
            (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t),
      ) as Point,
    );
  }
  return out;
}

// Draws a rounded section along a path. The section stays upright: its height
// follows y as closely as the path allows.
export function sweep(
  path: Point[],
  section: Section,
  sides: number,
  closed: boolean,
  upright: Point = [0, 0, 1],
): Piece {
  const P = path.length;
  const p: number[] = [],
    index: number[] = [],
    core: number[] = [];
  let run = 0;
  // For a path in the plane of the front, "up" is towards the viewer.
  const up = upright;
  for (let i = 0; i < P; i++) {
    const a = path[closed ? (i + P - 1) % P : Math.max(0, i - 1)],
      b = path[closed ? (i + 1) % P : Math.min(P - 1, i + 1)];
    let tx = b[0] - a[0],
      ty = b[1] - a[1],
      tz = b[2] - a[2];
    const l = Math.hypot(tx, ty, tz);
    tx /= l;
    ty /= l;
    tz /= l;
    // u = t × up, v = u × t
    let ux = ty * up[2] - tz * up[1],
      uy = tz * up[0] - tx * up[2],
      uz = tx * up[1] - ty * up[0];
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul;
    uy /= ul;
    uz /= ul;
    const vx = uy * tz - uz * ty,
      vy = uz * tx - ux * tz,
      vz = ux * ty - uy * tx;
    if (i)
      run += Math.hypot(
        path[i][0] - path[i - 1][0],
        path[i][1] - path[i - 1][1],
        path[i][2] - path[i - 1][2],
      );
    const t = i / (P - 1);
    const hu = section.hu(t),
      hv = section.hv(t);
    for (let j = 0; j < sides; j++) {
      const g = (j / sides) * TAU;
      const c = Math.cos(g),
        q = Math.sin(g);
      const u = Math.sign(c) * Math.pow(Math.abs(c), 2 / section.n) * hu,
        v = Math.sign(q) * Math.pow(Math.abs(q), 2 / section.n) * hv;
      p.push(
        path[i][0] + ux * u + vx * v,
        path[i][1] + uy * u + vy * v,
        path[i][2] + uz * u + vz * v,
      );
      core.push(run, v, u);
    }
  }
  const spans = closed ? P : P - 1;
  for (let i = 0; i < spans; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      const c = ((i + 1) % P) * sides + j,
        d = ((i + 1) % P) * sides + ((j + 1) % sides);
      index.push(a, b, c, b, d, c);
    }
  if (!closed)
    for (const end of [0, P - 1]) {
      // A flat end, with its own points so its edge stays crisp.
      const base = p.length / 3;
      for (let j = 0; j < sides; j++) {
        const k = (end * sides + j) * 3;
        p.push(p[k], p[k + 1], p[k + 2]);
        core.push(core[k], core[k + 1], core[k + 2]);
      }
      for (let j = 1; j < sides - 1; j++)
        if (end) index.push(base, base + j, base + j + 1);
        else index.push(base, base + j + 1, base + j);
    }
  const n = normals(p, index);
  // Point every face outwards, whichever way the path runs.
  let out = 0;
  for (let j = 0; j < sides; j++) {
    const k = (Math.floor(P / 2) * sides + j) * 3,
      m = Math.floor(P / 2);
    out +=
      (p[k] - path[m][0]) * n[k] +
      (p[k + 1] - path[m][1]) * n[k + 1] +
      (p[k + 2] - path[m][2]) * n[k + 2];
  }
  if (out < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];
    for (let i = 0; i < n.length; i++) n[i] = -n[i];
  }
  return { p, n, index, core };
}
function normals(p: number[], index: number[]) {
  const n = new Array<number>(p.length).fill(0);
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const ux = p[b] - p[a],
      uy = p[b + 1] - p[a + 1],
      uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a],
      vy = p[c + 1] - p[a + 1],
      vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const k of [a, b, c]) ((n[k] += x), (n[k + 1] += y), (n[k + 2] += z));
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
  return n;
}
let metalIndex: number[] = [];
function join2(pieces: Piece[]) {
  const p: number[] = [],
    n: number[] = [],
    index: number[] = [];
  for (const piece of pieces) {
    const base = p.length / 3;
    for (const v of piece.p) p.push(v);
    for (const v of piece.n) n.push(v);
    for (const v of piece.index) index.push(v + base);
  }
  if (!metalIndex.length) metalIndex = index;
  return { p: new Float32Array(p), n: new Float32Array(n) };
}
export function pieceGeometry(piece: Piece) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(piece.p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(piece.n), 3));
  g.setAttribute('core', new BufferAttribute(new Float32Array(piece.core), 3));
  g.setIndex(piece.index);
  return g;
}

// ---- Faces, shared by every shape ----------------------------------------------------
const LENS_ROWS = 10;
const LENS_COUNT = (LENS_ROWS + 1) * N;
function frontIndex() {
  const index: number[] = [];
  const half = N * RING;
  for (let i = 0; i < N; i++) {
    const q = (i + 1) % N;
    for (let j = 0; j < RING; j++) {
      // No wall where the two halves meet at the bridge.
      if (j === ACROSS - 1 && i < CUT) continue;
      const k = (j + 1) % RING;
      const a = i * RING + j,
        b = i * RING + k,
        c = q * RING + j,
        d = q * RING + k;
      index.push(a, b, c, b, d, c);
      index.push(half + a, half + c, half + b, half + b, half + c, half + d);
    }
  }
  return index;
}
const grid = (rows: number, count: number) => {
  const index: number[] = [];
  for (const side of [0, 1])
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < N; i++) {
        const o = side * count,
          q = (i + 1) % N;
        const a = o + j * N + i,
          b = o + j * N + q,
          c = a + N,
          d = b + N;
        if (side) index.push(a, b, c, b, d, c);
        else index.push(a, c, b, b, c, d);
      }
  return index;
};
export const faces = {
  front: frontIndex,
  metal: () => metalIndex,
  lens: () => grid(LENS_ROWS, LENS_COUNT),
  edge: () => grid(3, N * 4),
};

export function morph(
  g: BufferGeometry,
  a: { p: Float32Array; n: Float32Array },
  b: { p: Float32Array; n: Float32Array },
  t: number,
) {
  const p = g.attributes.position as BufferAttribute,
    n = g.attributes.normal as BufferAttribute;
  const P = p.array as Float32Array,
    Q = n.array as Float32Array;
  if (t <= 0 || a === b) (P.set(a.p), Q.set(a.n));
  else if (t >= 1) (P.set(b.p), Q.set(b.n));
  else
    for (let i = 0; i < P.length; i++) {
      P[i] = a.p[i] + (b.p[i] - a.p[i]) * t;
      Q[i] = a.n[i] + (b.n[i] - a.n[i]) * t;
    }
  p.needsUpdate = n.needsUpdate = true;
}
export function shell(data: { p: Float32Array; n: Float32Array }, index: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(data.p.slice(), 3));
  g.setAttribute('normal', new BufferAttribute(data.n.slice(), 3));
  g.setIndex(index);
  return g;
}
