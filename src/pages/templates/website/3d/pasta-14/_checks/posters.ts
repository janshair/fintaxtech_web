// Dev-only: renders the static fallback posters from the live scene code.
// Bundled and run by posters.mjs; never shipped to visitors.
import { createBowlScene, type Pose } from '../_runtime/scene';
import { pastaDemo as c } from '../../../../../../content/pasta-demo';

const posterName = (name: string) =>
  'bowl-' + name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
(async () => {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const scene = await createBowlScene(canvas, { mobile: false, glaze: '#1e6b3c', band: '#c8321f' });
  const out: Record<string, string> = {};
  const shoot = (W: number, H: number, tilt: number, explode: number) => {
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    scene.resize(W, H, 1);
    const [bottom, top, half] = scene.extents(tilt, explode);
    const s = Math.min((H * 0.96) / (top - bottom), (W * 0.96) / (half * 2));
    const goal: Pose = { x: 0, y: -(s * (top + bottom)) / 2, scale: s, spin: 0.4, tilt, visible: 1 };
    Object.assign(scene.pose, goal);
    scene.look.explode = explode;
    scene.look.steam = explode ? 0 : 1;
    for (let i = 0; i < 60; i++) scene.update(0.05, goal, 9);
    scene.render();
    return canvas.toDataURL('image/png');
  };
  for (const bowl of c.menu) {
    scene.setRecipe(bowl.recipe, false);
    out[posterName(bowl.name)] = shoot(720, 640, 0.62, 0);
  }
  scene.setRecipe(c.menu[0].recipe, false);
  out['bowl-layers'] = shoot(720, 900, 0.38, 1);
  (window as unknown as { posters: Record<string, string> }).posters = out;
})();
