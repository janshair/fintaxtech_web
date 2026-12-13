// Dev-only: renders the static fallback posters from the live scene code.
// Bundled and run by posters.mjs; never shipped to visitors.
import { Garden, PARTS, type Show } from '../_runtime/scene';

const all = (v: number) => Object.fromEntries(PARTS.map((p) => [p, v])) as Garden['look']['parts'];

(async () => {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  // No business name on the gate: a personalised preview link must never show
  // a different name in its fallback pictures.
  const scene = new Garden(canvas, { mobile: false, name: '' });
  const out: Record<string, string> = {};
  // Same fit as the controller, so the poster and the live plot line up.
  const shot = (
    name: string,
    show: Show,
    tidy: number,
    w: number,
    h: number,
    spin: number,
    tilt: number,
    share: number,
  ) => {
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    scene.resize(w, h, 1);
    scene.choices.show = show;
    for (const g of [scene.goal, scene.look]) {
      g.tidy = tidy;
      g.parts = all(1);
      g.explode = show === 'layers' ? 1 : 0;
    }
    const f = scene.fit(scene.bounds(show), w, h, tilt, spin, share);
    const target = { x: f.x, y: f.y, scale: f.scale, spin, tilt, visible: 1 };
    Object.assign(scene.pose, target);
    for (let i = 0; i < 40; i++) scene.update(0.5, target, 9);
    scene.render();
    out[name] = canvas.toDataURL('image/png');
  };
  await scene.prepare();
  shot('overgrown', 'plot', 0, 1200, 900, -0.62, 0.5, 0.98);
  shot('tidy', 'plot', 1, 1200, 900, -0.62, 0.5, 0.98);
  shot('layers', 'layers', 1, 900, 1200, -0.62, 0.38, 0.86);
  (window as unknown as { posters: Record<string, string> }).posters = out;
})();
