// Renders still frames of the joinery-20 scene with Playwright (SwiftShader).
// Run: node src/pages/templates/website/3d/joinery-20/_checks/stills.mjs <out-dir> [shots.json]
// Posters: node src/pages/templates/website/3d/joinery-20/_checks/stills.mjs --posters
//   renders _checks/posters.json straight into the public folder as
//   transparent WebP, each under 115 KB.
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'node:http';
import { mkdtemp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
const here = new URL('.', import.meta.url).pathname;
const assets = 'public/templates/website/3d/joinery-20/';
const posters = process.argv[2] === '--posters';
const [outDir = 'tmp/joinery-stills', shotsFile] = posters ? [assets, here + 'posters.json'] : process.argv.slice(2);
const shots = JSON.parse(await readFile(shotsFile ?? here + 'concept-shots.json', 'utf8'));
const dir = await mkdtemp(join(tmpdir(), 'joinery-stills-'));
await build({ entryPoints: [here + 'stills.ts'], bundle: true, format: 'iife', outfile: join(dir, 'stills.js'), logLevel: 'warning' });
await writeFile(join(dir, 'index.html'), `<!doctype html><body style="margin:0;background:#efe8dc"><script>window.shots=${JSON.stringify(shots)}</script><script src="stills.js"></script>`);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = url.startsWith('/a/') ? assets + url.slice(3) : join(dir, url === '/' ? 'index.html' : url);
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await page.goto(`http://localhost:${port}/`);
  await page.waitForFunction(() => window.stills || window.stillsError, null, { timeout: 300000 });
  const err = await page.evaluate(() => window.stillsError);
  if (err) throw new Error(err);
  const stills = await page.evaluate(() => window.stills);
  await mkdir(outDir, { recursive: true });
  for (const [name, url] of Object.entries(stills)) {
    const png = Buffer.from(url.split(',')[1], 'base64');
    if (posters) {
      let quality = 84,
        info;
      do {
        info = await sharp(png)
          .webp({ quality, alphaQuality: 80, effort: 6 })
          .toFile(join(outDir, name + '.webp'));
        quality -= 6;
      } while (info.size > 115_000 && quality > 40);
      console.log(name + '.webp', info.size, 'bytes, quality', quality + 6);
      continue;
    }
    await sharp(png).flatten({ background: '#efe8dc' }).png().toFile(join(outDir, name + '.png'));
    console.log(join(outDir, name + '.png'));
  }
} finally {
  await browser.close();
  server.close();
}
