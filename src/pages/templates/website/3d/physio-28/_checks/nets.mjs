// Finds the surface of a distance shape and pulls each point exactly onto it.
export function nets({ f, bounds, step }) {
  const [lo, hi] = bounds;
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const v = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        v[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const id = new Int32Array(v.length).fill(-1),
    pos = [],
    index = [];
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let x = 0,
          y = 0,
          z = 0,
          c = 0;
        const corner = (a, b, d) => v[at(i + a, j + b, k + d)];
        const edge = (a, b) => {
          const p = corner(...a),
            q = corner(...b);
          if (p < 0 === q < 0) return;
          const t = p / (p - q);
          x += a[0] + (b[0] - a[0]) * t;
          y += a[1] + (b[1] - a[1]) * t;
          z += a[2] + (b[2] - a[2]) * t;
          c++;
        };
        for (const a of [0, 1])
          for (const b of [0, 1]) {
            edge([0, a, b], [1, a, b]);
            edge([a, 0, b], [a, 1, b]);
            edge([a, b, 0], [a, b, 1]);
          }
        if (!c) continue;
        id[at(i, j, k)] = pos.length / 3;
        pos.push(
          lo[0] + (i + x / c) * step,
          lo[1] + (j + y / c) * step,
          lo[2] + (k + z / c) * step,
        );
      }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const s = v[at(i, j, k)] < 0;
        if (s !== v[at(i + 1, j, k)] < 0)
          quad(
            id[at(i, j - 1, k - 1)],
            id[at(i, j, k - 1)],
            id[at(i, j, k)],
            id[at(i, j - 1, k)],
            !s,
          );
        if (s !== v[at(i, j + 1, k)] < 0)
          quad(
            id[at(i - 1, j, k - 1)],
            id[at(i - 1, j, k)],
            id[at(i, j, k)],
            id[at(i, j, k - 1)],
            !s,
          );
        if (s !== v[at(i, j, k + 1)] < 0)
          quad(
            id[at(i - 1, j - 1, k)],
            id[at(i, j - 1, k)],
            id[at(i, j, k)],
            id[at(i - 1, j, k)],
            !s,
          );
      }
  return { pos: new Float32Array(pos), index: new Uint32Array(index) };
}
export const gradient = (f, x, y, z, e = 0.02) => {
  const g = [
    f(x + e, y, z) - f(x - e, y, z),
    f(x, y + e, z) - f(x, y - e, z),
    f(x, y, z + e) - f(x, y, z - e),
  ];
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
};
export function pullOn(f, pos, limit) {
  for (let i = 0; i < pos.length; i += 3)
    for (let n = 0; n < 4; n++) {
      const d = f(pos[i], pos[i + 1], pos[i + 2]);
      if (Math.abs(d) < 1e-5) break;
      const g = gradient(f, pos[i], pos[i + 1], pos[i + 2], 0.01);
      const s = Math.max(-limit, Math.min(limit, d / Math.max(0.4, g[3])));
      for (let a = 0; a < 3; a++) pos[i + a] -= g[a] * s;
    }
}
