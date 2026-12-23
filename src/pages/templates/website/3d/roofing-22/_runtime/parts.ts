// Geometry for the roof section. Units are metres; texture coordinates are
// metres too, except on tiles, where 0 to 1 covers the exposed face.
import { BufferGeometry, Float32BufferAttribute, Shape, ExtrudeGeometry } from 'three';

export const rand = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

type P = [number, number, number];
// A grid surface from a function; returns positions, uvs and indices to merge.
class Builder {
  p: number[] = [];
  uv: number[] = [];
  index: number[] = [];
  sheet(
    nx: number,
    ny: number,
    at: (u: number, v: number) => { p: P; uv: [number, number] },
    flip = false,
  ) {
    const start = this.p.length / 3;
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const q = at(i / nx, j / ny);
        this.p.push(...q.p);
        this.uv.push(...q.uv);
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = start + j * (nx + 1) + i,
          b = a + 1,
          c = a + nx + 1,
          d = c + 1;
        if (flip) this.index.push(a, c, b, b, c, d);
        else this.index.push(a, b, c, b, d, c);
      }
    return this;
  }
  build() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3));
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

// Riven slate: hand-dressed edges that wander, a chipped tail and a face that
// is never quite flat. x across, y up the slope from the tail, z off the roof.
export function slateGeometry(w: number, l: number, t: number, gauge: number, seed: number) {
  const r = rand(seed);
  const wave = Array.from({ length: 6 }, () => r() * 6.28);
  const edge = Array.from({ length: 40 }, () => r() - 0.5);
  const tail = (x: number) => {
    const f = (x / w + 0.5) * 22,
      i = Math.max(0, Math.min(37, Math.floor(f)));
    return (
      (edge[i] + (edge[i + 1] - edge[i]) * (f - i)) * 0.0042 +
      Math.sin(x * 19 + wave[0]) * 0.0014 +
      Math.sin(x * 61 + wave[3]) * 0.0009
    );
  };
  const side = (y: number, k: number) =>
    Math.sin(y * 31 + wave[k]) * 0.0012 + Math.sin(y * 73 + wave[k + 1]) * 0.0008;
  const top = (x: number, y: number) =>
    t + Math.sin(x * 14 + wave[4]) * 0.0011 + Math.sin(y * 17 + x * 9 + wave[5]) * 0.0011;
  const at = (u: number, v: number, inset: number): [number, number] => {
    const y0 = tail((u - 0.5) * w) + inset;
    const y = y0 + (l - y0) * Math.pow(v, 1.25);
    const half = w / 2 - inset;
    return [(u * 2 - 1) * half + (u < 0.5 ? side(y, 1) : side(y, 2)), y];
  };
  const uv = (x: number, y: number): [number, number] => [x / w + 0.5, y / gauge];
  const b = new Builder();
  const bevel = 0.0045;
  b.sheet(22, 12, (u, v) => {
    const [x, y] = at(u, v, bevel);
    return { p: [x, y, top(x, y)], uv: uv(x, y) };
  });
  // Broken bevel round the tail and the sides, then the vertical edge.
  b.sheet(44, 2, (u, v) => {
    const [xo, yo] = at(u, 0, 0),
      [xi, yi] = at(u, 0, bevel);
    if (v === 1) return { p: [xi, yi, top(xi, yi)], uv: uv(xi, yi) };
    if (v === 0.5)
      return {
        p: [xo, yo + 0.0007, t * (0.45 + 0.3 * Math.abs(edge[Math.floor(u * 36)]))],
        uv: [xo / w + 0.5, 0.05],
      };
    return { p: [xo, yo + 0.002, 0], uv: [xo / w + 0.5, 0.09] };
  });
  for (const s of [0, 1])
    b.sheet(
      10,
      2,
      (u, v) => {
        const [xo, yo] = at(s, u, 0),
          [xi, yi] = at(s, u, bevel);
        if (v === 1) return { p: [xi, yi, top(xi, yi)], uv: uv(xi, yi) };
        return {
          p: [xo, yo, v === 0.5 ? t * 0.6 : 0],
          uv: [s ? 0.97 - v * 0.03 : 0.03 + v * 0.03, yo / gauge],
        };
      },
      s === 0,
    );
  b.sheet(
    2,
    1,
    (u, v) => ({ p: [(u - 0.5) * w * 0.98, v * l, 0.0002], uv: uv((u - 0.5) * w, v * l) }),
    true,
  );
  return b.build();
}

// Clay pantile: a shallow pan on the left rolling over into the next tile.
export const pantileCurve = (u: number) => {
  const pan = -0.019 * Math.sin((Math.PI * Math.max(0, Math.min(0.66, u))) / 0.66);
  const roll =
    u > 0.6
      ? 0.034 * Math.pow(Math.sin((Math.PI * Math.min(1.06, u) - Math.PI * 0.6) / 0.46), 1.25)
      : 0;
  return pan + (Number.isFinite(roll) ? roll : 0) + (u < 0 ? -u * 0.05 : 0);
};
export function pantileGeometry(cover: number, l: number, t: number, gauge: number) {
  const curve = pantileCurve;
  const U = (u: number) => -0.05 + u * 1.11;
  const X = (u: number) => (U(u) - 0.5) * cover;
  const uv = (u: number, y: number): [number, number] => [
    Math.max(0, Math.min(1, U(u))),
    y / gauge,
  ];
  const round = 0.009;
  const b = new Builder();
  const ys = [0, 0.002, 0.005, 0.009, 0.05, 0.12, 0.2, 0.28, l];
  b.sheet(30, ys.length - 1, (u, v) => {
    const y = ys[Math.round(v * (ys.length - 1))];
    const drop = y < round ? round - Math.sqrt(round * round - (round - y) ** 2) : 0;
    return { p: [X(u), y, curve(U(u)) + t - drop], uv: uv(u, y) };
  });
  b.sheet(30, 1, (u, v) => ({
    p: [X(u), 0, curve(U(u)) + v * (t - round)],
    uv: [uv(u, 0)[0], 0.02 + v * 0.03],
  }));
  b.sheet(30, 2, (u, v) => ({ p: [X(u), v * l, curve(U(u))], uv: uv(u, v * l) }), true);
  for (const s of [0, 1])
    b.sheet(
      6,
      1,
      (u, v) => ({ p: [X(s), u * l, curve(U(s)) + v * t], uv: [s ? 0.98 : 0.02, (u * l) / gauge] }),
      s === 0,
    );
  return b.build();
}

// Ridge tile: an arc with thickness, running along x.
export function ridgeGeometry(length: number, radius: number, spread: number, t: number) {
  const b = new Builder();
  const X = (u: number) => (u - 0.5) * length;
  // Angle runs from the far side, over the top, to the near side.
  const at = (x: number, v: number, r: number): P => {
    const a = (v - 0.5) * spread;
    return [x, Math.cos(a) * r, Math.sin(a) * r];
  };
  const inner = radius - t;
  b.sheet(4, 24, (u, v) => ({ p: at(X(u), v, radius), uv: [v, 0.05 + u * 0.7] }), true);
  b.sheet(1, 24, (u, v) => ({ p: at(X(u), v, inner), uv: [v, u * 0.3] }));
  for (const s of [0, 1])
    b.sheet(
      24,
      1,
      (u, v) => ({ p: at(X(s), u, inner + v * t), uv: [u, 0.03 + v * 0.05] }),
      s === 1,
    );
  for (const s of [0, 1])
    b.sheet(1, 1, (u, v) => ({ p: at(X(u), s, inner + v * t), uv: [0.03, u] }), s === 0);
  return b.build();
}

// Half-round gutter along x, open side up, with a rolled front lip.
export function gutterGeometry(length: number, r: number, t: number) {
  const b = new Builder();
  const ring = (radius: number) => (u: number, v: number) => {
    const a = Math.PI + v * Math.PI;
    return {
      p: [(u - 0.5) * length, Math.sin(a) * radius, Math.cos(a) * radius] as P,
      uv: [u * length, v * 0.2] as [number, number],
    };
  };
  b.sheet(1, 20, ring(r), true).sheet(1, 20, ring(r - t));
  for (const side of [-1, 1])
    b.sheet(
      1,
      8,
      (u, v) => {
        const a = v * Math.PI * 2;
        return {
          p: [(u - 0.5) * length, Math.sin(a) * 0.0055, side * r + Math.cos(a) * 0.0055],
          uv: [u, v],
        };
      },
      true,
    );
  for (const s of [-1, 1])
    b.sheet(
      12,
      4,
      (u, v) => {
        const a = Math.PI + u * Math.PI;
        return { p: [(s * length) / 2, Math.sin(a) * r * v, Math.cos(a) * r * v], uv: [u, v] };
      },
      s < 0,
    );
  return b.build();
}

// Side profile (z, y) extruded across x, with metre texture coordinates that
// run along the length of the timber.
export function profile(points: [number, number][], width: number, along: [number, number]) {
  const shape = new Shape();
  points.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  const g = new ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(width / 2, 0, 0);
  // rotateY(-90) maps shape x to world z and depth to -x.
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const l = p.getZ(i) * along[0] + p.getY(i) * along[1],
      c = p.getY(i) * along[0] - p.getZ(i) * along[1];
    uv.push(l, Math.abs(n.getX(i)) > 0.5 ? c : p.getX(i));
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return g;
}

// Lead: a sheet that follows a path (z, y) and is dressed by hand, so it
// ripples a little and its lower edge is not ruler straight.
export function leadSheet(
  x0: number,
  x1: number,
  path: [number, number][],
  seed: number,
  wave = 0.0022,
  follow = (_x: number) => 0,
) {
  const r = rand(seed),
    a = Array.from({ length: 6 }, () => r() * 6.28);
  const lengths = [0];
  for (let i = 1; i < path.length; i++)
    lengths.push(
      lengths[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]),
    );
  const total = lengths.at(-1)!;
  const at = (s: number): P => {
    let i = 1;
    while (i < path.length - 1 && lengths[i] < s) i++;
    const f = (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
    return [
      0,
      path[i - 1][1] + (path[i][1] - path[i - 1][1]) * f,
      path[i - 1][0] + (path[i][0] - path[i - 1][0]) * f,
    ];
  };
  const b = new Builder();
  b.sheet(
    60,
    30,
    (u, v) => {
      const x = x0 + (x1 - x0) * u;
      const trim = v > 0.9 ? Math.sin(x * 37 + a[0]) * 0.003 : 0;
      const q = at(v * total + trim);
      const k = wave * Math.min(1, v * 3);
      const lift =
        follow(x) * Math.min(1, Math.max(0, v - 0.28) * 5) +
        Math.sin(x * 41 + a[1] + v * 3) * k +
        Math.sin(x * 97 + v * 11 + a[2]) * k * 0.5;
      return { p: [x, q[1] + lift, q[2] + lift * 0.4], uv: [x, v * total] };
    },
    true,
  );
  return b.build();
}
