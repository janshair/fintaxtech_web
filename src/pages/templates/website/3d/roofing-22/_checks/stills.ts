// Runs in the headless page that stills.mjs opens.
import { AREA_AT, createRoofScene, FAULT_AT, type Area, type Fault } from '../_runtime/scene';
import { VIEWS, type Still, type View } from '../_runtime/views';

type Shot = Still & {
  look?: Partial<View>;
  cross?: Area;
  frames?: number;
  settle?: number;
  line?: string;
};
declare global {
  interface Window {
    boot: () => Promise<void>;
    shoot: (shot: Shot) => Promise<unknown>;
  }
}
const { scene } = await (async () => {
  await document.fonts.load('70px "Dela Gothic One"');
  const scene = await createRoofScene(document.querySelector('canvas')!, {
    base: '/pub/',
    mobile: location.search.includes('mobile'),
  });
  scene.resize(innerWidth, innerHeight, devicePixelRatio);
  scene.setName(new URLSearchParams(location.search).get('name') ?? 'Tingle & Batten');
  return { scene };
})();
window.shoot = async (shot) => {
  const v = { ...VIEWS[shot.view], ...shot.look };
  Object.assign(scene.view, { yaw: v.yaw, pitch: v.pitch, distance: v.distance });
  scene.view.target.set(...v.target);
  await scene.setKind(shot.kind);
  scene.setWeather(shot.weather, true);
  scene.setWindow(!!shot.window);
  if (shot.line) scene.setName('Tingle & Batten', shot.line);
  for (const id of ['slip', 'gutter', 'flashing', 'moss'] as Fault[])
    scene.setFault(id, !!shot.faults?.includes(id), true);
  scene.state.explode = shot.explode ?? 0;
  scene.setCross(shot.cross ? AREA_AT[shot.cross](shot.kind) : null);
  scene.frameTo(
    { left: 0, top: 0, width: innerWidth, height: innerHeight },
    innerWidth,
    innerHeight,
  );
  for (let i = 0; i < (shot.frames ?? 150); i++) scene.update(1 / 60);
  // Catch a fix part way through.
  if (shot.settle !== undefined) {
    for (const id of shot.faults ?? []) scene.setFault(id, false);
    for (let i = 0; i < shot.settle * 60; i++) scene.update(1 / 60);
  }
  scene.render();
  const at = (p: [number, number, number]) => {
    const q = scene.point(p);
    return [+((q.x + 1) / 2).toFixed(4), +((1 - q.y) / 2).toFixed(4)];
  };
  const areas = Object.fromEntries(
    (Object.keys(AREA_AT) as Area[]).map((a) => [a, at(AREA_AT[a](shot.kind).p)]),
  );
  const faults = Object.fromEntries(
    (Object.keys(FAULT_AT) as Fault[]).map((a) => [a, at(FAULT_AT[a](shot.kind))]),
  );
  const { triangles, calls } = scene.info().render;
  return { areas, faults, triangles, calls, textures: scene.info().memory.textures };
};
// Taking a roof from one covering to another, stopped part way.
Object.assign(window, {
  async wave(from: 'slate' | 'tile', to: 'slate' | 'tile', seconds: number) {
    await window.shoot({ kind: from, view: 'whole', weather: 'sun' });
    const done = scene.setKind(to, true);
    await new Promise((r) => setTimeout(r, 1500));
    for (let i = 0; i < seconds * 60; i++) scene.update(1 / 60);
    scene.render();
    if (seconds > 2) await done;
    return scene.info().memory;
  },
  scene,
  ready: true,
});
