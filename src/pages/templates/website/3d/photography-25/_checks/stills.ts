// Runs in the headless page that stills.mjs opens.
import { createCameraScene } from '../_runtime/scene';
import { ABOVE, along, APART, BACK_STILL, EDGE, FRONT, type View } from '../_runtime/views';
import type { LensId } from '../../../../../../content/photography-demo';

await document.fonts.load("100px 'Imbue'");
const scene = await createCameraScene(document.querySelector('canvas')!, {
  base: '/pub/',
  mobile: false,
});
// The plate stays blank: the page writes the business name on it.
scene.name('');
function set(v: View, state: Partial<typeof scene.state> = {}) {
  const { target, ...rest } = v;
  Object.assign(scene.view, rest);
  scene.view.target.set(...target);
  Object.assign(
    scene.state,
    { open: 1, zoom: 0, explode: 0, press: 0, away: 0, body: true, plinth: true },
    state,
  );
  scene.size(innerWidth, innerHeight, devicePixelRatio);
  scene.frameTo(
    { left: 0, top: 0, width: innerWidth, height: innerHeight },
    innerWidth,
    innerHeight,
  );
  scene.render();
}
const pc = (v: number, of: number) => +((v / of) * 100).toFixed(2);
Object.assign(window, {
  ready: true,
  scene,
  set,
  front(id: LensId) {
    scene.setLens(id);
    set(FRONT[id], { zoom: id === 'zoom' ? 1 : 0 });
    return scene.plateMatrix();
  },
  back() {
    scene.setLens('portrait');
    set(BACK_STILL);
    const [a, b] = scene.screenBox();
    return [
      pc(a[0], innerWidth),
      pc(a[1], innerHeight),
      pc(b[0] - a[0], innerWidth),
      pc(b[1] - a[1], innerHeight),
    ];
  },
  apart() {
    scene.setLens('portrait');
    const state = { explode: 1, open: 0.42, away: 1 };
    set({ ...APART, target: along(APART.yaw, (scene.lens().exploded - 0.5) / 2) }, state);
    return Object.fromEntries(
      scene.units.map((u) => {
        const p = scene.point(u, EDGE[u], ABOVE.includes(u) ? 1 : -1);
        return [u, [pc(p.x, innerWidth), pc(p.y, innerHeight)]];
      }),
    );
  },
});
