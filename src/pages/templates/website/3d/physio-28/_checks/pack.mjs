// Writes bones and bands the way _runtime/unpack.ts reads them: triangles in the order
// they join on, points as the difference from where their neighbours suggest. Everything
// is read back with the page's own code before it is trusted.
import { createBorder, unpack, SCALE, NEW, LEFT, RIGHT, FAR, EDGE } from '../_runtime/unpack.ts';
export function packMeshes(bones, bands) {
  const made = bones.map((m) => ({
    ...m,
    normal: Int8Array.from(m.normal),
    bake: Uint8Array.from(m.bake),
    index: Uint32Array.from(m.index),
  }));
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
  }
  // Each number in a band is stored as how its change from angle to angle changes.
  const slow = [],
    fast = [];
  for (const b of bands)
    for (let c = 0; c < 8; c++)
      for (let i = 0; i < b.poses[0].points.length; i++) {
        let last = 0,
          step = 0;
        for (const q of b.poses) {
          const v = Math.round(
            c < 3 ? q.points[i][c] * SCALE : c < 6 ? q.up[i][c - 3] * 120 : q.sides[i][c - 6] * 100,
          );
          const z = zig(v - last - step);
          slow.push(z & 255);
          fast.push(z >> 8);
          step = q === b.poses[0] ? 0 : v - last;
          last = v;
        }
      }
  let at = 0;
  const all = [ops, far, low, high, turn, baked, slow, fast].map((s) => Buffer.from(s));
  const streams = all.map((b) => [(at += b.length) - b.length, b.length]);
  const json = Buffer.from(JSON.stringify({
    parts: list,
    bands: bands.map((b) => [b.name, b.poses.length, b.poses[0].points.length, +b.rest.toFixed(3)]),
    streams,
  }));
  const size = Buffer.alloc(2);
  size.writeUInt16LE(json.length);
  const whole = Buffer.concat([size, json, ...all]);
  const back = unpack(whole.buffer.slice(whole.byteOffset, whole.byteOffset + whole.length));

  for (const [name, { m, old }] of Object.entries(check)) {
    const b = back.meshes[name];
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
  for (const b of bands)
    b.poses.forEach((q, j) =>
      q.points.forEach((v, i) => {
        for (let c = 0; c < 3; c++)
          if (Math.abs(back.bands[b.name].data[(j * q.points.length + i) * 8 + c] - v[c]) > 0.6 / SCALE)
            throw new Error(b.name + ': band moved');
      }),
    );
  return whole;
}
