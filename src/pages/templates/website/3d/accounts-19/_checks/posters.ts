// Dev-only: renders the static fallback posters from the live scene code.
// Bundled and run by posters.mjs; never shipped to visitors.
import { Paperwork, type Show, type Source } from '../_runtime/scene';
import { helpSpecs, sectionSpecs } from '../_runtime/specs';

(async () => {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  // A blank spine label: the page prints the business name over it in HTML,
  // so a personalised preview link never shows a different name.
  const scene = new Paperwork(canvas, { mobile: false, name: ' ', sections: sectionSpecs, helps: helpSpecs });
  const out: Record<string, string> = {};
  const W = window as unknown as { posters: Record<string, string>; label: unknown };
  // Same fit as the controller, so the poster and the live binder line up.
  const shot = (
    name: string,
    show: Show,
    state: { sort: number; close: boolean; explode?: number; source?: Source },
    w: number,
    h: number,
    spin: number,
    tilt: number,
    share: number,
  ) => {
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    scene.resize(w, h, 1);
    Object.assign(scene.goal, {
      source: state.source ?? 'storm',
      show: 99,
      dividers: sectionSpecs.map((s) => s.id),
      sort: state.sort,
      close: state.close,
      explode: state.explode ?? 0,
      pull: '',
      active: -1,
    });
    Object.assign(scene.look, { sort: state.sort, explode: state.explode ?? 0, close: state.close ? 1 : 0, clap: 9 });
    const f = scene.fit(scene.bounds(show), w, h, tilt, spin, share);
    const target = { x: f.x, y: f.y, scale: f.scale, spin, tilt, visible: 1 };
    Object.assign(scene.pose, target);
    for (let i = 0; i < 40; i++) scene.update(0.25, target, 9);
    scene.render();
    out[name] = canvas.toDataURL('image/png');
    if (name === 'tidy') {
      const c = scene.labelCorners();
      const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      // Long axis: from the midpoint of one short end to the other.
      const a = mid(c[0], c[3]),
        b = mid(c[1], c[2]);
      const s1 = mid(c[0], c[1]),
        s2 = mid(c[3], c[2]);
      const long = Math.hypot(b.x - a.x, b.y - a.y);
      let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      const centre = mid(a, b);
      W.label = {
        lx: ((centre.x / w) * 100).toFixed(2) + '%',
        ly: ((centre.y / h) * 100).toFixed(2) + '%',
        lw: ((long / w) * 100).toFixed(2) + '%',
        lh: ((Math.hypot(s2.x - s1.x, s2.y - s1.y) / h) * 100).toFixed(2) + '%',
        lr: angle.toFixed(2) + 'deg',
      };
    }
  };
  await scene.prepare();
  shot('storm', 'storm', { sort: 0, close: false }, 1200, 900, -0.45, 0.6, 0.98);
  shot('tidy', 'closed', { sort: 1, close: true }, 1200, 900, 1.02, 0.44, 0.8);
  shot('open', 'open', { sort: 1, close: false }, 1200, 900, -0.45, 0.6, 0.96);
  shot('layers', 'layers', { sort: 1, close: false, explode: 1 }, 1200, 900, -0.38, 0.5, 0.92);
  W.posters = out;
})();
