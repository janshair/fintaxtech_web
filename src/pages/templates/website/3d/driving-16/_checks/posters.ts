// Dev-only: renders the still images used without WebGL or with reduced
// motion, from the live scene code. Bundled and run by posters.mjs; never
// shipped to visitors. The roof sign says "Lessons" so a still suits any ?name=.
import { createDrivingScene } from '../_runtime/scene';
import type { DemoId } from '../../../../../../content/driving-demo';

// The moment of each demo that explains it best, in seconds from its start.
const moments: Record<DemoId, number> = {
  moveoff: 5,
  roundabout: 10,
  speed: 3,
  mix: 6,
  pullover: 5,
  parallel: 10,
  bay: 7.5,
  hill: 5,
  stop: 5,
  junction: 5,
};

(async () => {
  await document.fonts.load('800 40px "Bricolage Grotesque"');
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const scene = await createDrivingScene(canvas, {
    mobile: false,
    accent: '#cf2e24',
    name: 'Lessons',
    font: '"Bricolage Grotesque", sans-serif',
    preserve: true,
  });
  const out: Record<string, string> = {};
  const shot = (W: number, H: number) => {
    scene.resize(W, H, 1);
    scene.update(0);
    const r = { x: 0, y: 0, w: W, h: H };
    for (let i = 0; i < 3; i++) scene.draw(r, 1, true);
    return canvas.toDataURL('image/png');
  };

  scene.setFrame('island', true);
  scene.setIdleTurn(false);
  scene.play(['lap'], { loop: true });
  scene.advance(2.2);
  out.hero = shot(1000, 800);

  for (const [id, t] of Object.entries(moments) as [DemoId, number][]) {
    scene.play([id], {});
    scene.advance(t);
    out['demo-' + id] = shot(900, 700);
  }

  scene.setFrame('cabin', true);
  for (const kind of ['manual', 'auto'] as const) {
    scene.setGearbox(kind, false);
    scene.setCabin(0, 1, 'controls');
    scene.advance(3);
    out['cabin-' + kind] = shot(900, 700);
  }
  scene.setGearbox('manual', false);
  scene.setCabin(1, 1, '');
  scene.advance(3);
  out.inside = shot(900, 900);

  (window as unknown as { posters: Record<string, string> }).posters = out;
})();
