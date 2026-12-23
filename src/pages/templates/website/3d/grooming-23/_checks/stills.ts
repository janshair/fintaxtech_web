// Runs in the headless page that stills.mjs opens.
import { createDogScene, REST } from '../_runtime/scene';
import { buildDog } from '../_runtime/dog';
import { clumpVolume, strandVolume } from '../_runtime/volumes';
import { FIT, VIEWS, type Still, type View } from '../_runtime/views';

type Shot = Still & { at?: Partial<View>; tilt?: number; bandana?: string; wait?: number };
await document.fonts.load('800 80px "Sour Gummy"');
const query = new URLSearchParams(location.search);
const scene = await createDogScene(document.querySelector('canvas')!, {
  workshop: {
    dog: async (size, cell) => buildDog(size, cell),
    noise: async () => ({ strands: strandVolume(), clumps: clumpVolume() }),
  },
  base: '/pub/',
  mobile: query.has('mobile'),
  bandana: '#c2301f',
  mat: '#a4dcc6',
  displayFont: '"Sour Gummy"',
});
scene.resize(innerWidth, innerHeight, devicePixelRatio);
Object.assign(window, {
  scene,
  ready: true,
  async shoot(shot: Shot) {
    const v = { ...VIEWS[shot.view], ...shot.at };
    const fit = FIT[shot.size ?? 'medium'];
    await scene.setSize(shot.size ?? 'medium', true);
    scene.setCoat(shot.coat ?? 'double', shot.knots ?? 1, true);
    scene.setColour(shot.colour ?? 'oat', true);
    scene.setWear(shot.wear ?? 'bandana');
    scene.setBandana(shot.bandana ?? '#c2301f');
    scene.setWords(shot.words ?? '');
    scene.setFocus(shot.focus ?? '');
    Object.assign(scene.drive, REST, shot.drive);
    Object.assign(scene.goal, { yaw: v.yaw, pitch: v.pitch, distance: v.distance * fit.back });
    scene.goal.target.set(v.target[0], v.target[1] + fit.up, v.target[2]);
    scene.mood.look = v.look;
    scene.mood.tiltGoal = shot.tilt ?? 0;
    scene.mood.blink = 1e9;
    for (let i = 0; i < 160; i++) scene.update(1 / 60);
    scene.render();
    return scene.info();
  },
});
