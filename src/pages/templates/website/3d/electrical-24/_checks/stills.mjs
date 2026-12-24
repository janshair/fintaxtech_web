// Renders stills from the live scene code, so they always match the 3D.
//   node …/_checks/stills.mjs <folder> <shots.json>  PNG stills to look at
//   node …/_checks/stills.mjs --posters             the page's own pictures, plus
//                                                   where to point on them
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import http from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const here = new URL('.', import.meta.url).pathname;
const pub = new URL(
  '../../../../../../../public/templates/website/3d/electrical-24/',
  import.meta.url,
).pathname;
const bundle = async (entry) =>
  (
    await build({
      entryPoints: [here + entry],
      bundle: true,
      format: 'esm',
      write: false,
      logLevel: 'warning',
      target: 'es2022',
    })
  ).outputFiles[0].text;
const FONTS = [
  ['Special Gothic Condensed One', 400, 'special-gothic-condensed-one-400'],
  ['Patrick Hand', 400, 'patrick-hand-400'],
  ['Reddit Sans', 400, 'reddit-sans-400'],
];
export async function open(width, height, ratio, { ground = '', query = '' } = {}) {
  const js = await bundle('stills.ts');
  const faces = FONTS.map(
    ([f, w, file]) =>
      `@font-face{font-family:'${f}';font-weight:${w};src:url(/pub/fonts/${file}.woff2)}`,
  ).join('');
  const html = `<!doctype html><style>${faces}html,body{margin:0;height:100%;overflow:hidden;background:${ground || 'transparent'}}canvas{width:100%;height:100%;display:block}</style><canvas></canvas><script type=module src=/js></script>`;
  const server = http
    .createServer(async (q, r) => {
      const path = q.url.split('?')[0];
      try {
        if (path === '/js') return (r.setHeader('content-type', 'text/javascript'), r.end(js));
        if (path.startsWith('/pub/')) return r.end(await readFile(pub + path.slice(5)));
        r.setHeader('content-type', 'text/html');
        r.end(html);
      } catch {
        r.statusCode = 404;
        r.end();
      }
    })
    .listen(0);
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: ratio });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  page.on(
    'console',
    (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 1200)),
  );
  await page.goto(`http://localhost:${server.address().port}/?${query}`);
  await page.waitForFunction(() => window.ready, undefined, { timeout: 30000 });
  return { page, close: async () => (await browser.close(), server.close()) };
}
async function posters() {
  const { page, close } = await open(1100, 960, 1.5);
  const names = await page.evaluate(() => window.stillNames);
  for (const name of names) {
    const { size } = await page.evaluate((n) => window.poster(n), name);
    await page.setViewportSize({ width: size[0], height: size[1] });
    const at = await page.evaluate((n) => window.poster(n), name);
    const png = await page.screenshot({ omitBackground: true });
    const shrink = (width, quality, file) =>
      sharp(png)
        .resize({ width })
        .webp({ quality, alphaQuality: 90, effort: 6 })
        .toFile(pub + file);
    console.log(name, (await shrink(size[0], 82, `${name}.webp`)).size);
    if (name === 'closed') console.log('hero-s', (await shrink(550, 78, 'hero-s.webp')).size);
    if (name === 'tripped')
      await writeFile(here + '../_runtime/still-points.json', JSON.stringify(at.points) + '\n');
  }
  await close();
}
if (process.argv[2] === '--posters') await posters();
else if (process.argv[1] === new URL(import.meta.url).pathname) {
  const [out, list] = process.argv.slice(2);
  const shots = JSON.parse(await readFile(list, 'utf8'));
  await mkdir(out, { recursive: true });
  const { page, close } = await open(1000, 820, 1.5, {
    ground: '#f4f5f1',
    query: process.argv[4] ?? '',
  });
  for (const { name, size = [1000, 820], ...shot } of shots) {
    await page.setViewportSize({ width: size[0], height: size[1] });
    const info = await page.evaluate((s) => window.shoot(s), shot);
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log(name, JSON.stringify(info));
  }
  await close();
}
