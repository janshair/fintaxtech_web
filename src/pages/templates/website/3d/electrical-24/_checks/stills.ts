// Runs in the headless page that stills.mjs opens.
import { createBoardScene, type BoardScene } from '../_runtime/scene';
import { circuits, type CircuitId } from '../_runtime/circuits';
import { distanceFor, REST, STILLS, VIEWS, type StillName, type View } from '../_runtime/views';

type Shot = {
  view?: { yaw?: number; pitch?: number; distance?: number; target?: [number, number, number] };
  state?: Partial<BoardScene['goal']>;
  off?: CircuitId[];
};
await Promise.all(
  ['"Special Gothic Condensed One"', '"Patrick Hand"', '"Reddit Sans"'].map((f) =>
    document.fonts.load(`100px ${f}`),
  ),
);
const scene = await createBoardScene(document.querySelector('canvas')!, {
  base: '/pub/',
  mobile: location.search.includes('mobile'),
  wall: '#0f5a43',
});
scene.resize(innerWidth, innerHeight, devicePixelRatio);
scene.frameTo({ left: 0, top: 0, width: innerWidth, height: innerHeight });
Object.assign(window, {
  shoot({ view = {}, state = {}, off = [] }: Shot) {
    const { target = [0, 0, 0.3], ...rest } = view;
    Object.assign(scene.view, { yaw: -0.42, pitch: 0.12, distance: 21 }, rest);
    scene.view.target.set(...target);
    Object.assign(scene.goal, REST, state);
    for (const { id } of circuits) scene.setCircuit(id, !off.includes(id), true);
    scene.setTripped(off[0] ?? null);
    scene.resize(innerWidth, innerHeight, devicePixelRatio);
    scene.frameTo({ left: 0, top: 0, width: innerWidth, height: innerHeight });
    scene.update(1 / 60, true);
    scene.render();
    const { triangles, calls } = scene.renderer.info.render;
    return { triangles, calls };
  },
  stillNames: Object.keys(STILLS),
  // One of the page's own pictures, framed the way the live page frames it.
  poster(name: StillName) {
    const { view, size, ...rest } = STILLS[name] as {
      view: keyof typeof VIEWS;
      size: [number, number];
      pose?: Partial<BoardScene['goal']>;
      off?: CircuitId[];
    };
    const v: View = VIEWS[view];
    const off = rest.off ?? [];
    Object.assign(scene.view, {
      yaw: v.yaw,
      pitch: v.pitch,
      distance: distanceFor(v, size[0] / size[1]),
    });
    scene.view.target.set(...v.target);
    Object.assign(scene.goal, REST, rest.pose);
    for (const { id } of circuits) scene.setCircuit(id, !off.includes(id), true);
    scene.setTripped(off[0] ?? null);
    scene.resize(innerWidth, innerHeight, devicePixelRatio);
    scene.frameTo({ left: 0, top: 0, width: innerWidth, height: innerHeight });
    scene.update(1 / 60, true);
    scene.update(1 / 60, true);
    scene.render();
    const at = scene.at('kitchen');
    return { size, points: { kitchen: [at.x / innerWidth, at.y / innerHeight] } };
  },
  scene,
  ready: true,
});
