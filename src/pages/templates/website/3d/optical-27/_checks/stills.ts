// A bare page that exposes the scene to the capture scripts.
import { THEME } from '../../../../../../content/optical-demo';
import { createGlasses, type Glasses } from '../_runtime/scene';
import { frame, VIEWS, type ViewName } from '../_runtime/views';
declare global {
  interface Window {
    glasses: Glasses;
    ready: boolean;
    still: (pose: Partial<Glasses['pose']>, state: Partial<Glasses['state']>) => void;
    look: (
      view: ViewName,
      state: Partial<Glasses['state']>,
      pose?: Partial<Glasses['pose']>,
      change?: object,
    ) => void;
  }
}
await document.fonts.load('100px Gloock');
const g = (window.glasses = await createGlasses(document.querySelector('canvas')!, {
  assets: '/pub/',
  phone: false,
  font: 'Gloock',
  accent: THEME.accent,
}));
g.state.words = 'Small Print';
const first = { pose: { ...g.pose }, state: { ...g.state } };
window.still = (pose, state) => {
  Object.assign(g.pose, first.pose, pose);
  Object.assign(g.state, first.state, state);
  g.size(innerWidth, innerHeight, devicePixelRatio);
  g.render();
};
window.look = (view, state, pose = {}, change = {}) => {
  Object.assign(g.pose, first.pose, { letters: { ...first.pose.letters } }, pose);
  Object.assign(g.state, first.state, state);
  frame(g, { ...VIEWS[view], ...change }, innerWidth, innerHeight);
  g.size(innerWidth, innerHeight, devicePixelRatio);
  g.render();
};
window.still({}, {});
window.ready = true;
