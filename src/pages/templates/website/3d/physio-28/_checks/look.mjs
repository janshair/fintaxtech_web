// Quick contact sheet while modelling: node …/_checks/look.mjs out.png '[["knee",{state},{view}], …]' [width height]
import sharp from 'sharp';
import { open } from './open.mjs';
const [out, list, w = 560, h = 760] = process.argv.slice(2);
const shots = JSON.parse(list);
const { page, close } = await open(+w, +h, 1, { ground: '#f4f0ea' });
const made = [];
for (const s of shots) {
  await page.evaluate((a) => window.pose(...a), s);
  made.push(await page.screenshot());
}
await close();
const across = Math.min(4, made.length);
await sharp({ create: { width: w * across, height: h * Math.ceil(made.length / across), channels: 3, background: '#fff' } })
  .composite(made.map((input, i) => ({ input, left: (i % across) * w, top: Math.floor(i / across) * h })))
  .png()
  .toFile(out);
