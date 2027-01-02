// Turns the shapes in joints/*.mjs into the one small file per joint the page loads:
//   node …/physio-28/_checks/sculpt.mjs knee [part or band …]
// Bones: surface nets find the shape, each point is pulled exactly onto it, the mesh is
// thinned, and soft shadow is baked per point. Bands: pulled tight over the bones at
// every five degrees or so (pull.mjs). Needs Node 22.18 or later, which reads .ts files.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { availableParallelism } from 'node:os';
import { nets, pullOn, gradient } from './nets.mjs';
import { pull } from './pull.mjs';
import { packMeshes } from './pack.mjs';
import * as bands from '../_runtime/bands.ts';
const here = new URL(import.meta.url);
const root = new URL('../../../../../../../', here);
const load = (name) => import(new URL(`joints/${name}.mjs`, here).href);
const specs = (name) => bands[name.toUpperCase() + '_BANDS'];
export const POSES = 23;

const rays = Array.from({ length: 48 }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / 48),
    a = i * 2.39996;
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)];
});
async function bone(joint, name) {
  const part = joint.parts[name],
    { f } = part;
  const folder = readdirSync(new URL('node_modules/.pnpm/', root)).find((d) => d.startsWith('meshoptimizer@'));
  const { MeshoptSimplifier: M } = await import(
    new URL(`node_modules/.pnpm/${folder}/node_modules/meshoptimizer/index.js`, root).href
  );
  await M.ready;
  let { pos, index } = nets(part);
  pullOn(f, pos, part.step * 0.6);
  const target = Math.floor((index.length * part.keep) / 3) * 3;
  const [thin] = M.simplify(index, pos, 3, target, part.error ?? 0.0022, []);
  const map = new Map(),
    kept = [];
  const flat = Array.from(thin, (v) => {
    if (!map.has(v)) {
      map.set(v, kept.length / 3);
      kept.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    }
    return map.get(v);
  });
  const count = kept.length / 3,
    normal = [],
    bake = [];
  for (let i = 0; i < count; i++) {
    const [x, y, z] = kept.slice(i * 3, i * 3 + 3);
    const n = gradient(f, x, y, z, 0.03);
    normal.push(...n.slice(0, 3).map((v) => Math.round(v * 127)));
    const up = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let t = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]];
    const l = Math.hypot(...t);
    t = t.map((q) => q / l);
    const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    let open = 0;
    for (const r of rays) {
      const d = [0, 1, 2].map((a) => t[a] * r[0] + b[a] * r[1] + n[a] * r[2]);
      let hit = 1;
      for (let s = 0.12; s < 3; s += 0.12 + s * 0.24)
        if (f(x + d[0] * s, y + d[1] * s, z + d[2] * s) < -0.005) {
          hit = Math.min(1, s / 3.2);
          break;
        }
      open += hit;
    }
    // How much the surface bulges or dips here, for the worn, lighter edges of carved wood.
    const e = 0.16;
    const curve = (f(x + e, y, z) + f(x - e, y, z) + f(x, y + e, z) + f(x, y - e, z) + f(x, y, z + e) + f(x, y, z - e) - 6 * f(x, y, z)) / (e * e);
    bake.push(Math.round((open / rays.length) * 255), Math.round(Math.min(1, Math.max(0, 0.5 + curve * 0.16)) * 255));
  }
  return { kind: 'bone', name, count, tris: flat.length / 3, pos: kept, normal, bake, index: flat };
}

if (!isMainThread) {
  const joint = await load(workerData.joint);
  parentPort.on('message', async (job) => {
    const started = performance.now();
    let made;
    if (job.kind === 'bone') made = await bone(joint, job.name);
    else {
      const [lo, hi] = joint.RANGE;
      const angles = Array.from({ length: POSES }, (_, i) => lo + ((hi - lo) * i) / (POSES - 1));
      made = { kind: 'band', name: job.name, ...pull(joint, specs(workerData.joint).find((b) => b.id === job.name), angles, specs(workerData.joint)) };
    }
    parentPort.postMessage({ ...made, took: performance.now() - started });
  });
} else {
  const [name, ...want] = process.argv.slice(2);
  const joint = await load(name);
  const cache = new URL(`tmp/physio-28/${name}/`, root);
  await mkdir(cache, { recursive: true });
  const jobs = [
    ...Object.keys(joint.parts).map((n) => ({ kind: 'bone', name: n })),
    ...specs(name).map((b) => ({ kind: 'band', name: b.id })),
  ];
  const made = {};
  const todo = [];
  for (const job of jobs) {
    const file = new URL(job.name + '.json', cache);
    if (want.length && !want.includes(job.name) && existsSync(file)) made[job.name] = JSON.parse(await readFile(file, 'utf8'));
    else todo.push(job);
  }
  const total = todo.length;
  await Promise.all(
    Array.from({ length: Math.min(total, Math.max(2, availableParallelism() - 2)) }, async () => {
      const worker = new Worker(here, { workerData: { joint: name } });
      for (let job; (job = todo.shift()); ) {
        const m = await new Promise((ok, no) => {
          worker.once('message', ok).once('error', no);
          worker.postMessage(job);
        });
        worker.removeAllListeners('error');
        made[job.name] = m;
        await writeFile(new URL(job.name + '.json', cache), JSON.stringify(m));
        console.log(
          job.name.padEnd(18),
          job.kind === 'bone' ? `${m.count} points, ${m.tris} triangles` : `stretch ${m.poses[0].stretch.toFixed(2)} to ${m.poses.at(-1).stretch.toFixed(2)}`,
          `${(m.took / 1000).toFixed(1)} s`,
        );
      }
      await worker.terminate();
    }),
  );
  const bones = jobs.filter((j) => j.kind === 'bone').map((j) => made[j.name]);
  const pulled = jobs.filter((j) => j.kind === 'band').map((j) => made[j.name]);
  const raw = packMeshes(bones, pulled);
  const packed = deflateRawSync(raw, { level: 9, memLevel: 9 });
  await writeFile(new URL(`public/templates/website/3d/physio-28/${name}.bin`, root), packed);
  console.log(`${name}.bin ${(packed.length / 1024).toFixed(0)} KB`);
}
