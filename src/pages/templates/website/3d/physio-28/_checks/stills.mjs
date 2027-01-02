// Renders the page's still pictures from the live scene, so they always match:
//   node …/physio-28/_checks/stills.mjs
// Each has a see-through background and a blank stand. The curve the clinic's name
// sits on, and where each layer of the knee is, go into _parts/stills.json.
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { open } from './open.mjs';
import { LAYER_POINTS } from '../_runtime/points.ts';
const root = new URL('../../../../../../../', import.meta.url).pathname;
const pub = root + 'public/templates/website/3d/physio-28/';
const jobs = ['knee', 'shoulder', 'ankle', 'spine'].flatMap((id) => [
  { id, as: 'rest', state: {} },
  { id, as: 'bent', state: { bend: id === 'knee' ? 0.72 : 1 } },
  { id, as: 'apart', state: { apart: 1 } },
]);
const data = {};
let weight = 0;
await Promise.all(
  [0, 1, 2].map(async (part) => {
    // 32 pixels to the centimetre, then halved, which keeps the edges clean.
    const { page, close } = await open(600, 600, 2, { ground: 'transparent' });
    for (const job of jobs.filter((_, i) => i % 3 === part)) {
      const key = `${job.id}-${job.as}`;
      const { w, h } = await page.evaluate(async ([id, state]) => {
        await window.pose(id, state, {}, ' ');
        return { w: window.joint.view.w, h: window.joint.view.h };
      }, [job.id, job.state]);
      const width = Math.round(w * 30),
        height = Math.round(h * 30);
      await page.setViewportSize({ width, height });
      const found = await page.evaluate(
        async ([id, state, layers]) => {
          await window.pose(id, state, {}, ' ');
          const at = (key, p) => {
            const q = window.joint.point(key, p);
            return [Math.round(q.x), Math.round(q.y)];
          };
          return { curve: window.joint.plate(), points: layers && Object.fromEntries(Object.entries(layers).map(([k, [key, p]]) => [k, at(key, p)])) };
        },
        [job.id, job.state, key === 'knee-apart' ? LAYER_POINTS : null],
      );
      const webp = await sharp(await page.screenshot({ omitBackground: true }))
        .resize({ width })
        .webp({ quality: 80, alphaQuality: 84, effort: 6 })
        .toBuffer();
      weight += webp.length;
      await writeFile(pub + key + '.webp', webp);
      const [a, m, b] = found.curve.line;
      const f = (p) => p.map((v) => v.toFixed(1)).join(' ');
      // The control point that makes the curve pass through its middle.
      const c = m.map((v, i) => 2 * v - (a[i] + b[i]) / 2);
      data[key] = { w: width, h: height, plate: `M${f(a)}Q${f(c)} ${f(b)}`, size: Math.round(found.curve.size), ...(found.points && { points: found.points }) };
    }
    await close();
  }),
);
const sorted = Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)));
await writeFile(new URL('../_parts/stills.json', import.meta.url), JSON.stringify(sorted, null, 2) + '\n');
console.log(jobs.length, 'stills,', Math.round(weight / 1024), 'KB');
