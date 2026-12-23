// Tileable 3D noise for the coat, made in code. No textures are downloaded.
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const STRAND_CELLS = 18;
export const CLUMP_CELLS = 8;
export const STRAND_SIZE = 96;
export const CLUMP_SIZE = 64;
// Red: how tall the hair is here (a cone per hair). Green: which hair it is.
export function strandVolume() {
  const S = STRAND_SIZE,
    N = STRAND_CELLS,
    cell = S / N,
    rnd = random(7);
  const data = new Uint8Array(S * S * S * 2);
  const R = cell * 0.98,
    reach = Math.ceil(R);
  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const cx = (x + rnd()) * cell,
          cy = (y + rnd()) * cell,
          cz = (z + rnd()) * cell;
        const tall = 0.5 + 0.5 * Math.sqrt(rnd()),
          id = Math.floor(rnd() * 255);
        for (let k = -reach; k <= reach; k++)
          for (let j = -reach; j <= reach; j++)
            for (let i = -reach; i <= reach; i++) {
              const vx = Math.floor(cx) + i,
                vy = Math.floor(cy) + j,
                vz = Math.floor(cz) + k;
              const d = Math.hypot(vx + 0.5 - cx, vy + 0.5 - cy, vz + 0.5 - cz) / R;
              if (d >= 1) continue;
              const h = Math.round(255 * tall * (1 - Math.pow(d, 1.35)));
              const o = 2 * (((vx + S) % S) + S * (((vy + S) % S) + S * ((vz + S) % S)));
              if (h > data[o]) {
                data[o] = h;
                data[o + 1] = id;
              }
            }
      }
  return data;
}
// RGB: the way to the middle of the nearest tuft. Alpha: which tuft it is.
export function clumpVolume() {
  const S = CLUMP_SIZE,
    N = CLUMP_CELLS,
    rnd = random(21);
  const pts = Array.from({ length: N * N * N }, () => [rnd(), rnd(), rnd(), rnd()]);
  const data = new Uint8Array(S * S * S * 4);
  for (let z = 0, o = 0; z < S; z++)
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++, o += 4) {
        const px = ((x + 0.5) / S) * N,
          py = ((y + 0.5) / S) * N,
          pz = ((z + 0.5) / S) * N;
        const ix = px | 0,
          iy = py | 0,
          iz = pz | 0;
        let best = 9,
          bx = 0,
          by = 0,
          bz = 0,
          bi = 0;
        for (let k = -1; k < 2; k++)
          for (let j = -1; j < 2; j++)
            for (let i = -1; i < 2; i++) {
              const p = pts[((ix + i + N) % N) + N * (((iy + j + N) % N) + N * ((iz + k + N) % N))];
              const dx = ix + i + p[0] - px,
                dy = iy + j + p[1] - py,
                dz = iz + k + p[2] - pz,
                d = dx * dx + dy * dy + dz * dz;
              if (d < best) {
                best = d;
                bx = dx;
                by = dy;
                bz = dz;
                bi = p[3];
              }
            }
        data[o] = 127.5 + bx * 100;
        data[o + 1] = 127.5 + by * 100;
        data[o + 2] = 127.5 + bz * 100;
        data[o + 3] = bi * 255;
      }
  return data;
}
