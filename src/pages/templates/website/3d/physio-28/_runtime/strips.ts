// Builds each band's surface from its stored path. Cheap enough to run on every frame.
import { BufferAttribute, BufferGeometry } from 'three';
import { along, slim, type BandSpec } from './bands';
import type { Strip } from './unpack';
const ROUND = 18;
const ring = Array.from({ length: ROUND + 1 }, (_, i) => {
  const a = (i / ROUND) * Math.PI * 2;
  const soft = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;
  return [soft(Math.cos(a), 0.86), soft(Math.sin(a), 0.8)];
});
export function createStrip(spec: BandSpec, strip: Strip, rows = 52) {
  const wide = ROUND + 1,
    body = (rows + 1) * wide,
    caps = 2 * (wide + 1);
  const position = new Float32Array((body + caps) * 3),
    normal = new Float32Array((body + caps) * 3),
    way = new Float32Array((body + caps) * 4);
  const index: number[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < ROUND; c++) {
      const a = r * wide + c,
        b = a + wide;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  for (const end of [0, 1]) {
    const mid = body + end * (wide + 1);
    for (let c = 0; c < ROUND; c++)
      if (end) index.push(mid, mid + 2 + c, mid + 1 + c);
      else index.push(mid, mid + 1 + c, mid + 2 + c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('normal', new BufferAttribute(normal, 3));
  g.setAttribute('way', new BufferAttribute(way, 4));
  g.setIndex(index);
  const { points, poses, data, rest } = strip;
  const now = new Float32Array(points * 8);
  const v = new Float32Array(8);
  let stretch = 1,
    last = -1;
  // `bend` runs from 0 to 1 through the joint's range.
  function set(bend: number) {
    if (Math.abs(bend - last) < 1e-5) return;
    last = bend;
    const q = Math.min(poses - 1.0001, Math.max(0, bend * (poses - 1))),
      j = Math.floor(q),
      t = q - j;
    const a = j * points * 8,
      b = a + points * 8;
    let long = 0;
    for (let i = 0; i < now.length; i++) now[i] = data[a + i] + (data[b + i] - data[a + i]) * t;
    for (let i = 1; i < points; i++)
      long += Math.hypot(
        now[i * 8] - now[i * 8 - 8],
        now[i * 8 + 1] - now[i * 8 - 7],
        now[i * 8 + 2] - now[i * 8 - 6],
      );
    stretch = long / rest;
    const thin = slim(stretch);
    const at = (u: number, out: Float32Array) => {
      const s = Math.min(points - 1.0001, Math.max(0, u * (points - 1))),
        i = Math.floor(s),
        f = s - i;
      const p0 = Math.max(0, i - 1) * 8,
        p1 = i * 8,
        p2 = p1 + 8,
        p3 = Math.min(points - 1, i + 2) * 8;
      for (let c = 0; c < 8; c++) {
        const w = now[p0 + c],
          x = now[p1 + c],
          y = now[p2 + c],
          z = now[p3 + c];
        out[c] = x + 0.5 * f * (y - w + f * (2 * w - 5 * x + 4 * y - z + f * (3 * (x - y) + z - w)));
      }
    };
    const before = new Float32Array(8),
      after = new Float32Array(8);
    for (let r = 0; r <= rows; r++) {
      const u = r / rows;
      at(u, v);
      at(u - 0.5 / rows, before);
      at(u + 0.5 / rows, after);
      let tx = after[0] - before[0],
        ty = after[1] - before[1],
        tz = after[2] - before[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl;
      ty /= tl;
      tz /= tl;
      let nx = v[3],
        ny = v[4],
        nz = v[5];
      const k = nx * tx + ny * ty + nz * tz;
      nx -= k * tx;
      ny -= k * ty;
      nz -= k * tz;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl;
      ny /= nl;
      nz /= nl;
      const bx = ty * nz - tz * ny,
        by = tz * nx - tx * nz,
        bz = tx * ny - ty * nx;
      const w = along(spec.wide, u) * thin * 0.5,
        h = along(spec.thick, u) * thin * 0.5;
      const flat = (v[6] + v[7]) / 2,
        tilt = (v[7] - v[6]) / 2;
      for (let c = 0; c < wide; c++) {
        const [x, y] = ring[c];
        const lift = y * h + flat * x * x + tilt * x;
        const i = r * wide + c;
        position[i * 3] = v[0] + bx * x * w + nx * lift;
        position[i * 3 + 1] = v[1] + by * x * w + ny * lift;
        position[i * 3 + 2] = v[2] + bz * x * w + nz * lift;
        way[i * 4] = u;
        way[i * 4 + 1] = x * w * 1.6 + (y < 0 ? 7 : 0);
        // The underside sits in the shade of the bone.
        way[i * 4 + 2] = y < 0 ? 0.42 : 0.55 + 0.45 * y;
      }
    }
    // Normals from the finished surface.
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c < wide; c++) {
        const i = r * wide + c;
        const u0 = (Math.max(0, r - 1) * wide + c) * 3,
          u1 = (Math.min(rows, r + 1) * wide + c) * 3,
          v0 = (r * wide + ((c - 1 + ROUND) % ROUND)) * 3,
          v1 = (r * wide + ((c + 1) % ROUND)) * 3;
        const ax = position[u1] - position[u0],
          ay = position[u1 + 1] - position[u0 + 1],
          az = position[u1 + 2] - position[u0 + 2],
          cx = position[v1] - position[v0],
          cy = position[v1 + 1] - position[v0 + 1],
          cz = position[v1 + 2] - position[v0 + 2];
        let x = cz * ay - cy * az,
          y = cx * az - cz * ax,
          z = cy * ax - cx * ay;
        const l = Math.hypot(x, y, z) || 1;
        normal[i * 3] = x / l;
        normal[i * 3 + 1] = y / l;
        normal[i * 3 + 2] = z / l;
      }
    for (const end of [0, 1]) {
      const from = end ? rows * wide : 0,
        next = end ? from - wide : from + wide,
        mid = body + end * (wide + 1);
      const n = [0, 0, 0],
        m = [0, 0, 0];
      for (let c = 0; c < ROUND; c++)
        for (let k = 0; k < 3; k++) {
          m[k] += position[(from + c) * 3 + k] / ROUND;
          n[k] += (position[(from + c) * 3 + k] - position[(next + c) * 3 + k]) / ROUND;
        }
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      for (let c = 0; c <= wide; c++) {
        const i = mid + c;
        for (let k = 0; k < 3; k++) {
          position[i * 3 + k] = c ? position[(from + c - 1) * 3 + k] : m[k];
          normal[i * 3 + k] = n[k] / l;
        }
        way[i * 4] = end;
        way[i * 4 + 1] = c ? c * 0.4 : 0;
        way[i * 4 + 2] = 1;
      }
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.normal.needsUpdate = true;
    g.attributes.way.needsUpdate = true;
  }
  set(0);
  return { geometry: g, set, stretch: () => stretch, dispose: () => g.dispose() };
}
