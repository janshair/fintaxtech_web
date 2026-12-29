// Cuts the CC0 scans down to the small textures the camera uses.
// Run: node src/pages/templates/website/3d/photography-25/_checks/textures.mjs <folder of downloaded scans>
//
// All sources are CC0:
//   ambientCG   Leather037 (leatherette), Rubber004 (rubber rings)
//   Poly Haven  monochrome_studio_02 (strip lights and softbox)
//
// `<name>-n.webp` packs the normal's x and y in red and green, roughness in blue.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { DataUtils } from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

const src = process.argv[2];
const out = new URL(
  '../../../../../../../public/templates/website/3d/photography-25/tex/',
  import.meta.url,
).pathname;
const scan = (id, map) => `${src}/tex/${id}/${id}_1K-JPG_${map}.jpg`;
const save = async (image, name, quality) => {
  const info = await image.webp({ quality, effort: 6 }).toFile(out + name + '.webp');
  console.log(name + '.webp', (info.size / 1024).toFixed(0) + ' KB');
};
async function pack(id, name, size, gain, quality) {
  const raw = (map) =>
    sharp(scan(id, map)).resize(size, size).removeAlpha().toColourspace('srgb').raw().toBuffer();
  const [n, r] = [await raw('NormalGL'), await raw('Roughness')];
  const o = Buffer.alloc(size * size * 3);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  for (let i = 0; i < size * size; i++) {
    o[i * 3] = clamp(128 + (n[i * 3] - 128) * gain);
    o[i * 3 + 1] = clamp(128 + (n[i * 3 + 1] - 128) * gain);
    o[i * 3 + 2] = r[i * 3];
  }
  await save(sharp(o, { raw: { width: size, height: size, channels: 3 } }), name + '-n', quality);
}
await pack('Leather037', 'leather', 512, 1.5, 80);
await pack('Rubber004', 'rubber', 256, 1.4, 78);

// Studio lighting: a small LDR image holding values up to 16 with a 2.2 curve.
const hdr = new HDRLoader().parse((await readFile(`${src}/hdr/monochrome_studio_02.hdr`)).buffer);
const w = 512,
  h = 256,
  step = hdr.width / w;
const sky = Buffer.alloc(w * h * 3);
let peak = 0;
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++)
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let j = 0; j < step; j++)
        for (let i = 0; i < step; i++)
          sum += DataUtils.fromHalfFloat(
            hdr.data[((y * step + j) * hdr.width + x * step + i) * 4 + c],
          );
      // The studio's ceiling is black. One overhead softbox gives the top plate
      // and dials something to reflect.
      const box = Math.max(0, 1 - Math.abs(y / h - 0.13) / 0.1) * [1, 0.95, 0.88][c];
      const v = sum / (step * step) + 1.5 * box * box * (3 - 2 * box);
      peak = Math.max(peak, v);
      sky[(y * w + x) * 3 + c] = Math.round(255 * Math.pow(Math.min(1, v / 16), 1 / 2.2));
    }
console.log('light peak', peak.toFixed(1));
await save(sharp(sky, { raw: { width: w, height: h, channels: 3 } }), 'light', 88);
