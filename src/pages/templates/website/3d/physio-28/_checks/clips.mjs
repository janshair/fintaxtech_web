// Proves that nothing cuts through anything else, from the surfaces the page draws:
//   node …/physio-28/_checks/clips.mjs knee [more joints]
// Every joint is posed at 10 points through its range, and halfway between them.
// Depths are in millimetres of the real joint's size; 0 means it never touches.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import { place, unplace } from './pull.mjs';
const root = new URL('../../../../../../../', import.meta.url);
const tmp = new URL('tmp/physio-28/', root);
await mkdir(tmp, { recursive: true });
const bundle = await build({
  stdin: {
    contents: `export * from './_runtime/strips'; export * from './_runtime/joints'; export * from './_runtime/unpack';`,
    resolveDir: new URL('..', import.meta.url).pathname,
    loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', write: false,
});
const file = new URL('clips-bundle.mjs', tmp);
await writeFile(file, bundle.outputFiles[0].text);
const { createStrip, JOINTS, unpack } = await import(file.href + '?' + Date.now());
let bad = 0;
for (const id of process.argv.slice(2)) {
  const shape = await import(new URL(`joints/${id}.mjs`, import.meta.url).href);
  const joint = JOINTS[id];
  const raw = inflateRawSync(await readFile(new URL(`public/templates/website/3d/physio-28/${id}.bin`, root)));
  const { meshes, bands } = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
  const strips = joint.bands.map((spec) => ({ spec, strip: createStrip(spec, bands[spec.id]) }));
  const worst = {};
  const note = (key, depth, angle, at) => {
    if (!(key in worst) || depth > worst[key][0]) worst[key] = [depth, angle, at];
  };
  const frames = Object.keys(shape.solids);
  const home = {};
  for (const [name, b] of Object.entries(joint.bones)) home[name] = b.frame;
  for (let n = 0; n <= 18; n++) {
    const t = n / 18,
      angle = joint.range[0] + (joint.range[1] - joint.range[0]) * t;
    const fr = joint.frames(angle),
      check = shape.frames(angle);
    for (const k of frames)
      if (Math.hypot(...fr[k].turn.map((v, i) => v - check[k].turn[i]), ...fr[k].at.map((v, i) => v - check[k].at[i])) > 1e-6)
        throw new Error(`${id}: the page and the sculpt disagree about ${k}`);
    // Bones and cartilage against every piece that moves separately.
    for (const [name, m] of Object.entries(joint.bones).map(([n, b]) => [n, meshes[b.mesh ?? n]]))
      for (let i = 0; i < m.position.length; i += 9) {
        const p = place([m.position[i], m.position[i + 1], m.position[i + 2]], fr[home[name]]);
        for (const k of frames) {
          if (k === home[name]) continue;
          const q = unplace(p, fr[k]);
          for (const f of shape.solids[k]) {
            const d = f(...q);
            if (d < 0) note(`${name} into ${f.name} ${k}`, -d, angle, p);
          }
        }
      }
    // Bands against bone. The fixed ends are meant to sink in, so they are left out.
    const local = [];
    for (const { spec, strip } of strips) {
      strip.set(t);
      const p = strip.geometry.attributes.position.array,
        w = strip.geometry.attributes.way.array;
      const body = 53 * 19;
      for (let i = 0; i < body; i++) {
        const u = w[i * 4];
        if ((!spec.cut[0] && u < 0.13) || (!spec.cut[1] && u > 0.87)) continue;
        const at = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
        for (const k of frames) {
          const q = unplace(at, fr[k]);
          for (const f of shape.solids[k]) {
            const d = f(...q);
            if (d < 0) note(`${spec.id} into ${f.name}`, -d, angle, at);
          }
        }
      }
      for (const f of shape.between?.(angle) ?? [])
        for (let i = 0; i < body; i++) {
          const at = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]],
            d = f(...at);
          if (d < 0) note(`${spec.id} into a disc`, -d, angle, at);
        }
      local.push({ id: spec.id, p, spec });
    }
    // Bands against each other: is a point of one inside a slice of the other?
    for (const a of local)
      for (const b of local) {
        if (a === b) continue;
        for (let r = 6; r <= 46; r += 2)
          for (let c = 0; c < 18; c += 2) {
            const i = (r * 19 + c) * 3,
              q = [a.p[i], a.p[i + 1], a.p[i + 2]];
            const d = inside(q, b.p);
            if (d > 0) note(`${a.id} into ${b.id}`, d, angle);
          }
      }
  }
  const rows = Object.entries(worst).sort((a, b) => b[1][0] - a[1][0]);
  console.log(`${id}: 19 angles from ${joint.range[0]} to ${joint.range[1]} degrees`);
  for (const [k, [d, a, p]] of rows.slice(0, 30)) console.log('  ', (d * 10).toFixed(2).padStart(6), 'mm', k, `at ${a.toFixed(0)}°`, p ? p.map((v) => v.toFixed(1)).join(' ') : '');
  const over = rows.filter(([, [d]]) => d > 0.03);
  bad += over.length;
  console.log(over.length ? `   ${over.length} pairs deeper than 0.3 mm` : '   nothing deeper than 0.3 mm');
}
if (bad) process.exitCode = 1;
// How deep a point is inside a band, or 0.
function inside(q, p) {
  let best = 1e9,
    row = -1;
  for (let r = 3; r < 50; r++) {
    const a = r * 19 * 3,
      b = (r * 19 + 9) * 3;
    const d = (q[0] - (p[a] + p[b]) / 2) ** 2 + (q[1] - (p[a + 1] + p[b + 1]) / 2) ** 2 + (q[2] - (p[a + 2] + p[b + 2]) / 2) ** 2;
    if (d < best) ((best = d), (row = r));
  }
  if (best > 4 || row <= 3 || row >= 49) return 0;
  // Nearest outward-facing side of that slice.
  let least = 1e9;
  const at = (r, c) => [0, 1, 2].map((k) => p[(r * 19 + c) * 3 + k]);
  const t = at(row + 1, 0).map((v, k) => v - at(row - 1, 0)[k]);
  const mid = [0, 1, 2].map((k) => {
    let s = 0;
    for (let c = 0; c < 18; c++) s += p[(row * 19 + c) * 3 + k] / 18;
    return s;
  });
  const tl = Math.hypot(...t);
  if (Math.abs(t.reduce((s, v, k) => s + v * (q[k] - mid[k]), 0) / tl) > tl * 0.5) return 0;
  for (let c = 0; c < 18; c++) {
    const a = at(row, c),
      b = at(row, c + 1),
      e = b.map((v, k) => v - a[k]);
    let n = [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];
    const l = Math.hypot(...n) || 1;
    n = n.map((v) => v / l);
    if (n.reduce((s, v, k) => s + v * (a[k] - mid[k]), 0) < 0) n = n.map((v) => -v);
    const d = n.reduce((s, v, k) => s + v * (a[k] - q[k]), 0);
    if (d <= 0) return 0;
    least = Math.min(least, d);
  }
  return least;
}
