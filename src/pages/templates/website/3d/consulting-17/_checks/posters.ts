// Dev-only: renders the static fallback posters from the live scene code.
// Bundled and run by posters.mjs; never shipped to visitors.
import {
  createBlocksScene,
  explodedLayout,
  piles,
  SHAPES,
  stackLayout,
  type Layout,
  type Pose,
  type Shape,
} from '../_runtime/scene';
import { areas } from '../../../../../../content/consulting-demo';

const colour = (shape: string) => areas.find((a) => a.shape === shape)!.colour;
const TILT = 0.3;
const make = (poses: Record<Shape, Pose>) =>
  Object.fromEntries(SHAPES.map((s) => [s, { pose: poses[s] }])) as Layout;

(async () => {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const scene = await createBlocksScene(canvas, {
    mobile: false,
    paper: '#f1eadc',
    colours: Object.fromEntries(SHAPES.map((s) => [s, colour(s)])) as Record<Shape, string>,
  });
  const out: Record<string, string> = {};
  // Same fit as the controller, so the poster and the live blocks line up.
  const shot = (name: string, poses: Record<Shape, Pose>, w: number, h: number, spin: number, fit: number, symmetric = false) => {
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    scene.resize(w, h, 1);
    const layout = make(poses);
    scene.setLayout(layout, 0, true);
    const f = scene.fit(poses, w, h, TILT, spin, fit, symmetric);
    const target = { x: f.x, y: f.y, scale: f.scale, spin, tilt: TILT, visible: 1 };
    Object.assign(scene.pose, target);
    for (let i = 0; i < 30; i++) scene.update(0.5, target, 9);
    scene.render();
    out[name] = canvas.toDataURL('image/png');
  };
  shot('pile', piles.hero, 1200, 900, 0, 0.96);
  shot('stack', stackLayout(), 900, 1200, -0.3, 0.94);
  const open = explodedLayout(1);
  shot('layers', open, 900, 1200, -0.35, 0.9);
  (window as unknown as { posters: Record<string, string> }).posters = out;
})();
