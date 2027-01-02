// A bare page that exposes the scene to the capture scripts.
import { createJointScene } from '../_runtime/scene';
import { JOINTS, type JointId } from '../_runtime/joints';
await document.fonts.load('800 100px Sansita');
const j = await createJointScene(document.querySelector('canvas')!, {
  assets: '/pub/',
  phone: false,
  font: 'Sansita',
  stand: '#3a1631',
  letters: '#f8f1ea',
});
const first = { ...j.state };
async function pose(id: JointId, state: { apart?: number }, view = {}, name = 'Give & Take') {
  if (j.loaded() !== id) await j.show(id);
  const { box, open, rest, disc } = JOINTS[id];
  const [w, h, y, x] = state.apart ? open : box;
  j.name(name);
  Object.assign(j.state, first, { bend: rest, disc: disc ?? 1, lit: [] }, state);
  Object.assign(j.view, { w, h, y, x, tilt: 8 }, view);
  j.size(innerWidth, innerHeight, devicePixelRatio);
  j.render();
}
await pose('knee', {});
Object.assign(window, { pose, joint: j, ready: true });
