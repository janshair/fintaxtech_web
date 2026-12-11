// Renders public/templates/website/3d/driving-16/hero, demo-*, cabin-* and inside .webp from the scene.
// Run: node src/pages/templates/website/3d/driving-16/_checks/posters.mjs
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { copyFile, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = new URL('.', import.meta.url).pathname;
const out = 'public/templates/website/3d/driving-16/';
const dir = await mkdtemp(join(tmpdir(), 'steady-on-posters-'));
await build({
  entryPoints: [here + 'posters.ts'],
  bundle: true,
  format: 'iife',
  outfile: join(dir, 'posters.js'),
  logLevel: 'warning',
});
await copyFile(out + 'fonts/bricolage-grotesque-800.woff2', join(dir, 'fonts.woff2'));
await writeFile(
  join(dir, 'index.html'),
  '<!doctype html><style>@font-face{font-family:"Bricolage Grotesque";font-weight:800;src:url(fonts.woff2)}</style><body style="margin:0"><script src="posters.js"></script>',
);
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto('file://' + join(dir, 'index.html'));
  await page.waitForFunction(() => window.posters, null, { timeout: 180000 });
  const posters = await page.evaluate(() => window.posters);
  for (const [name, url] of Object.entries(posters)) {
    const png = Buffer.from(url.split(',')[1], 'base64');
    const info = await sharp(png)
      .webp({ quality: 82, alphaQuality: 90, effort: 6 })
      .toFile(out + name + '.webp');
    console.log(name + '.webp', info.size, 'bytes');
    // A smaller hero for phones (the srcset in index.astro).
    if (name === 'hero') {
      const small = await sharp(png)
        .resize(640)
        .webp({ quality: 82, alphaQuality: 90, effort: 6 })
        .toFile(out + 'hero-640.webp');
      console.log('hero-640.webp', small.size, 'bytes');
    }
  }
} finally {
  await browser.close();
}
