// Turns shape.mjs into the small mesh file the page loads:
//   node src/pages/templates/website/3d/dental-26/_checks/sculpt.mjs [part ...]
// Surface nets find the shape, each point is then pulled exactly onto it, the
// mesh is thinned, and soft shadow (ao) and enamel depth are baked per point.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { parts } from './shape.mjs';
import { createBorder, unpack, SCALE, NEW, LEFT, RIGHT, FAR, EDGE } from '../_runtime/unpack.ts';

const here = new URL(import.meta.url);
const rootDir = new URL('../../../../../../../', here);

function nets({ f, bounds, step }) {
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
const gradient = (f, x, y, z, e = 0.004) => {
  const g = [
    f(x + e, y, z) - f(x - e, y, z),
    f(x, y + e, z) - f(x, y - e, z),
    f(x, y, z + e) - f(x, y, z - e),
  ];
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
};
function pull(f, pos, limit) {
  for (let i = 0; i < pos.length; i += 3)
    for (let n = 0; n < 4; n++) {
      const d = f(pos[i], pos[i + 1], pos[i + 2]);
      if (Math.abs(d) < 1e-5) break;
      const g = gradient(f, pos[i], pos[i + 1], pos[i + 2], 0.002);
      const s = Math.max(-limit, Math.min(limit, d / Math.max(0.4, g[3])));
      for (let a = 0; a < 3; a++) pos[i + a] -= g[a] * s;
    }
}
const rays = Array.from({ length: 56 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 56),
    a = i * 2.39996;
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)];
});
async function sculpt(name) {
  const part = parts[name],
    { f } = part;
  const { MeshoptSimplifier: M } = await import(
    new URL(
      'node_modules/.pnpm/' +
        readdirSync(new URL('node_modules/.pnpm/', rootDir)).find((d) =>
          d.startsWith('meshoptimizer@'),
        ) +
        '/node_modules/meshoptimizer/index.js',
      rootDir,
    ).href
  );
  await M.ready;
  let { pos, index } = nets(part);
  const before = pos.length / 3;
  pull(f, pos, part.step * 0.6);
  const target = Math.floor((index.length * part.keep) / 3) * 3;
  const [thin] = M.simplify(index, pos, 3, target, part.error ?? 0.0025, []);
  const remap = new Int32Array(before).fill(-1);
  const kept = [];
  for (let i = 0; i < thin.length; i++) {
    if (remap[thin[i]] < 0) {
      remap[thin[i]] = kept.length / 3;
      kept.push(pos[thin[i] * 3], pos[thin[i] * 3 + 1], pos[thin[i] * 3 + 2]);
    }
    thin[i] = remap[thin[i]];
  }
  pos = new Float32Array(kept);
  const count = pos.length / 3;
  const normal = new Int8Array(count * 3),
    bake = new Uint8Array(count * 2);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = pos.subarray(i * 3, i * 3 + 3);
    const n = gradient(f, x, y, z, 0.006);
    for (let a = 0; a < 3; a++) normal[i * 3 + a] = Math.round(n[a] * 127);
    const up = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let t = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]];
    const l = Math.hypot(...t);
    t = t.map((q) => q / l);
    const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    let open = 0;
    for (const r of rays) {
      const d = [0, 1, 2].map((a) => t[a] * r[0] + b[a] * r[1] + n[a] * r[2]);
      let hit = 1;
      for (let s = 0.03; s < 1; s += 0.03 + s * 0.22)
        if (f(x + d[0] * s, y + d[1] * s, z + d[2] * s) < -0.001) {
          hit = Math.min(1, s / 1.1);
          break;
        }
      open += hit;
    }
    // Depth of material straight in from the surface, up to half a unit.
    let depth = 0.02;
    while (depth < 0.5 && f(x - n[0] * depth, y - n[1] * depth, z - n[2] * depth) < 0)
      depth += 0.015;
    bake[i * 2] = Math.round((open / rays.length) * 255);
    bake[i * 2 + 1] = Math.round(Math.min(1, depth * 2) * 255);
  }
  return {
    name,
    before,
    count,
    tris: thin.length / 3,
    pos,
    normal,
    bake,
    index: new Uint16Array(thin),
  };
}

if (!isMainThread) parentPort.postMessage(await sculpt(workerData));
else {
  const cache = new URL('tmp/dental-26/', rootDir);
  await mkdir(cache, { recursive: true });
  const want = process.argv.slice(2);
  const names = Object.keys(parts);
  const made = await Promise.all(
    names.map(async (name) => {
      const file = new URL(name + '.json', cache);
      if (want.length && !want.includes(name) && existsSync(file)) {
        const c = JSON.parse(await readFile(file, 'utf8'));
        return {
          ...c,
          pos: new Float32Array(c.pos),
          normal: new Int8Array(c.normal),
          bake: new Uint8Array(c.bake),
          index: new Uint16Array(c.index),
        };
      }
      const m = await new Promise((ok, no) =>
        new Worker(here, { workerData: name }).on('message', ok).on('error', no),
      );
      await writeFile(
        file,
        JSON.stringify({
          ...m,
          pos: [...m.pos],
          normal: [...m.normal],
          bake: [...m.bake],
          index: [...m.index],
        }),
      );
      return m;
    }),
  );
  // Written the way _runtime/unpack.ts reads it: triangles in the order they
  // join on, points as the difference from where their neighbours suggest.
  const ops = [],
    far = [],
    low = [],
    high = [],
    turn = [],
    baked = [],
    list = [];
  const zig = (v) => (v << 1) ^ (v >> 31);
  const check = {};
  for (const m of made) {
    if (m.count > 65535) throw new Error(m.name + ' has too many points');
    const at = Int32Array.from(m.pos, (v) => Math.round(v * SCALE));
    const oct = new Int16Array(m.count * 2);
    for (let v = 0; v < m.count; v++) {
      let [x, y, z] = m.normal.subarray(v * 3, v * 3 + 3);
      const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
      x /= l;
      y /= l;
      z /= l;
      if (z < 0)
        [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      oct[v * 2] = Math.round(x * 127);
      oct[v * 2 + 1] = Math.round(y * 127);
    }
    const shade = Uint8Array.from(m.bake, (v) => Math.min(63, Math.round(v / 4)));
    const edge = new Map();
    const total = m.index.length / 3;
    for (let t = 0; t < total; t++)
      for (let c = 0; c < 3; c++)
        edge.set(m.index[t * 3 + c] * 65536 + m.index[t * 3 + ((c + 1) % 3)], t);
    const used = new Uint8Array(total),
      id = new Int32Array(m.count).fill(-1),
      old = [];
    const border = createBorder();
    const point = (v, a, b, c) => {
      id[v] = old.length;
      old.push(v);
      for (let i = 0; i < 3; i++) {
        const guess = a < 0 ? 0 : at[old[a] * 3 + i] + at[old[b] * 3 + i] - at[old[c] * 3 + i];
        const z = zig(at[v * 3 + i] - guess);
        if (z > 65535) throw new Error('too far');
        low.push(z & 255);
        high.push(z >> 8);
      }
      for (let i = 0; i < 2; i++) {
        turn.push(
          (oct[v * 2 + i] - (a < 0 ? 0 : (oct[old[a] * 2 + i] + oct[old[b] * 2 + i]) >> 1)) & 255,
        );
        baked.push(
          (shade[v * 2 + i] -
            (a < 0 ? 0 : (shade[old[a] * 2 + i] * 4 + shade[old[b] * 2 + i] * 4) >> 3)) &
            63,
        );
      }
    };
    const refer = (v) => far.push(id[v] & 255, id[v] >> 8);
    let done = 0,
      next = 0;
    while (done < total) {
      const gate = border.gates.pop();
      if (gate === undefined) {
        while (used[next]) next++;
        used[next] = 1;
        done++;
        const three = [...m.index.subarray(next * 3, next * 3 + 3)];
        for (const v of three) {
          if (id[v] < 0) (ops.push(NEW), point(v, -1, -1, -1));
          else (ops.push(FAR), refer(v));
        }
        border.add(...three.map((v) => id[v]));
        continue;
      }
      const c = border.opposite(gate);
      if (c === undefined) continue;
      const a = Math.floor(gate / 65536),
        b = gate % 65536;
      const t = edge.get(old[b] * 65536 + old[a]);
      if (t === undefined || used[t]) {
        ops.push(EDGE);
        border.close(gate);
        continue;
      }
      used[t] = 1;
      done++;
      const v = [0, 1, 2].map((i) => m.index[t * 3 + i]).find((x) => x !== old[a] && x !== old[b]);
      if (id[v] < 0) (ops.push(NEW), point(v, a, b, c));
      else if (id[v] === border.left(a)) ops.push(LEFT);
      else if (id[v] === border.right(b)) ops.push(RIGHT);
      else (ops.push(FAR), refer(v));
      border.add(b, a, id[v]);
    }
    list.push([m.name, m.count, total]);
    check[m.name] = { m, old };
    console.log(
      m.name.padEnd(11),
      String(m.before).padStart(6),
      '→',
      String(m.count).padStart(5),
      'points',
      String(m.tris).padStart(6),
      'triangles',
    );
  }
  let at = 0;
  const all = [ops, far, low, high, turn, baked].map((s) => Buffer.from(s));
  const streams = all.map((b) => [(at += b.length) - b.length, b.length]);
  const json = Buffer.from(JSON.stringify({ parts: list, streams }));
  const size = Buffer.alloc(2);
  size.writeUInt16LE(json.length);
  const whole = Buffer.concat([size, json, ...all]);
  const packed = deflateRawSync(whole, { level: 9, memLevel: 9 });
  // Read it back with the page's own code before trusting it.
  const started = performance.now();
  const back = unpack(whole.buffer.slice(whole.byteOffset, whole.byteOffset + whole.length));
  const took = performance.now() - started;
  for (const [name, { m, old }] of Object.entries(check)) {
    const b = back[name];
    for (let v = 0; v < m.count; v++)
      for (let i = 0; i < 3; i++) {
        if (Math.abs(b.position[v * 3 + i] - m.pos[old[v] * 3 + i]) > 0.6 / SCALE)
          throw new Error(name + ': point moved');
        if (Math.abs(b.normal[v * 3 + i] - m.normal[old[v] * 3 + i]) > 5)
          throw new Error(name + ': normal turned');
      }
    const sorted = (index, f) => {
      const out = [];
      for (let i = 0; i < index.length; i += 3) {
        const t = [0, 1, 2].map((k) => f(index[i + k])),
          r = t.indexOf(Math.min(...t));
        out.push([t[r], t[(r + 1) % 3], t[(r + 2) % 3]].join());
      }
      return out.sort().join(' ');
    };
    if (sorted(b.index, (v) => old[v]) !== sorted(m.index, (v) => v))
      throw new Error(name + ': triangles differ');
  }
  await writeFile(new URL('public/templates/website/3d/dental-26/tooth.bin', rootDir), packed);
  console.log(
    'tooth.bin',
    (packed.length / 1024).toFixed(0) + ' KB,',
    all.map((b) => (deflateRawSync(b, { level: 9 }).length / 1024).toFixed(0)).join(' + '),
    'KB; unpacks in',
    took.toFixed(0),
    'ms',
  );
}
