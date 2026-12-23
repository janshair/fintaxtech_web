// The dog figurine, built in code. Soft shapes are blended into one distance
// field, then meshed as a single continuous skin, so the coat can grow across
// every join without a seam. Each vertex also carries what the fur needs:
// which way the hair lies, how long it grows there, and how sheltered it is.

export type Size = 'small' | 'medium' | 'large';
export type V3 = [number, number, number];

type Kind = 'body' | 'head' | 'muzzle' | 'leg' | 'paw' | 'ear' | 'tail';
type Part = {
  kind: Kind;
  // Tapered capsule from a to b, or an ellipsoid at a with radii r and a roll.
  a: V3;
  b?: V3;
  ra?: number;
  rb?: number;
  r?: V3;
  roll?: number;
  k: number; // softness of the join
  fur: number; // coat length here, relative to the body
  bone: [number, number]; // head weight at a and at b
  tail?: [number, number];
};

type Shape = {
  leg: number;
  bodyR: number;
  bodyL: number;
  headR: number;
  muzzle: number;
  neck: number;
  ear: number;
  scale: number;
};
// Proportions change with size, not just the scale.
export const SHAPES: Record<Size, Shape> = {
  small: {
    leg: 0.3,
    bodyR: 0.43,
    bodyL: 0.62,
    headR: 0.62,
    muzzle: 0.2,
    neck: 0.12,
    ear: 0.62,
    scale: 0.93,
  },
  medium: {
    leg: 0.52,
    bodyR: 0.47,
    bodyL: 0.9,
    headR: 0.59,
    muzzle: 0.29,
    neck: 0.2,
    ear: 0.66,
    scale: 0.92,
  },
  large: {
    leg: 0.86,
    bodyR: 0.52,
    bodyL: 1.22,
    headR: 0.57,
    muzzle: 0.4,
    neck: 0.34,
    ear: 0.6,
    scale: 0.86,
  },
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

let hitT = 0; // where along a capsule the last distance landed
function distance(p: Part, x: number, y: number, z: number) {
  if (p.b) {
    const ax = p.b[0] - p.a[0],
      ay = p.b[1] - p.a[1],
      az = p.b[2] - p.a[2];
    const px = x - p.a[0],
      py = y - p.a[1],
      pz = z - p.a[2];
    const t = clamp((px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az));
    hitT = t;
    return Math.hypot(px - ax * t, py - ay * t, pz - az * t) - mix(p.ra!, p.rb!, t);
  }
  hitT = 0;
  let px = x - p.a[0],
    py = y - p.a[1];
  const pz = z - p.a[2];
  if (p.roll) {
    const c = Math.cos(p.roll),
      s = Math.sin(p.roll);
    [px, py] = [c * px + s * py, -s * px + c * py];
  }
  const [rx, ry, rz] = p.r!;
  const k0 = Math.hypot(px / rx, py / ry, pz / rz);
  const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
}
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
function field(parts: Part[], x: number, y: number, z: number) {
  let d = 9;
  for (const p of parts) d = smin(d, distance(p, x, y, z), p.k);
  return d;
}
function gradient(parts: Part[], x: number, y: number, z: number): V3 {
  const e = 0.012;
  return norm([
    field(parts, x + e, y, z) - field(parts, x - e, y, z),
    field(parts, x, y + e, z) - field(parts, x, y - e, z),
    field(parts, x, y, z + e) - field(parts, x, y, z - e),
  ]);
}

// Cheap value noise for uneven lengths and patch edges.
const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x: number, y: number, z: number) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z);
  const f = [x - ix, y - iy, z - iz].map((t) => t * t * (3 - 2 * t));
  let v = 0;
  for (let i = 0; i < 8; i++) {
    const a = i & 1,
      b = (i >> 1) & 1,
      c = i >> 2;
    v +=
      hash(ix + a, iy + b, iz + c) *
      (a ? f[0] : 1 - f[0]) *
      (b ? f[1] : 1 - f[1]) *
      (c ? f[2] : 1 - f[2]);
  }
  return v;
}

function assemble(s: Shape) {
  const { leg, bodyR: R, bodyL, headR: H, muzzle: M, neck } = s;
  const Y = leg + R * 0.86,
    zF = bodyL / 2,
    zR = -bodyL / 2;
  const head: V3 = [0, Y + R * 0.5 + neck + H * 0.72, zF + 0.27 + neck * 0.35];
  const hy = head[1],
    hz = head[2];
  const b: Part[] = [];
  const add = (p: Partial<Part> & Pick<Part, 'kind' | 'a'>) =>
    b.push({ k: 0.16, fur: 1, bone: [0, 0], ...p });
  add({
    kind: 'body',
    a: [0, Y - 0.01, zR + 0.05],
    b: [0, Y + 0.03, zF - 0.02],
    ra: R * 0.95,
    rb: R,
  });
  add({
    kind: 'body',
    a: [0, Y + 0.02, zF + 0.1],
    r: [R * 0.9, R * 0.98, R * 0.8],
    fur: 1.12,
    k: 0.2,
  });
  add({
    kind: 'body',
    a: [0, Y + 0.16, zF + 0.04],
    b: [0, hy - H * 0.3, hz - 0.1],
    ra: R * 0.76,
    rb: H * 0.62,
    k: 0.2,
    fur: 1.1,
    bone: [0, 0.9],
  });
  const onHead = { bone: [1, 1] as [number, number] };
  add({ kind: 'head', a: head, r: [H * 1.06, H * 0.95, H * 0.95], fur: 0.85, k: 0.14, ...onHead });
  for (const x of [-1, 1]) {
    // Cheeks and brows give the face its softness.
    add({
      kind: 'head',
      a: [x * H * 0.46, hy - H * 0.34, hz + H * 0.42],
      r: [H * 0.42, H * 0.38, H * 0.42],
      fur: 0.8,
      k: 0.14,
      ...onHead,
    });
    add({
      kind: 'head',
      a: [x * H * 0.36, hy + H * 0.36, hz + H * 0.66],
      r: [H * 0.26, H * 0.16, H * 0.2],
      fur: 0.62,
      k: 0.12,
      ...onHead,
    });
    // The two halves of the top lip.
    add({
      kind: 'muzzle',
      a: [x * 0.105, hy - H * 0.34, hz + H * 0.86 + M * 0.52],
      r: [0.17, 0.145, 0.14 + M * 0.3],
      fur: 0.46,
      k: 0.08,
      ...onHead,
    });
  }
  add({
    kind: 'muzzle',
    a: [0, hy - H * 0.2, hz + H * 0.8 + M * 0.3],
    r: [0.2, 0.17, 0.2 + M * 0.5],
    fur: 0.36,
    k: 0.12,
    ...onHead,
  });
  add({
    kind: 'muzzle',
    a: [0, hy - H * 0.6, hz + H * 0.74 + M * 0.3],
    r: [0.17, 0.12, 0.15 + M * 0.3],
    fur: 0.6,
    k: 0.07,
    ...onHead,
  });
  for (const x of [-1, 1]) {
    const fx = x * (R * 0.56),
      rx = x * (R * 0.6);
    add({
      kind: 'leg',
      a: [fx, Y - 0.02, zF + 0.02],
      b: [fx * 1.04, 0.2, zF + 0.06],
      ra: 0.235,
      rb: 0.165,
      fur: 0.78,
      k: 0.13,
    });
    add({ kind: 'paw', a: [fx * 1.05, 0.13, zF + 0.15], r: [0.2, 0.145, 0.25], fur: 0.4, k: 0.08 });
    add({
      kind: 'leg',
      a: [rx * 0.92, Y - R * 0.2, zR + 0.02],
      r: [R * 0.5, R * 0.78, R * 0.68],
      fur: 0.95,
      k: 0.16,
    });
    add({
      kind: 'leg',
      a: [rx, Math.max(0.3, Y - R * 0.7), zR - 0.1],
      b: [rx * 1.04, 0.19, zR - 0.12],
      ra: 0.2,
      rb: 0.16,
      fur: 0.7,
      k: 0.13,
    });
    add({ kind: 'paw', a: [rx * 1.05, 0.13, zR - 0.02], r: [0.19, 0.14, 0.25], fur: 0.4, k: 0.08 });
  }
  const t0: V3 = [0, Y + R * 0.55, zR - R * 0.62];
  const tm: V3 = [0, t0[1] + 0.12, t0[2] - 0.46];
  const t1: V3 = [0, t0[1] + 0.68, t0[2] - 0.3];
  const bez = (t: number): V3 =>
    [0, 1, 2].map((i) => (1 - t) ** 2 * t0[i] + 2 * t * (1 - t) * tm[i] + t * t * t1[i]) as V3;
  for (let i = 0; i < 5; i++) {
    const u = i / 5,
      v = (i + 1) / 5;
    add({
      kind: 'tail',
      a: bez(u),
      b: bez(v),
      ra: mix(0.135, 0.085, u),
      rb: mix(0.135, 0.085, v),
      k: i ? 0.03 : 0.1,
      fur: mix(1.1, 1.5, v),
      tail: [u, v],
    });
  }
  // Ears are meshed on their own so they can flap without tearing the cheek.
  const ears: Part[] = [];
  const pivot: V3 = [H * 0.8, hy + H * 0.56, hz + 0.02];
  for (const x of [-1, 1])
    ears.push({
      kind: 'ear',
      a: [x * (pivot[0] + s.ear * 0.3), pivot[1] - s.ear * 0.44, pivot[2] + 0.02],
      r: [0.1, s.ear * 0.66, s.ear * 0.36],
      roll: x * 0.36,
      k: 0.01,
      fur: 1,
      bone: [1, 1],
    });
  return { parts: b, ears, head, pivot, tail: t0, tailTip: t1, Y, zF, zR };
}

export type DogMesh = {
  size: Size;
  scale: number;
  position: Float32Array;
  normal: Float32Array;
  flow: Float32Array;
  info: Float32Array; // fur length, shelter, second colour, unevenness
  bent: Float32Array;
  bone: Float32Array; // head, ear, tail
  index: Uint32Array;
  marks: {
    head: V3;
    neck: V3;
    ear: V3;
    tail: V3;
    tailTip: V3;
    eyes: { at: V3; out: V3 }[];
    nose: V3;
    smile: V3[];
    chest: V3;
    paws: V3[]; // middle of each foot
    claws: V3[]; // four on each front foot
    bodyY: number;
    front: number;
    back: number;
    top: number;
    headR: number;
    bodyR: number;
  };
  // Distance to the skin, for draping the bandana and seating bubbles.
  sdf: (x: number, y: number, z: number) => number;
  slope: (x: number, y: number, z: number) => V3;
  shadow: Uint8Array;
};
export const SHADOW_SIZE = 96;
export const SHADOW_SPAN = 4.2;

// Naive surface nets: one vertex per crossed cell, then pulled onto the surface.
function polygonise(parts: Part[], cell: number) {
  const lo: V3 = [9, 9, 9],
    hi: V3 = [-9, -9, -9];
  for (const p of parts) {
    const ends = p.b ? [p.a, p.b] : [p.a];
    const reach = p.b ? Math.max(p.ra!, p.rb!) : Math.max(...p.r!);
    for (const e of ends)
      for (let i = 0; i < 3; i++) {
        lo[i] = Math.min(lo[i], e[i] - reach);
        hi[i] = Math.max(hi[i], e[i] + reach);
      }
  }
  const pad = cell * 2.5;
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i] + pad * 2) / cell) + 1);
  const o = lo.map((v) => v - pad);
  const [nx, ny, nz] = n;
  const grid = new Float32Array(nx * ny * nz);
  for (let z = 0, i = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++, i++)
        grid[i] = field(parts, o[0] + x * cell, o[1] + y * cell, o[2] + z * cell);
  const at = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  const ids = new Int32Array(nx * ny * nz).fill(-1);
  const points: number[] = [],
    quads: number[] = [];
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        let count = 0,
          sx = 0,
          sy = 0,
          sz = 0;
        for (let e = 0; e < 12; e++) {
          const axis = e >> 2,
            u = e & 1,
            v = (e >> 1) & 1;
          const c = [0, 0, 0];
          c[(axis + 1) % 3] = u;
          c[(axis + 2) % 3] = v;
          const d = [...c];
          d[axis] = 1;
          const g0 = grid[at(x + c[0], y + c[1], z + c[2])],
            g1 = grid[at(x + d[0], y + d[1], z + d[2])];
          if (g0 < 0 === g1 < 0) continue;
          const t = g0 / (g0 - g1);
          sx += c[0] + (d[0] - c[0]) * t;
          sy += c[1] + (d[1] - c[1]) * t;
          sz += c[2] + (d[2] - c[2]) * t;
          count++;
        }
        if (!count) continue;
        ids[at(x, y, z)] = points.length / 3;
        points.push(
          o[0] + (x + sx / count) * cell,
          o[1] + (y + sy / count) * cell,
          o[2] + (z + sz / count) * cell,
        );
      }
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const g = grid[at(x, y, z)];
        for (let axis = 0; axis < 3; axis++) {
          const step = [0, 0, 0];
          step[axis] = 1;
          const g1 = grid[at(x + step[0], y + step[1], z + step[2])];
          if (g < 0 === g1 < 0) continue;
          const u = [0, 0, 0],
            v = [0, 0, 0];
          u[(axis + 1) % 3] = 1;
          v[(axis + 2) % 3] = 1;
          const a = ids[at(x, y, z)],
            b = ids[at(x - u[0], y - u[1], z - u[2])],
            c = ids[at(x - u[0] - v[0], y - u[1] - v[1], z - u[2] - v[2])],
            d = ids[at(x - v[0], y - v[1], z - v[2])];
          if (g < 0) quads.push(a, b, c, a, c, d);
          else quads.push(a, c, b, a, d, c);
        }
      }
  return { points, quads, grid: { data: grid, o: o as V3, n: n as V3, cell } };
}

// Read a grid back with smooth interpolation: far cheaper than the field.
type Grid = { data: Float32Array; o: V3; n: V3; cell: number };
function sampler({ data: grid, o, n: [nx, ny, nz], cell }: Grid) {
  const at = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  return (x: number, y: number, z: number) => {
    const gx = clamp((x - o[0]) / cell, 0, nx - 1.001),
      gy = clamp((y - o[1]) / cell, 0, ny - 1.001),
      gz = clamp((z - o[2]) / cell, 0, nz - 1.001);
    const ix = gx | 0,
      iy = gy | 0,
      iz = gz | 0,
      fx = gx - ix,
      fy = gy - iy,
      fz = gz - iz;
    const i = at(ix, iy, iz),
      Y = nx,
      Z = nx * ny;
    const row = (j: number) => grid[j] * (1 - fx) + grid[j + 1] * fx;
    const inside =
      (row(i) * (1 - fy) + row(i + Y) * fy) * (1 - fz) +
      (row(i + Z) * (1 - fy) + row(i + Y + Z) * fy) * fz;
    const out = Math.hypot(
      x - clamp(x, o[0], o[0] + (nx - 1) * cell),
      y - clamp(y, o[1], o[1] + (ny - 1) * cell),
      z - clamp(z, o[2], o[2] + (nz - 1) * cell),
    );
    return inside + out;
  };
}

// The heavy half runs in a worker; only plain data crosses back.
export type DogData = Omit<DogMesh, 'sdf' | 'slope'> & { grids: Grid[] };
export function reviveDog(data: DogData): DogMesh {
  const { parts } = assemble(SHAPES[data.size]);
  const [body, ears] = data.grids.map(sampler);
  return {
    ...data,
    sdf: (x, y, z) => Math.min(body(x, y, z), ears(x, y, z)),
    slope: (x, y, z) => gradient(parts, x, y, z),
  };
}

export function buildDog(size: Size, cell = 0.056): DogData {
  const shape = SHAPES[size];
  const { parts, ears, head, pivot, tail, tailTip, Y, zF, zR } = assemble(shape);
  const H = shape.headR;
  const meshes = [
    { parts, ...polygonise(parts, cell) },
    { parts: ears, ...polygonise(ears, cell * 0.8) },
  ];
  const samples = meshes.map((m) => sampler(m.grid));
  const sdf = (x: number, y: number, z: number) =>
    Math.min(samples[0](x, y, z), samples[1](x, y, z));

  // Walk in from outside until the skin is reached.
  const cast = (from: V3, dir: V3): V3 => {
    const d = norm(dir);
    const p: V3 = [from[0] + d[0] * 1.6, from[1] + d[1] * 1.6, from[2] + d[2] * 1.6];
    for (let i = 0; i < 60; i++) {
      const s = field(parts, ...p);
      if (s < 0.001) break;
      for (let j = 0; j < 3; j++) p[j] -= d[j] * s * 0.8;
    }
    return p;
  };
  const eyes = [-1, 1].map((x) => {
    const at = cast([x * H * 0.43, head[1] + H * 0.05, head[2]], [x * 0.16, 0.02, 1]);
    return { at, out: gradient(parts, ...at) };
  });
  const nose = cast([0, head[1] - H * 0.19, head[2]], [0, 0, 1]);
  const chest = cast([0, Y + 0.12, zF], [0, 0, 1]);
  const paws = parts.filter((p) => p.kind === 'paw').map((p) => p.a);
  const claws: V3[] = [];
  for (const [x, y, z] of [paws[0], paws[2]])
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) / 1.5;
      claws.push(cast([x + u * 0.115, y - 0.055, z], [u * 0.3, 0, 1]));
    }
  // The mouth: a soft W under the nose.
  const smile: V3[] = [];
  for (let i = 0; i <= 20; i++) {
    const u = (i / 20) * 2 - 1;
    const y = nose[1] - 0.125 - 0.05 * Math.sin(Math.abs(u) * Math.PI) + 0.035 * u * u;
    smile.push(cast([u * 0.12, y, head[2]], [u * 0.08, 0, 1]));
  }

  const total = meshes.reduce((n, m) => n + m.points.length / 3, 0);
  const position = new Float32Array(total * 3),
    normal = new Float32Array(total * 3),
    flow = new Float32Array(total * 3),
    bent = new Float32Array(total * 3),
    bone = new Float32Array(total * 3),
    info = new Float32Array(total * 4);
  const index: number[] = [];
  // Directions for the shelter bake, spread over a sphere.
  const rays: V3[] = [];
  for (let i = 0; i < 22; i++) {
    const y = 1 - (2 * (i + 0.5)) / 22,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996;
    rays.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  let v = 0;
  let top = 0;
  for (const mesh of meshes) {
    const base = v;
    for (let i = 0; i < mesh.points.length; i += 3, v++) {
      let p: V3 = [mesh.points[i], mesh.points[i + 1], mesh.points[i + 2]];
      let n = gradient(mesh.parts, ...p);
      for (let j = 0; j < 2; j++) {
        const d = field(mesh.parts, ...p);
        p = [p[0] - n[0] * d, p[1] - n[1] * d, p[2] - n[2] * d];
      }
      n = gradient(mesh.parts, ...p);
      top = Math.max(top, p[1]);

      // Blend what each nearby part says about the coat here.
      let sum = 0,
        fur = 0,
        onHead = 0,
        onTail = 0;
      const f: V3 = [0, 0, 0];
      const kinds: Record<Kind, number> = {
        body: 0,
        head: 0,
        muzzle: 0,
        leg: 0,
        paw: 0,
        ear: 0,
        tail: 0,
      };
      for (const part of mesh.parts) {
        const d = distance(part, ...p),
          t = hitT;
        const w = Math.exp(-Math.max(0, d) / 0.045);
        if (w < 0.002) continue;
        sum += w;
        fur += w * part.fur;
        kinds[part.kind] += w;
        onHead += w * (part.b ? smooth(0.25, 0.9, t) * part.bone[1] : part.bone[0]);
        if (part.tail) onTail += w * mix(part.tail[0], part.tail[1], t);
        let lie: V3;
        if (part.kind === 'head' || part.kind === 'muzzle') {
          // Hair on the face grows back and out from the nose.
          lie = norm([p[0] - nose[0], p[1] - nose[1] - 0.12, p[2] - nose[2] - 0.1]);
          lie[1] -= part.kind === 'muzzle' ? 0.35 : 0.2;
        } else if (part.kind === 'ear') lie = [Math.sign(p[0]) * 0.1, -1, 0.05];
        else if (part.kind === 'tail')
          lie = norm([
            part.b![0] - part.a[0],
            part.b![1] - part.a[1] - 0.05,
            part.b![2] - part.a[2],
          ]);
        else if (part.kind === 'leg') lie = [0, -1, -0.15];
        else if (part.kind === 'paw') lie = [0, -0.5, 0.8];
        else lie = [p[0] * 0.5, -0.62 - Math.abs(p[0]) * 0.6, -0.75];
        for (let j = 0; j < 3; j++) f[j] += lie[j] * w;
      }
      fur /= sum;
      for (const k in kinds) kinds[k as Kind] /= sum;
      // Keep the hair lying along the skin.
      const dot = f[0] * n[0] + f[1] * n[1] + f[2] * n[2];
      const lie = norm([f[0] - n[0] * dot, f[1] - n[1] * dot, f[2] - n[2] * dot]);
      // Hair on top of the ear stands up in a tuft instead of lying flat.
      if (kinds.ear > 0.5) for (let j = 0; j < 3; j++) lie[j] *= 1 - 0.85 * smooth(0.1, 0.8, n[1]);

      // Clear the eyes, the nose and the mouth.
      for (const eye of eyes) {
        const d = Math.hypot(p[0] - eye.at[0], p[1] - eye.at[1], p[2] - eye.at[2]);
        fur *= mix(0.05, 1, smooth(0.07, 0.25, d));
      }
      const dn = Math.hypot(p[0] - nose[0], (p[1] - nose[1]) * 1.2, p[2] - nose[2]);
      fur *= mix(0.12, 1, smooth(0.07, 0.24, dn));
      let lipGap = 9;
      for (const q of smile)
        lipGap = Math.min(lipGap, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
      fur *= mix(0.06, 1, smooth(0.035, 0.17, lipGap));
      // The soles sit on the table, so nothing grows under them.
      fur *= smooth(0.0, 0.09, p[1]);
      if (kinds.ear > 0.5) fur *= mix(1, 0.6, smooth(0.35, 0.95, n[1]));

      let open = 0;
      const b: V3 = [n[0] * 0.6, n[1] * 0.6, n[2] * 0.6];
      let facing = 0;
      for (const r of rays) {
        const c = r[0] * n[0] + r[1] * n[1] + r[2] * n[2];
        if (c <= 0.05) continue;
        let light = 1;
        for (const s of [0.1, 0.22, 0.42, 0.75]) {
          const y = p[1] + r[1] * s + n[1] * 0.03;
          const d = Math.min(
            sdf(p[0] + r[0] * s + n[0] * 0.03, y, p[2] + r[2] * s + n[2] * 0.03),
            Math.max(0, y) + 0.02,
          );
          light = Math.min(light, clamp(0.5 + (d / s) * 1.6));
        }
        facing += c;
        open += c * light;
        for (let j = 0; j < 3; j++) b[j] += r[j] * light * c * 0.5;
      }
      open /= facing || 1;

      // The second colour: a mask over one eye, the ears, a saddle and the tail.
      const wob = noise(p[0] * 3.4 + 9, p[1] * 3.4, p[2] * 3.4) - 0.5;
      const saddle =
        smooth(-0.06, 0.06, p[1] - Y - 0.02 + wob * 0.55) *
        smooth(0.12, -0.02, p[2] - zF * 0.4 + wob * 0.4) *
        (1 - onHead / sum);
      const mask =
        smooth(-0.05, 0.05, p[0] - 0.13 + wob * 0.22) *
        smooth(-0.12, 0.05, p[1] - head[1] + H * 0.2 + wob * 0.25) *
        (kinds.head > 0.4 ? 1 : 0);
      const tone = clamp(
        Math.max(saddle, mask, kinds.ear, kinds.tail * smooth(0.75, 0.55, onTail / sum)),
      );

      position.set(p, v * 3);
      normal.set(n, v * 3);
      flow.set(lie, v * 3);
      bent.set(norm(b), v * 3);
      bone.set(
        [
          clamp(onHead / sum),
          kinds.ear > 0.5 ? smooth(0.06, 0.4, pivot[1] - p[1]) : 0,
          clamp(onTail / sum),
        ],
        v * 3,
      );
      const uneven =
        noise(p[0] * 4.2, p[1] * 4.2 + 5, p[2] * 4.2) * 0.65 +
        noise(p[0] * 9, p[1] * 9, p[2] * 9 + 3) * 0.35;
      info.set([fur, clamp(open), tone, uneven], v * 4);
    }
    for (const q of mesh.quads) index.push(q + base);
  }

  // The soft shadow the dog leaves on the mat.
  const shadow = new Uint8Array(SHADOW_SIZE * SHADOW_SIZE);
  for (let j = 0; j < SHADOW_SIZE; j++)
    for (let i = 0; i < SHADOW_SIZE; i++) {
      const x = ((i + 0.5) / SHADOW_SIZE - 0.5) * SHADOW_SPAN,
        z = ((j + 0.5) / SHADOW_SIZE - 0.5) * SHADOW_SPAN;
      let dark = 0;
      for (const [h, w] of [
        [0.05, 0.42],
        [0.2, 0.24],
        [0.5, 0.2],
        [0.95, 0.14],
      ] as const)
        dark += w * clamp(1 - sdf(x, h, z) / (0.06 + h * 0.85));
      shadow[j * SHADOW_SIZE + i] = Math.round(clamp(dark) * 255);
    }

  return {
    size,
    scale: shape.scale,
    position,
    normal,
    flow,
    info,
    bent,
    bone,
    index: new Uint32Array(index),
    marks: {
      head,
      neck: [0, head[1] - H * 0.62, head[2] - 0.12],
      ear: pivot,
      tail,
      tailTip,
      eyes,
      nose,
      smile,
      chest,
      paws,
      claws,
      bodyY: Y,
      front: zF,
      back: zR,
      top,
      headR: H,
      bodyR: shape.bodyR,
    },
    shadow,
    grids: meshes.map((m) => m.grid),
  };
}
