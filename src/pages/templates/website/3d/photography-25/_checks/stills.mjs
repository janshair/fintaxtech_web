// Renders the page's stills from the live scene code, so they always match the 3D:
//   node …/_checks/stills.mjs
// Also writes where the rear screen and the lens parts sit on them.
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const here = new URL('.', import.meta.url).pathname;
const pub = new URL(
  '../../../../../../../public/templates/website/3d/photography-25/',
  import.meta.url,
).pathname;
export async function open(width, height, ratio, ground = 'transparent') {
  const js = (
    await build({
      entryPoints: [here + 'stills.ts'],
      bundle: true,
      format: 'esm',
      write: false,
      logLevel: 'warning',
      target: 'es2022',
    })
  ).outputFiles[0].text;
  const html = `<!doctype html><style>@font-face{font-family:Imbue;font-weight:700;src:url(/pub/fonts/imbue-700.woff2)}html,body{margin:0;height:100%;overflow:hidden;background:${ground}}canvas{width:100%;height:100%;display:block}</style><canvas></canvas><script type=module src=/js></script>`;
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
    (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 900)),
  );
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.ready, undefined, { timeout: 30000 });
  return { page, close: async () => (await browser.close(), server.close()) };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { page, close } = await open(1040, 1080, 1.5);
  const save = async (file, width, quality = 80) => {
    const png = await page.screenshot({ omitBackground: true });
    const out = await sharp(png)
      .resize({ width })
      .webp({ quality, alphaQuality: 85, effort: 6 })
      .toFile(pub + file);
    console.log(file, out.size);
  };
  const plates = {};
  for (const lens of ['portrait', 'zoom', 'macro', 'wide']) {
    plates[lens] = await page.evaluate((id) => window.front(id), lens);
    await save(`camera-${lens}.webp`, 1040);
    if (lens === 'portrait') await save('camera-hero-s.webp', 520, 78);
  }
  const back = await page.evaluate(() => window.back());
  await save('camera-back.webp', 1040);
  await page.setViewportSize({ width: 1500, height: 825 });
  const parts = await page.evaluate(() => window.apart());
  await save('lens-apart.webp', 1500);
  await writeFile(
    here + '../_runtime/still-points.json',
    JSON.stringify({ back, parts, plates }) + '\n',
  );
  await close();
}
