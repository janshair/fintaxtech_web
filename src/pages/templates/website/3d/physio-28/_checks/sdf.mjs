// Small kit for describing solid shapes as distances (negative inside).
// Everything is in centimetres. y is up, +z is the front of the body, +x the outer side.
const { abs, max, min, sqrt, hypot, cos, sin } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mix = (a, b, t) => a + (b - a) * t;
export const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);
// Smooth curve through [at, value] keys.
export const curve = (keys) => (y) => {
  const n = keys.length - 1;
  if (y <= keys[0][0]) return keys[0][1];
  if (y >= keys[n][0]) return keys[n][1];
  let i = 0;
  while (y > keys[i + 1][0]) i++;
  const [x1, p1] = keys[i],
    [x2, p2] = keys[i + 1];
  const [x0, p0] = keys[i - 1] ?? [2 * x1 - x2, p1],
    [x3, p3] = keys[i + 2] ?? [2 * x2 - x1, p2];
  const d = x2 - x1,
    t = (y - x1) / d,
    t2 = t * t,
    t3 = t2 * t;
  const m1 = ((p2 - p0) / (x2 - x0)) * d,
    m2 = ((p3 - p1) / (x3 - x1)) * d;
  return (
    (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2 + (t3 - t2) * m2
  );
};
export const ellipsoid = (x, y, z, a, b, c) => {
  const k0 = hypot(x / a, y / b, z / c),
    k1 = hypot(x / (a * a), y / (b * b), z / (c * c));
  return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
export const ellipse = (x, z, a, b) => {
  const k0 = hypot(x / a, z / b),
    k1 = hypot(x / (a * a), z / (b * b));
  return k1 < 1e-9 ? -min(a, b) : (k0 * (k0 - 1)) / k1;
};
// A rod from a to b whose thickness runs from r to s.
export const rod = (x, y, z, a, b, r, s = r) => {
  const ux = b[0] - a[0],
    uy = b[1] - a[1],
    uz = b[2] - a[2];
  const t = clamp(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz));
  return hypot(x - a[0] - ux * t, y - a[1] - uy * t, z - a[2] - uz * t) - mix(r, s, t);
};
// A rod through several points.
export const path = (x, y, z, points, k = 0.3) => {
  let d = 1e9;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    d = smin(d, rod(x, y, z, a, b, a[3], b[3]), k);
  }
  return d;
};
// Turns a point about the x axis.
export const turnX = ([x, y, z], a) => {
  const c = cos(a),
    s = sin(a);
  return [x, y * c - z * s, y * s + z * c];
};
// Corrects a shape that is stretched, so its value is close to a true distance.
export const level = (f, e = 0.01) => (x, y, z) => {
  const d = f(x, y, z);
  const g = hypot(f(x + e, y, z) - d, f(x, y + e, z) - d, f(x, y, z + e) - d) / e;
  return d / max(0.5, g);
};
export const sq = (v) => v * v;
export { sqrt };

// A smooth tube through points [x, y, z, thickness].
export const spline = (p, u) => {
  const q = min(p.length - 1.001, max(0, u * (p.length - 1))),
    i = Math.floor(q),
    t = q - i;
  const a = p[max(0, i - 1)],
    b = p[i],
    c = p[i + 1],
    d = p[min(p.length - 1, i + 2)];
  return b.map((v, k) => v + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))));
};
export const tube = (points, parts = 20) => {
  const at = Array.from({ length: parts + 1 }, (_, i) => spline(points, i / parts));
  return (x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < parts; i++) d = min(d, rod(x, y, z, at[i], at[i + 1], at[i][3], at[i + 1][3]));
    return d;
  };
};
// Distance to a smooth closed outline, looked up from a fine grid.
export const outline = (points, per = 7, cell = 0.1, pad = 4) => {
  const n = points.length,
    edge = [];
  for (let i = 0; i < n; i++)
    for (let k = 0; k < per; k++) edge.push(spline([-1, 0, 1, 2].map((o) => points[(i + o + n) % n]), (1 + k / per) / 3));
  const lo = [0, 1].map((k) => min(...edge.map((e) => e[k])) - pad),
    hi = [0, 1].map((k) => max(...edge.map((e) => e[k])) + pad);
  const w = Math.ceil((hi[0] - lo[0]) / cell) + 2,
    h = Math.ceil((hi[1] - lo[1]) / cell) + 2;
  const grid = new Float32Array(w * h);
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) {
      const x = lo[0] + c * cell,
        y = lo[1] + r * cell;
      let d = 1e9,
        s = 1;
      for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
        const [ax, ay] = edge[i],
          [bx, by] = edge[j],
          ex = bx - ax,
          ey = by - ay,
          wx = x - ax,
          wy = y - ay;
        const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
        d = min(d, hypot(wx - ex * t, wy - ey * t));
        const a = y >= ay,
          b = y < by,
          k = ex * wy > ey * wx;
        if ((a && b && k) || (!a && !b && !k)) s = -s;
      }
      grid[r * w + c] = s * d;
    }
  return (x, y) => {
    const qx = clamp((x - lo[0]) / cell, 0, w - 1.001),
      qy = clamp((y - lo[1]) / cell, 0, h - 1.001),
      i = Math.floor(qx),
      j = Math.floor(qy),
      fx = qx - i,
      fy = qy - j,
      o = j * w + i;
    const v = mix(mix(grid[o], grid[o + 1], fx), mix(grid[o + w], grid[o + w + 1], fx), fy);
    const out = hypot(x - clamp(x, lo[0], hi[0]), y - clamp(y, lo[1], hi[1]));
    return v + out;
  };
};
