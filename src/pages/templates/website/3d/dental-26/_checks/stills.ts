// A bare page that exposes the scene to stills.mjs.
import { createToothScene, type ToothScene } from '../_runtime/scene';
declare global {
  interface Window {
    tooth: ToothScene;
    ready: boolean;
    shot: (view: Partial<ToothScene['view']>, state: Partial<ToothScene['state']>) => void;
  }
}
const canvas = document.querySelector('canvas')!;
window.tooth = await createToothScene(canvas, { assets: '/pub/', phone: false, accent: '#2536a8' });
const first = { view: { ...window.tooth.view }, state: { ...window.tooth.state } };
window.shot = (view, state) => {
  Object.assign(window.tooth.view, first.view, view);
  Object.assign(window.tooth.state, first.state, state);
  window.tooth.size(innerWidth, innerHeight, devicePixelRatio);
  window.tooth.render();
};
window.shot({}, {});
window.ready = true;
