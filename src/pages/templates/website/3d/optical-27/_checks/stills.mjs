// Renders the page's still pictures from the live scene code, so they always match:
//   node …/_checks/stills.mjs
// Each is the frame on a see-through background. The lens outlines go into
// _parts/stills.json, so the page can put real letters behind them.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { open } from './open.mjs';
import { THEME, finishes, shapes } from '../../../../../../content/optical-demo.ts';
import { SERVICE_LOOKS } from '../_runtime/looks.ts';
import { settings } from '../_runtime/settings.ts';
import { VIEWS } from '../_runtime/views.ts';
const root = new URL('../../../../../../../', import.meta.url).pathname;
const pub = root + 'public/templates/website/3d/optical-27/';
const M = 1.26; // the picture is this much larger than the box that has to fit
const set = settings(THEME.brand, THEME.accent);
const wear = (l) => ({ from: l.shape, to: l.shape, finish: l.finish, next: l.finish });
const jobs = [
  {
    id: 'hero-start',
    view: 'hero',
    setting: 'light',
    state: { ...wear({ shape: 'round', finish: 'tortoise' }), fold: [1, 1] },
  },
  {
    id: 'hero',
    view: 'hero',
    setting: 'light',
    state: wear({ shape: 'round', finish: 'tortoise' }),
  },
  ...Object.entries(SERVICE_LOOKS).map(([id, l]) => ({
    id: 'care-' + id,
    view: id,
    setting: 'green',
    state: { ...wear(l), fold: [l.fold, l.fold] },
  })),
  {
    id: 'apart',
    view: 'apart',
    setting: 'light',
    plain: true,
    state: { ...wear({ shape: 'round', finish: 'tortoise' }), explode: 1, slab: 0 },
  },
  ...shapes.flatMap((s) =>
    [...finishes.acetate, ...finishes.metal].map((f) => ({
      id: `frames/${s.id}-${f.id}`,
      view: 'frames',
      setting: 'light',
      path: ['tortoise', 'gold'].includes(f.id)
        ? `${s.id}-${f.id === 'gold' ? 'metal' : 'acetate'}`
        : undefined,
      state: wear({ shape: s.id, finish: f.id }),
    })),
  ),
];
await mkdir(pub + 'frames', { recursive: true });
const data = {};
let weight = 0;
async function run(list, out) {
  const v = VIEWS[list[0].view];
  const width = out,
    height = Math.round((out * v.h) / v.w);
  const { page, close } = await open(width, height, 2, { ground: 'transparent' });
  for (const job of list) {
    const box = VIEWS[job.view];
    const paths = await page.evaluate(
      ([job, setting, box, M]) => {
        const g = window.glasses;
        for (const o of g.parts.glass) o.visible = !!job.plain;
        window.look(job.view, { ...job.state, words: '' }, setting, { w: box.w * M, h: box.h * M });
        return g.lensOutlines();
      },
      [job, set[job.setting], box, M],
    );
    const shot = sharp(await page.screenshot({ omitBackground: true }));
    // Nothing lines up with the parts picture, so its empty edges can go.
    const webp = await (job.plain ? shot.trim() : shot)
      .resize({ width: out })
      .webp({ quality: 80, alphaQuality: 86, effort: 6 })
      .toBuffer();
    weight += webp.length;
    await writeFile(pub + job.id + '.webp', webp);
    // Outlines in tenths of a millimetre, from the middle of the picture.
    const perCm = width / (box.w * M);
    const entry = {
      lens: paths.map(({ points, centre }) => {
        const at = ([x, y]) => [((x - width / 2) / perCm) * 100, ((y - height / 2) / perCm) * 100];
        return {
          c: at(centre).map(Math.round),
          d:
            'M' +
            thin(points.map(at), 1.6)
              .map((p) => p.map(Math.round).join(' '))
              .join('L') +
            'Z',
        };
      }),
    };
    if (job.view !== 'frames' && !job.plain) data[job.id] = entry;
    else if (job.path) data[job.path] = entry;
  }
  await close();
}
// Leaves out points that a straight line would pass through anyway.
function thin(points, slack) {
  const keep = (a, b) => {
    const [p, q] = [points[a], points[b]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let far = 0,
      at = -1;
    for (let i = a + 1; i < b; i++) {
      const d =
        Math.abs((q[0] - p[0]) * (p[1] - points[i][1]) - (p[0] - points[i][0]) * (q[1] - p[1])) / l;
      if (d > far) ((far = d), (at = i));
    }
    return far > slack ? [...keep(a, at), ...keep(at, b)] : [points[a]];
  };
  const half = points.length >> 1;
  return [...keep(0, half), ...keep(half, points.length - 1)];
}
const only = (test) => jobs.filter(test);
await Promise.all([
  run(
    only((j) => j.view === 'hero'),
    1400,
  ),
  ...only((j) => j.setting === 'green').map((j) => run([j], 1100)),
  run(
    only((j) => j.plain),
    1400,
  ),
  run(only((j) => j.view === 'frames').slice(0, 30), 1000),
  run(only((j) => j.view === 'frames').slice(30), 1000),
]);
await writeFile(
  new URL('../_parts/stills.json', import.meta.url),
  JSON.stringify({ margin: M, looks: data }),
);
console.log(jobs.length, 'stills,', Math.round(weight / 1024), 'KB');
