// Renders the page's stills from the live scene code, so they always match the 3D:
//   node …/_checks/stills.mjs
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { open } from './open.mjs';
import { APART, NEED, STILL_AT, VIEWS } from '../_runtime/views.ts';
const pub = new URL('../../../../../../../public/templates/website/3d/dental-26/', import.meta.url)
  .pathname;
async function shoot(width, height, out, list, trim) {
  const { page, close } = await open(width, height, 2);
  for (const [file, view, state] of list) {
    await page.evaluate(([v, s]) => window.shot(v, s), [view, state]);
    const png = await page.screenshot({ omitBackground: true });
    const cut = trim ? await sharp(png).trim({ threshold: 4 }).toBuffer() : png;
    const webp = await sharp(cut)
      .resize({ width: out })
      .webp({ quality: 82, alphaQuality: 88, effort: 6 })
      .toBuffer();
    await writeFile(pub + file + '.webp', webp);
    console.log(file, (webp.length / 1024).toFixed(1) + ' KB');
  }
  await close();
}
const shows = Object.keys(VIEWS).map((show) => [
  'still-' + show,
  VIEWS[show],
  { treatment: show, t: STILL_AT[show] },
]);
const step = (view, aspect) => ({
  ...view,
  distance: view.distance * Math.max(1, NEED.apart / aspect),
});
await Promise.all([
  shoot(1340, 1000, 1100, shows),
  shoot(
    1200,
    960,
    900,
    [
      ['apart-tooth', { ...step(APART.tooth, 1.25), offsetX: 0 }, { pass: 'tooth', explode: 1 }],
      [
        'apart-implant',
        { ...step(APART.implant, 1.25), offsetX: 0 },
        { pass: 'implant', explode: 1 },
      ],
    ],
    true,
  ),
]);
