// Renders public/templates/website/3d/accounts-19/{storm,tidy,open,layers}.webp from the scene.
// Run: node src/pages/templates/website/3d/accounts-19/_checks/posters.mjs
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = new URL('.', import.meta.url).pathname;
const out = 'public/templates/website/3d/accounts-19/';
const dir = await mkdtemp(join(tmpdir(), 'ledger-posters-'));
await build({
  entryPoints: [here + 'posters.ts'],
  bundle: true,
  format: 'iife',
  outfile: join(dir, 'posters.js'),
  logLevel: 'warning',
});
await writeFile(
  join(dir, 'index.html'),
  '<!doctype html><body style="margin:0"><script src="posters.js"></script>',
);
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto('file://' + join(dir, 'index.html'));
  await page.waitForFunction(() => window.posters, null, { timeout: 60000 });
  const posters = await page.evaluate(() => window.posters);
  // Where the tidy poster's spine label sits, for the HTML name printed over it.
  console.log('label', JSON.stringify(await page.evaluate(() => window.label)));
  for (const [name, url] of Object.entries(posters)) {
    const png = Buffer.from(url.split(',')[1], 'base64');
    // Paper texture: step the quality down until it fits 115 KB.
    let quality = 82,
      info;
    do {
      info = await sharp(png)
        .webp({ quality, alphaQuality: 90, effort: 6 })
        .toFile(out + name + '.webp');
      quality -= 6;
    } while (info.size > 115_000 && quality > 40);
    console.log(name + '.webp', info.size, 'bytes, quality', quality + 6);
  }
} finally {
  await browser.close();
}
