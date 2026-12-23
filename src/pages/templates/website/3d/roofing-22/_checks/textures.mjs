// Cuts the CC0 scans down to the small texture sheets the roof uses.
// Run: node src/pages/templates/website/3d/roofing-22/_checks/textures.mjs <folder of downloaded scans>
//
// All sources are CC0:
//   Poly Haven  grey_roof_tiles_02 (slate), roof_09 (clay), red_brick_03 (brick),
//               kloofendal_overcast_puresky (sky lighting)
//   ambientCG   Metal044B (lead), Wood095 (timber), Fabric030 (membrane),
//               Rock058 (the slate the booking is chalked on)
//
// Each surface becomes two files: `<name>.webp` is colour and `<name>-n.webp`
// packs the normal's x and y in red and green with roughness in blue.
import sharp from 'sharp';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { DataUtils } from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

const src = process.argv[2];
const out = new URL(
  '../../../../../../../public/templates/website/3d/roofing-22/tex/',
  import.meta.url,
).pathname;

const raw = (image) => image.removeAlpha().toColourspace('srgb').raw().toBuffer();
// Fine relief only: large curves baked into a scan would fight the real geometry.
async function pack(normal, rough, w, h, sigma, gain) {
  const n = await raw(sharp(normal).resize(w, h, { fit: 'fill' }));
  const soft = await raw(sharp(normal).resize(w, h, { fit: 'fill' }).blur(sigma));
  const r = await sharp(rough).resize(w, h, { fit: 'fill' }).greyscale().raw().toBuffer();
  const o = Buffer.alloc(w * h * 3);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  for (let i = 0; i < w * h; i++) {
    o[i * 3] = clamp(128 + (n[i * 3] - soft[i * 3]) * gain);
    o[i * 3 + 1] = clamp(128 + (n[i * 3 + 1] - soft[i * 3 + 1]) * gain);
    o[i * 3 + 2] = r[i];
  }
  return sharp(o, { raw: { width: w, height: h, channels: 3 } });
}
const save = async (image, name, quality) => {
  const info = await image.webp({ quality, effort: 6 }).toFile(out + name + '.webp');
  console.log(name + '.webp', (info.size / 1024).toFixed(0) + ' KB');
};

// Twelve real tiles per sheet, three across and four down.
async function sheet(name, id, scale, rects, sigma, gain, grade) {
  const W = 1024,
    H = 1024,
    cw = [342, 341, 341],
    ch = 256;
  const file = (map) => `${src}/${id}_${map}_4k.jpg`;
  const colour = [],
    normal = [];
  for (const [i, [x, y, w, h]] of rects.entries()) {
    const box = [x, y, w, h].map((v) => Math.round(v * scale));
    const region = { left: box[0], top: box[1], width: box[2], height: box[3] };
    const c = i % 3,
      left = cw.slice(0, c).reduce((a, b) => a + b, 0),
      top = Math.floor(i / 3) * ch;
    const cut = async (map) => sharp(file(map)).extract(region).png().toBuffer();
    colour.push({
      input: await grade(sharp(await cut('diff')).resize(cw[c], ch, { fit: 'fill' }))
        .png()
        .toBuffer(),
      left,
      top,
    });
    const packed = await pack(await cut('nor_gl'), await cut('rough'), cw[c], ch, sigma, gain);
    normal.push({ input: await packed.png().toBuffer(), left, top });
  }
  const base = () => sharp({ create: { width: W, height: H, channels: 3, background: '#808080' } });
  await save(base().composite(colour), name, 80);
  await save(base().composite(normal), name + '-n', 82);
}
await sheet(
  'slate',
  'grey_roof_tiles_02',
  2.048,
  [
    [135, 22, 200, 152],
    [352, 22, 200, 152],
    [1058, 24, 190, 150],
    [1264, 22, 196, 152],
    [250, 206, 200, 148],
    [466, 206, 204, 148],
    [1376, 206, 202, 148],
    [370, 388, 200, 148],
    [1282, 388, 200, 146],
    [862, 566, 206, 150],
    [246, 756, 200, 144],
    [1600, 756, 198, 144],
  ],
  24,
  1.25,
  (i) => i,
);
await sheet(
  'clay',
  'roof_09',
  2.56,
  [
    [101, 118, 134, 222],
    [250, 118, 134, 208],
    [986, 116, 134, 226],
    [1272, 106, 126, 226],
    [103, 374, 132, 222],
    [986, 376, 134, 216],
    [104, 622, 132, 246],
    [846, 616, 126, 258],
    [986, 618, 134, 252],
    [106, 890, 132, 236],
    [1412, 616, 138, 256],
    [1276, 618, 126, 252],
  ],
  14,
  1.3,
  (i) => i.modulate({ saturation: 1.12 }),
);

async function plain(name, colour, normal, rough, size, sigma, gain, grade = (i) => i) {
  await save(grade(sharp(colour).resize(size, size)), name, 78);
  await save(await pack(normal, rough, size, size, sigma, gain), name + '-n', 80);
}
const acg = (id, map) => `${src}/${id}/${id}_1K-JPG_${map}.jpg`;
await plain(
  'brick',
  `${src}/red_brick_03_diff_1k.jpg`,
  `${src}/red_brick_03_nor_gl_1k.jpg`,
  `${src}/red_brick_03_rough_1k.jpg`,
  768,
  60,
  1,
);
for (const [name, id] of [
  ['lead', 'Metal044B'],
  ['wood', 'Wood095'],
  ['membrane', 'Fabric030'],
])
  await plain(name, acg(id, 'Color'), acg(id, 'NormalGL'), acg(id, 'Roughness'), 512, 40, 1, (i) =>
    name === 'wood'
      ? i.modulate({ saturation: 0.62 })
      : name === 'membrane'
        ? i.greyscale().linear(1.5, 70)
        : i,
  );

// Sky lighting: a small LDR image holding values up to 16 with a 2.2 curve.
const hdr = new HDRLoader().parse((await readFile(`${src}/overcast.hdr`)).buffer);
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
      const v = sum / (step * step);
      peak = Math.max(peak, v);
      sky[(y * w + x) * 3 + c] = Math.round(255 * Math.pow(Math.min(1, v / 16), 1 / 2.2));
    }
console.log('sky peak', peak.toFixed(1));
await save(sharp(sky, { raw: { width: w, height: h, channels: 3 } }), 'sky', 88);

// Phones get every sheet at half size, which is still sharper than the roof is
// drawn there.
await mkdir(out + 's', { recursive: true });
for (const file of await readdir(out)) {
  if (!file.endsWith('.webp') || file === 'sky.webp') continue;
  const { width } = await sharp(out + file).metadata();
  await save(sharp(out + file).resize(width / 2), 's/' + file.slice(0, -5), 74);
}

// The confirmation slate: one riven slate with dressed, chipped edges and two
// nail holes, lit from the top left by the scan's own relief.
{
  const W = 900,
    H = 1180;
  const rock = (map) =>
    raw(
      sharp(acg('Rock058', map))
        .resize(1500, 1180, { fit: 'fill' })
        .extract({ left: 90, top: 0, width: W, height: H }),
    );
  const [colour, normal] = [await rock('Color'), await rock('NormalGL')];
  const hash = (n) => {
    const x = Math.sin(n * 127.1) * 43758.5453;
    return x - Math.floor(x);
  };
  const noise = (x, s) => {
    const i = Math.floor(x),
      f = x - i,
      k = f * f * (3 - 2 * f);
    return hash(i + s) * (1 - k) + hash(i + 1 + s) * k;
  };
  // How far a point is inside the dressed edge, in pixels.
  const chip = (t, s) =>
    9 + 13 * noise(t / 46, s) + 8 * noise(t / 15, s + 40) + 4 * noise(t / 5, s + 90);
  const o = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const inside = Math.min(
        x - chip(y, 1),
        W - 1 - x - chip(y, 200),
        y - chip(x, 400),
        H - 1 - y - chip(x, 600),
      );
      const hole = Math.min(Math.hypot(x - 300, y - 62), Math.hypot(x - 602, y - 66)) - 9;
      const d = Math.min(inside, hole);
      const lum = colour[i * 3] * 0.3 + colour[i * 3 + 1] * 0.59 + colour[i * 3 + 2] * 0.11;
      const nx = normal[i * 3] / 127.5 - 1,
        ny = normal[i * 3 + 1] / 127.5 - 1;
      let v = 47 + (Math.min(130, lum) - 72) * 0.13 + (-nx * 0.7 + ny * 0.7) * 17;
      // The dressed bevel catches light at the top left and falls dark below.
      const wide = 7 + 9 * noise((x + y) / 22, 7);
      if (inside < wide) {
        const lit = Math.min(x, y) < Math.min(W - x, H - y) ? 1 : -1;
        v += (1 - inside / wide) * (lit > 0 ? 34 : -20) + (hash(i) - 0.5) * 16;
      }
      if (hole < 7) v -= 26 * (1 - Math.max(0, hole) / 7);
      v += (hash(i * 1.7) - 0.5) * 5;
      const c = [v * 0.95, v * 1.03, v * 1.09].map((n) =>
        Math.max(0, Math.min(255, Math.round(n))),
      );
      o.set([...c, Math.round(255 * Math.max(0, Math.min(1, d + 0.5)))], i * 4);
    }
  await save(sharp(o, { raw: { width: W, height: H, channels: 4 } }), '../card', 72);
}
