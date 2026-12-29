// Cuts the sample photos down for the page: node …/_checks/photos.mjs <originals folder>
// Originals are named <pexels id>.jpg. Sources and licences are in CREDITS.md.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const from = process.argv[2];
const to = new URL(
  '../../../../../../../public/templates/website/3d/photography-25/photos/',
  import.meta.url,
).pathname;
// name: [id, share of the right-hand side trimmed off]. The two trims remove a
// watch and a patterned bag strap, so nothing in shot belongs to a brand.
const photos = {
  wheat: [11091742],
  hair: [14412247],
  hands: [17066490],
  couple: [31780248, 0.08],
  silhouette: [14382836],
  window: [7223002],
  lace: [14767033, 0.13],
  rings: [3094345],
  candles: [17023148],
  candelabra: [14822266],
  toast: [2742687],
  hall: [19986452],
  cup: [9837084],
  ceramics: [6213674],
  bread: [37848848],
  cake: [5702876],
  sofa: [31594917],
  forest: [9220877],
  velvet: [30520758],
};
await mkdir(to, { recursive: true });
const sizes = {};
let small = 0,
  large = 0;
for (const [name, [id, trim = 0]] of Object.entries(photos)) {
  const { width, height } = await sharp(`${from}/${id}.jpg`).metadata();
  const w = Math.round(width * (1 - trim));
  const cut = () => sharp(`${from}/${id}.jpg`).extract({ left: 0, top: 0, width: w, height });
  const s = await cut()
    .resize({ width: w > height ? 800 : 640 })
    .webp({ quality: 72, effort: 6 })
    .toFile(`${to}${name}-s.webp`);
  const l = await cut()
    .resize({ width: 1600, height: 1600, fit: 'inside' })
    .webp({ quality: 74, effort: 6 })
    .toFile(`${to}${name}-l.webp`);
  small += s.size;
  large += l.size;
  sizes[name] = [s.width, s.height, l.width, l.height];
  console.log(name, s.size, l.size);
}
// The footer's film strip: ten small shots side by side.
const strip = [
  'wheat',
  'toast',
  'lace',
  'bread',
  'forest',
  'silhouette',
  'cup',
  'hands',
  'velvet',
  'candles',
];
await sharp({ create: { width: 1500, height: 100, channels: 3, background: '#000' } })
  .composite(
    await Promise.all(
      strip.map(async (n, i) => ({
        input: await sharp(`${to}${n}-l.webp`)
          .resize(150, 100, { position: 'attention' })
          .toBuffer(),
        left: i * 150,
        top: 0,
      })),
    ),
  )
  .webp({ quality: 60, effort: 6 })
  .toFile(`${to}strip.webp`);
console.log({ small, large }, JSON.stringify(sizes));
