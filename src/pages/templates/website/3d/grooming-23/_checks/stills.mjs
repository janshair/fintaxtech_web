// Renders stills from the live scene code, so they always match the 3D.
//   node …/_checks/stills.mjs --posters              re-renders every fallback picture
//   node …/_checks/stills.mjs <folder> <shots.json>  PNG stills to look at
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';

const here = new URL('.', import.meta.url).pathname;
const pub = new URL(
  '../../../../../../../public/templates/website/3d/grooming-23/',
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
export async function open(width, height, ratio, { colour = 'transparent', query = '' } = {}) {
  const js = await bundle('stills.ts');
  const html = `<!doctype html><style>@font-face{font-family:'Sour Gummy';font-weight:800;src:url(/pub/fonts/sour-gummy-800.woff2)}
    html,body{margin:0;height:100%;overflow:hidden;background:${colour}}canvas{width:100%;height:100%;display:block}</style><canvas></canvas><script type=module src=/js></script>`;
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
    (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 1500)),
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
    const { page, close } = await open(1000, 1000, 1.5);
    for (const [name, shot] of Object.entries(STILLS)) {
      await page.evaluate((s) => window.shoot(s), shot);
      const png = await page.screenshot({ omitBackground: true });
      const save = (size, file, quality) =>
        sharp(png)
          .resize(size, size)
          .webp({ quality, alphaQuality: 82, effort: 6 })
          .toFile(pub + file);
      const { size } = await save(900, `${name}.webp`, 66);
      // The first picture a phone loads, at the size a phone shows it.
      if (name === 'double-scruffy') await save(600, 'hero-s.webp', 60);
      console.log(name, (size / 1024).toFixed(0) + ' KB');
    }
    await close();
  } else {
    const [out, list] = process.argv.slice(2);
    const shots = JSON.parse(await readFile(list, 'utf8'));
    await mkdir(out, { recursive: true });
    const { page, close } = await open(760, 760, 1.25, {
      colour: '#f3ead9',
      query: process.argv[4] ?? '',
    });
    for (const { name, ...shot } of shots) {
      const info = await page.evaluate((s) => window.shoot(s), shot);
      await page.screenshot({ path: `${out}/${name}.png` });
      console.log(name, JSON.stringify(info));
    }
    await close();
  }
}
