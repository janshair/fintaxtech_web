// Opens the live scene on a bare page, on the real GPU, for stills and checks.
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
const here = new URL('.', import.meta.url).pathname;
const pub = new URL('../../../../../../../public/templates/website/3d/optical-27/', import.meta.url)
  .pathname;
export async function open(
  width,
  height,
  ratio,
  { ground = '#f5efe3', light, html: extra = '' } = {},
) {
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
  const html = `<!doctype html><meta charset=utf-8><style>@font-face{font-family:Gloock;src:url(/pub/fonts/gloock-400.woff2)}@font-face{font-family:'Inclusive Sans';src:url(/pub/fonts/inclusive-sans-400.woff2)}@font-face{font-family:'Inclusive Sans';font-weight:600;src:url(/pub/fonts/inclusive-sans-600.woff2)}html,body{margin:0;height:100%;overflow:hidden;background:${ground}}canvas{width:100%;height:100%;display:block}</style><canvas></canvas>${extra}<script type=module src=/js></script>`;
  const server = http
    .createServer(async (q, r) => {
      const path = q.url.split('?')[0];
      try {
        if (path === '/js') return (r.setHeader('content-type', 'text/javascript'), r.end(js));
        if (path === '/pub/light.webp' && light) return r.end(await readFile(light));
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
  const said = new Set();
  page.on('console', (m) => {
    const text = m.text().slice(0, 900);
    if (!['error', 'warning'].includes(m.type()) || said.has(text)) return;
    said.add(text);
    console.log(text);
  });
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => window.ready, undefined, { timeout: 30000 });
  return { page, close: async () => (await browser.close(), server.close()) };
}
