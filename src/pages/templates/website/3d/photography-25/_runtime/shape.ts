// Turned and milled parts. Everything on the camera is one outline swept along
// one profile, with real fillets on the corners, so light rolls over the edges
// the way it does on machined metal. Normals are exact, never averaged.
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

// A point on an outline: position, outward normal, distance travelled.
export type Outline = { x: number; y: number; nx: number; ny: number; s: number }[];
// Profile corner: outward offset, height, and an optional fillet radius.
export type Corner = [offset: number, height: number, fillet?: number];
type Rung = { o: number; h: number; no: number; nh: number; v: number };

// Phones get rounder numbers: fewer segments on every curve.
let detail = 1;
export const setDetail = (d: number) => (detail = d);

export function circle(full = 96): Outline {
  const segments = Math.max(12, Math.round(full * detail));
  return Array.from({ length: segments + 1 }, (_, i) => {
    const a = (i / segments) * Math.PI * 2;
    return { x: 0, y: 0, nx: Math.cos(a), ny: Math.sin(a), s: i / segments };
  });
}
// Outline from plain points, with smooth normals except where `crease` is hit.
function trace(points: [number, number][], crease = 0.9): Outline {
  const n = points.length,
    out: Outline = [];
  let s = 0;
  const seg = points.map((p, i) => {
    const q = points[(i + 1) % n];
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      l = Math.hypot(dx, dy) || 1;
    return { nx: dy / l, ny: -dx / l, l };
  });
  for (let i = 0; i <= n; i++) {
    const p = points[i % n],
      a = seg[(i - 1 + n) % n],
      b = seg[i % n];
    if (a.nx * b.nx + a.ny * b.ny < crease) {
      if (i > 0) out.push({ x: p[0], y: p[1], nx: a.nx, ny: a.ny, s });
      if (i < n) out.push({ x: p[0], y: p[1], nx: b.nx, ny: b.ny, s });
    } else {
      const l = Math.hypot(a.nx + b.nx, a.ny + b.ny);
      out.push({ x: p[0], y: p[1], nx: (a.nx + b.nx) / l, ny: (a.ny + b.ny) / l, s });
    }
    s += b.l;
  }
  const total = out[out.length - 1].s;
  out.forEach((p) => (p.s /= total));
  return out;
}
export function roundedRect(w: number, d: number, r: number, steps = 12): Outline {
  const out: Outline = [];
  let s = 0,
    px = 0,
    py = 0;
  const corners: [number, number, number][] = [
    [w / 2 - r, d / 2 - r, 0],
    [-w / 2 + r, d / 2 - r, 1],
    [-w / 2 + r, -d / 2 + r, 2],
    [w / 2 - r, -d / 2 + r, 3],
  ];
  const push = (x: number, y: number, nx: number, ny: number) => {
    if (out.length) s += Math.hypot(x - px, y - py);
    px = x;
    py = y;
    out.push({ x, y, nx, ny, s });
  };
  for (const [cx, cy, q] of corners)
    for (let i = 0; i <= steps; i++) {
      const a = (q + i / steps) * (Math.PI / 2);
      push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a));
    }
  push(out[0].x, out[0].y, out[0].nx, out[0].ny);
  out.forEach((p) => (p.s /= s));
  return out;
}
// Straight knurling and rubber ribs: raised teeth with sloping flanks.
export function gear(
  radius: number,
  teeth: number,
  depth: number,
  land = 0.5,
  flank = 0.14,
): Outline {
  const points: [number, number][] = [];
  const pitch = (Math.PI * 2) / teeth;
  const at = (a: number, r: number) => points.push([Math.cos(a) * r, Math.sin(a) * r]);
  for (let i = 0; i < teeth; i++) {
    const a = i * pitch,
      top = land * pitch,
      f = flank * pitch;
    at(a, radius);
    if (top > 0.03 && detail === 1) at(a + top / 2, radius);
    at(a + top, radius);
    at(a + top + f, radius - depth);
    const rest = pitch - top - 2 * f;
    if (rest > 0.03 && detail === 1) at(a + top + f + rest / 2, radius - depth);
    at(a + pitch - f, radius - depth);
  }
  return trace(points);
}

function rungs(corners: Corner[], closed: boolean, steps: number): Rung[][] {
  const n = corners.length;
  const runs: Rung[][] = [];
  let run: Rung[] = [];
  let v = 0;
  const count = closed ? n : n - 1;
  const seg = Array.from({ length: count }, (_, i) => {
    const a = corners[i],
      b = corners[(i + 1) % n];
    const d = b[0] - a[0],
      h = b[1] - a[1],
      l = Math.hypot(d, h) || 1e-6;
    return { d: d / l, h: h / l, l, no: h / l, nh: -d / l };
  });
  const add = (o: number, h: number, no: number, nh: number) => {
    const last = run[run.length - 1];
    if (last) v += Math.hypot(o - last.o, h - last.h);
    run.push({ o, h, no, nh, v });
  };
  const corner = (i: number) => {
    const c = corners[i % n],
      a = seg[(i - 1 + count) % count],
      b = seg[i % count];
    const cos = a.d * b.d + a.h * b.h;
    const f = c[2] || 0;
    if (f <= 0 || cos > 0.9999) {
      add(c[0], c[1], a.no, a.nh);
      if (cos < 0.9999) {
        runs.push(run);
        run = [];
        add(c[0], c[1], b.no, b.nh);
      }
      return;
    }
    const turn = Math.acos(Math.max(-1, Math.min(1, cos)));
    const t = Math.min(f * Math.tan(turn / 2), a.l * 0.49, b.l * 0.49);
    const r = t / Math.tan(turn / 2);
    const side = Math.sign(a.d * b.h - a.h * b.d) || 1; // + turns left (convex)
    const sx = c[0] - a.d * t,
      sy = c[1] - a.h * t;
    const cx = sx - a.no * r * side,
      cy = sy - a.nh * r * side;
    for (let k = 0; k <= steps; k++) {
      const q = (k / steps) * turn * side;
      const no = a.no * Math.cos(q) - a.nh * Math.sin(q),
        nh = a.no * Math.sin(q) + a.nh * Math.cos(q);
      add(cx + no * r * side, cy + nh * r * side, no, nh);
    }
  };
  if (closed) {
    // Start mid-segment so the seam never lands on a fillet.
    const c = corners[0],
      e = corners[1];
    const mo = (c[0] + e[0]) / 2,
      mh = (c[1] + e[1]) / 2;
    add(mo, mh, seg[0].no, seg[0].nh);
    for (let i = 1; i <= n; i++) corner(i);
    add(mo, mh, seg[0].no, seg[0].nh);
  } else {
    add(corners[0][0], corners[0][1], seg[0].no, seg[0].nh);
    for (let i = 1; i < n - 1; i++) corner(i);
    add(corners[n - 1][0], corners[n - 1][1], seg[count - 1].no, seg[count - 1].nh);
  }
  runs.push(run);
  return runs;
}

type SweepOptions = {
  closed?: boolean;
  steps?: number;
  axis?: 'z' | 'y';
  tile?: number; // texture size in scene units
  around?: number; // length once round, for tiling; measured when left out
  cap?: 'end' | 'start' | 'both';
};
// Sweep an outline along a profile. Axis z points forward out of the lens.
export function sweep(outline: Outline, corners: Corner[], options: SweepOptions = {}) {
  const { closed = false, steps = 4, axis = 'z', tile = 1, cap } = options;
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const put = (x: number, y: number, h: number, nx: number, ny: number, nh: number) => {
    if (axis === 'z') {
      position.push(x, y, h);
      normal.push(nx, ny, nh);
    } else {
      position.push(x, h, -y);
      normal.push(nx, nh, -ny);
    }
  };
  const m = outline.length;
  const widest = Math.max(...corners.map((c) => c[0]));
  let around = options.around || 0;
  if (!around)
    for (let i = 1; i < m; i++) {
      const a = outline[i - 1],
        b = outline[i];
      around += Math.hypot(
        b.x + b.nx * widest - a.x - a.nx * widest,
        b.y + b.ny * widest - a.y - a.ny * widest,
      );
    }
  const repeat = Math.max(1, Math.round(around / tile));
  const all = rungs(corners, closed, steps);
  for (const run of all) {
    const base = position.length / 3;
    for (const r of run)
      for (const p of outline) {
        put(p.x + p.nx * r.o, p.y + p.ny * r.o, r.h, p.nx * r.no, p.ny * r.no, r.nh);
        uv.push(p.s * repeat, r.v / tile);
      }
    for (let j = 0; j < run.length - 1; j++)
      for (let i = 0; i < m - 1; i++) {
        const a = base + j * m + i,
          b = a + 1,
          c = a + m,
          d = c + 1;
        index.push(a, b, c, b, d, c);
      }
  }
  const lid = (r: Rung, up: 1 | -1) => {
    const base = position.length / 3;
    let cx = 0,
      cy = 0;
    for (const p of outline) {
      cx += p.x / m;
      cy += p.y / m;
    }
    put(cx, cy, r.h, 0, 0, up);
    uv.push(cx / tile, cy / tile);
    for (const p of outline) {
      const x = p.x + p.nx * r.o,
        y = p.y + p.ny * r.o;
      put(x, y, r.h, 0, 0, up);
      uv.push(x / tile, y / tile);
    }
    for (let i = 1; i < m; i++)
      if (up > 0) index.push(base, base + i, base + i + 1);
      else index.push(base, base + i + 1, base + i);
  };
  const last = all[all.length - 1];
  if (cap === 'end' || cap === 'both') lid(last[last.length - 1], 1);
  if (cap === 'start' || cap === 'both') lid(all[0][0], -1);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}

// A hollow ring: outer radius can taper from back to front.
export function ring(
  z0: number,
  z1: number,
  inner: number,
  back: number,
  front = back,
  fillet = 0.05,
  outline = circle(),
  tile = 1,
) {
  return sweep(
    outline,
    [
      [inner, z0],
      [back, z0, fillet],
      [front, z1, fillet],
      [inner, z1, Math.min(fillet, 0.03)],
    ],
    { closed: true, tile, steps: 3 },
  );
}
// A solid turned knob or button standing on `z0`.
export function knob(z0: number, z1: number, radius: number, fillet = 0.06, outline = circle(64)) {
  return sweep(
    outline,
    [
      [radius, z0],
      [radius, z1, fillet],
      [radius * 0.5, z1],
    ],
    { cap: 'end', steps: 4 },
  );
}
// A ground glass element: spherical faces, straight edge.
// `bend` exaggerates the normals so a gentle curve still gathers the whole studio
// into small, bright shapes, as the stacked faces of a real lens do.
export function element(
  radius: number,
  edge: number,
  front: number,
  back: number,
  bend = 1.6,
  segments = 72,
) {
  const steps = 18;
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = [],
    uv: number[] = [];
  const face = (sag: number, z: number, up: 1 | -1) => {
    // sag > 0 bulges outwards. R is the radius of the sphere it is cut from.
    const flat = Math.abs(sag) < 1e-4;
    const R = flat ? 1e6 : (radius * radius + sag * sag) / (2 * Math.abs(sag));
    const base = position.length / 3;
    for (let j = 0; j <= steps; j++) {
      const r = (radius * j) / steps;
      const depth = flat ? 0 : (R - Math.sqrt(R * R - r * r)) * Math.sign(sag);
      const top = z + up * (sag - depth);
      const slope = flat ? 0 : (r / R) * Math.sign(sag);
      for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * Math.PI * 2;
        position.push(Math.cos(a) * r, Math.sin(a) * r, top);
        const lean = Math.max(-0.97, Math.min(0.97, slope * bend));
        const n = new Vector3(
          Math.cos(a) * lean,
          Math.sin(a) * lean,
          up * Math.sqrt(1 - lean * lean),
        );
        normal.push(n.x, n.y, n.z);
        uv.push(r / radius, i / segments);
      }
    }
    for (let j = 0; j < steps; j++)
      for (let i = 0; i < segments; i++) {
        const a = base + j * (segments + 1) + i,
          b = a + 1,
          c = a + segments + 1,
          d = c + 1;
        if (up > 0) index.push(a, c, d, a, d, b);
        else index.push(a, d, c, a, b, d);
      }
  };
  face(back, 0, -1);
  face(front, edge, 1);
  const base = position.length / 3;
  for (const z of [0, edge])
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      position.push(Math.cos(a) * radius, Math.sin(a) * radius, z);
      normal.push(Math.cos(a), Math.sin(a), 0);
      uv.push(1, i / segments);
    }
  for (let i = 0; i < segments; i++) {
    const a = base + i,
      c = a + segments + 1;
    index.push(a, a + 1, c, a + 1, c + 1, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}
