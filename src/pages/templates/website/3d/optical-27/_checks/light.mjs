// Cuts the studio down to the small light map the page uses:
//   node …/_checks/light.mjs <studio.hdr>
// Source: "Studio Small 08" by Poly Haven (polyhaven.com/a/studio_small_08), CC0.
// Values up to 32 are stored with a 2.4 curve; load.ts undoes it.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { DataUtils } from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
const hdr = new HDRLoader().parse((await readFile(process.argv[2])).buffer);
const out = new URL(
  '../../../../../../../public/templates/website/3d/optical-27/light.webp',
  import.meta.url,
).pathname;
const w = 512,
  h = 256,
  step = hdr.width / w;
const sky = Buffer.alloc(w * h * 3);
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++)
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let j = 0; j < step; j++)
        for (let i = 0; i < step; i++)
          sum += DataUtils.fromHalfFloat(
            hdr.data[((y * step + j) * hdr.width + x * step + i) * 4 + c],
          );
      sky[(y * w + x) * 3 + c] = Math.round(
        255 * Math.pow(Math.min(1, sum / (step * step) / 32), 1 / 2.4),
      );
    }
console.log(
  await sharp(sky, { raw: { width: w, height: h, channels: 3 } })
    .webp({ quality: 84, effort: 6 })
    .toFile(out),
);
