// Dev-only: renders the static fallback posters from the live scene code.
// Bundled and run by posters.mjs; never shipped to visitors. Screens show a
// neutral mark instead of the business name, so posters suit any ?name=.
import { createRepairScene, type Pose } from '../_runtime/scene';
import { devices } from '../../../../../../content/repairs-demo';

(async () => {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const scene = await createRepairScene(canvas, { mobile: false, accent: '#2b4dff' });
  const out: Record<string, string> = {};
  const shoot = (W: number, H: number, explode: number, spin: number, tilt: number) => {
    scene.resize(W, H, 1);
    scene.look.explode = explode;
    scene.look.lid = 1;
    const [fw, fh] = scene.fit(explode);
    const goal: Pose = { x: 0, y: 0, scale: Math.min(H / fh, W / fw) * 0.92, spin, tilt, visible: 1 };
    Object.assign(scene.pose, goal);
    for (let i = 0; i < 90; i++) scene.update(0.05, goal, 9);
    return scene.snapshot(W, H);
  };
  for (const d of devices) {
    scene.setDevice(d.id, true);
    scene.setNeutral(true);
    scene.setFault('');
    scene.setFixed(false);
    out['device-' + d.id] = shoot(800, 800, 0, 0.32, 0.1);
    out['layers-' + d.id] = shoot(720, 900, 1, 0, 0);
  }
  (window as unknown as { posters: Record<string, string> }).posters = out;
})();
