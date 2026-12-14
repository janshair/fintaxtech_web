// Dev-only: renders still frames from the live scene code (concept frames and
// the static fallback posters). Bundled and run by stills.mjs; never shipped.
import { Workshop } from '../_runtime/scene';
import type { PieceId, Options } from '../_runtime/pieces';
import type { Species, Finish } from '../_runtime/wood';

type Shot = {
  name: string;
  piece: PieceId;
  options?: Partial<Options>;
  species?: Species;
  paint?: string | null;
  finish?: Finish;
  explode?: number;
  joints?: number;
  open?: number;
  slide?: number;
  frame?: 'piece' | 'whole' | 'current' | 'closeup';
  spin: number;
  tilt: number;
  share?: number;
  bounds?: [[number, number, number], [number, number, number]];
  w?: number;
  h?: number;
};
declare global {
  interface Window {
    shots: Shot[];
    stills: Record<string, string>;
    stillsError?: string;
  }
}

(async () => {
  try {
    const face = new FontFace('Besley', 'url(/a/fonts/besley-800.woff2)', { weight: '800' });
    document.fonts.add(await face.load());
    const canvas = document.createElement('canvas');
    document.body.append(canvas);
    const shop = new Workshop(canvas, {
      mobile: false,
      base: '/a/',
      accent: '#8c2a21',
      plinth: '#e9e3d9',
      ink: '#26231f',
      font: 'Besley, Georgia, serif',
    });
    shop.setMark('Scribe & Shaving', 'Hebden Bridge');
    await shop.load('oak');
    const out: Record<string, string> = {};
    for (const s of window.shots) {
      const w = s.w ?? 1200,
        h = s.h ?? 900;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      shop.resize(w, h, 1);
      shop.setPiece(s.piece, s.options ?? {});
      await shop.setSpecies(s.species ?? 'oak', true);
      shop.setPaint(s.paint ?? null);
      shop.setFinish(s.finish ?? (s.paint ? 'painted' : 'oiled'));
      Object.assign(shop.look, { explode: s.explode ?? 0, joints: s.joints ?? 0, open: s.open ?? 0, slide: s.slide ?? 0 });
      shop.uniforms.paintMix.value = s.paint ? 1 : 0;
      shop.uniforms.joints.value = s.joints ?? 0;
      const frames = { piece: shop.bounds, whole: shop.whole, current: shop.current(), closeup: shop.closeup() ?? shop.bounds };
      const f = shop.fit(s.bounds ?? frames[s.frame ?? ((s.explode ?? 0) > 0 ? 'whole' : 'piece')], w, h, s.tilt, s.spin, s.share ?? 0.86);
      const goal = { ...f, spin: s.spin, tilt: s.tilt, visible: 1 };
      Object.assign(shop.pose, goal);
      for (let i = 0; i < 30; i++) shop.update(0.2, goal, 9);
      await shop.prepare();
      shop.render();
      out[s.name] = canvas.toDataURL('image/png');
    }
    window.stills = out;
  } catch (e) {
    window.stillsError = String((e as Error)?.stack || e);
  }
})();
