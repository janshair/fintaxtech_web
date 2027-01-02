// Turns a joint’s file back into points and triangles. Each triangle is described by
// how it joins the ones before it, and each new point by how far it lands from
// where its neighbours suggest, which packs to about a third of the plain size.
// _checks/sculpt.mjs writes the same format and checks it with this file.
export const SCALE = 256; // steps per centimetre
export type Mesh = {
  position: Float32Array;
  normal: Int8Array;
  bake: Uint8Array;
  index: Uint16Array;
};
// What comes next at an open edge.
export const NEW = 0,
  LEFT = 1,
  RIGHT = 2,
  FAR = 3,
  EDGE = 4;

// Which edges still have room for a triangle, and what sits next to them.
export function createBorder() {
  const open = new Map<number, number>(); // a → b, and the point opposite
  const from = new Map<number, number>(),
    to = new Map<number, number>();
  const key = (a: number, b: number) => a * 65536 + b;
  const gates: number[] = [];
  return {
    gates,
    opposite: (k: number) => open.get(k),
    close: (k: number) => open.delete(k),
    left: (a: number) => {
      const x = to.get(a);
      return x !== undefined && open.has(key(x, a)) ? x : -1;
    },
    right: (b: number) => {
      const x = from.get(b);
      return x !== undefined && open.has(key(b, x)) ? x : -1;
    },
    add(a: number, b: number, c: number) {
      for (const [p, q, o] of [
        [b, c, a],
        [c, a, b],
        [a, b, c],
      ]) {
        if (open.delete(key(q, p))) continue;
        open.set(key(p, q), o);
        from.set(p, q);
        to.set(q, p);
        gates.push(key(p, q));
      }
    },
  };
}
const unzig = (v: number) => (v >>> 1) ^ -(v & 1);

// A band at every stored angle: 8 numbers a point (place, way up, and how far each
// edge sits above or below the middle).
export type Strip = { poses: number; points: number; rest: number; data: Float32Array };
export function unpack(data: ArrayBuffer): {
  meshes: Record<string, Mesh>;
  bands: Record<string, Strip>;
} {
  const size = new DataView(data).getUint16(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 2, size)));
  const streams = head.streams.map(
    ([at, length]: number[]) => new Uint8Array(data, 2 + size + at, length),
  ) as Uint8Array[];
  const [ops, far, low, high, turn, baked, slow, fast] = streams;
  let o = 0,
    f = 0,
    p = 0,
    n = 0,
    k = 0;
  const made: Record<string, Mesh> = {};
  for (const [name, count, triangles] of head.parts as [string, number, number][]) {
    const at = new Int32Array(count * 3),
      oct = new Int16Array(count * 2),
      bake = new Uint8Array(count * 2),
      index = new Uint16Array(triangles * 3);
    let seen = 0,
      t = 0;
    const border = createBorder();
    // a and b are the edge, c the far corner of the triangle behind it.
    const point = (a: number, b: number, c: number) => {
      const v = seen++;
      for (let i = 0; i < 3; i++) {
        const guess = a < 0 ? 0 : at[a * 3 + i] + at[b * 3 + i] - at[c * 3 + i];
        at[v * 3 + i] = guess + unzig(low[p] | (high[p++] << 8));
      }
      for (let i = 0; i < 2; i++) {
        const near = a < 0 ? 0 : (oct[a * 2 + i] + oct[b * 2 + i]) >> 1;
        oct[v * 2 + i] = ((near + turn[n++] + 128) & 255) - 128;
        const shade = a < 0 ? 0 : (bake[a * 2 + i] + bake[b * 2 + i]) >> 3;
        bake[v * 2 + i] = ((shade + baked[k++]) & 63) << 2;
      }
      return v;
    };
    const old = () => far[f++] | (far[f++] << 8);
    const put = (a: number, b: number, c: number) => {
      index[t++] = a;
      index[t++] = b;
      index[t++] = c;
      border.add(a, b, c);
    };
    while (t < index.length) {
      const gate = border.gates.pop();
      if (gate === undefined) {
        const corner = () => (ops[o++] === NEW ? point(-1, -1, -1) : old());
        put(corner(), corner(), corner());
        continue;
      }
      const c = border.opposite(gate);
      if (c === undefined) continue;
      const a = Math.floor(gate / 65536),
        b = gate % 65536,
        op = ops[o++];
      if (op === EDGE) {
        border.close(gate);
        continue;
      }
      const v =
        op === NEW
          ? point(a, b, c)
          : op === LEFT
            ? border.left(a)
            : op === RIGHT
              ? border.right(b)
              : old();
      put(b, a, v);
    }
    const normal = new Int8Array(count * 3);
    for (let v = 0; v < count; v++) {
      let x = oct[v * 2] / 127,
        y = oct[v * 2 + 1] / 127;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) {
        const fold = (1 - Math.abs(y)) * (x < 0 ? -1 : 1);
        y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1);
        x = fold;
      }
      const l = Math.hypot(x, y, z) || 1;
      normal[v * 3] = Math.round((x / l) * 127);
      normal[v * 3 + 1] = Math.round((y / l) * 127);
      normal[v * 3 + 2] = Math.round((z / l) * 127);
    }
    made[name] = { position: Float32Array.from(at, (q) => q / SCALE), normal, bake, index };
  }
  const bands: Record<string, Strip> = {};
  let q = 0;
  for (const [name, poses, points, rest] of head.bands as [string, number, number, number][]) {
    const out = new Float32Array(poses * points * 8);
    for (let c = 0; c < 8; c++)
      for (let i = 0; i < points; i++) {
        let last = 0,
          step = 0;
        for (let j = 0; j < poses; j++) {
          const v = last + step + unzig(slow[q] | (fast[q++] << 8));
          step = j ? v - last : 0;
          last = v;
          out[(j * points + i) * 8 + c] = v / (c < 3 ? SCALE : c < 6 ? 120 : 100);
        }
      }
    bands[name] = { poses, points, rest, data: out };
  }
  return { meshes: made, bands };
}
