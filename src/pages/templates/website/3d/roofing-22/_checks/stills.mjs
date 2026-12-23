// Renders stills from the live scene code, so they always match the 3D.
//   node …/_checks/stills.mjs --posters              re-renders every fallback picture
//   node …/_checks/stills.mjs <folder> <shots.json>  PNG stills to look at
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import http from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const here = new URL('.', import.meta.url).pathname;
const pub = new URL('../../../../../../../public/templates/website/3d/roofing-22/', import.meta.url)
  .pathname;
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
export async function open(width, height, ratio, { sky = false, query = '' } = {}) {
  const js = await bundle('stills.ts');
  const html = `<!doctype html><style>@font-face{font-family:'Dela Gothic One';src:url(/pub/fonts/dela-gothic-one-400.woff2)}
    @font-face{font-family:'Work Sans';font-weight:600;src:url(/pub/fonts/work-sans-600.woff2)}
    html,body{margin:0;height:100%;overflow:hidden;background:${sky ? 'linear-gradient(#93a2a7,#c3ccca 62%,#d9ddd6)' : 'transparent'}}canvas{width:100%;height:100%;display:block}</style><canvas></canvas><script type=module src=/js></script>`;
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
if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (process.argv[2] === '--posters') {
    const { STILLS } = await import(
      'data:text/javascript;base64,' +
        Buffer.from(await bundle('../_runtime/views.ts')).toString('base64')
    );
    const { page, close } = await open(1200, 900, 1.5);
    const points = {};
    for (const [name, shot] of Object.entries(STILLS)) {
      const info = await page.evaluate((s) => window.shoot(s), shot);
      const png = await page.screenshot({ omitBackground: true });
      const { size } = await sharp(png)
        .resize(1200, 900)
        .webp({ quality: 70, alphaQuality: 90, effort: 6 })
        .toFile(`${pub}${name}.webp`);
      // The first picture a phone loads, at the size a phone shows it.
      if (name === 'hero')
        await sharp(png)
          .resize(800, 600)
          .webp({ quality: 66, alphaQuality: 85, effort: 6 })
          .toFile(`${pub}hero-s.webp`);
      if (shot.view === 'whole' || shot.view === 'flat' || /before/.test(name))
        points[name] = { areas: info.areas, faults: info.faults };
      console.log(name, (size / 1024).toFixed(0) + ' KB');
    }
    // Where each part sits in each still, so taps work without WebGL.
    await writeFile(here + '../_runtime/still-points.json', JSON.stringify(points, null, 1) + '\n');
    await close();
  } else {
    const [out, list] = process.argv.slice(2);
    const shots = JSON.parse(await readFile(list, 'utf8'));
    await mkdir(out, { recursive: true });
    const { page, close } = await open(900, 720, 1.25, { sky: true, query: process.argv[4] ?? '' });
    for (const { name, wave, ...shot } of shots) {
      const info = wave
        ? await page.evaluate((w) => window.wave(...w), wave)
        : await page.evaluate((s) => window.shoot(s), shot);
      await page.screenshot({ path: `${out}/${name}.png` });
      console.log(name, JSON.stringify({ ...info, areas: undefined, faults: undefined }));
    }
    await close();
  }
}
