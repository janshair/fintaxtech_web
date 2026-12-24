// The board that came with the house: a grey steel box on a timber backboard,
// rewirable fuse carriers with coloured spots, and handwritten tape.
import {
  BufferGeometry,
  CylinderGeometry,
  Group,
  Material,
  Mesh,
  type MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  Object3D,
  Texture,
  Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { cableGeometry, join, plate, ring } from './parts';
import { type createPrints, HAND, words } from './prints';

type Kit = {
  make: (c: string, o?: MeshStandardMaterialParameters & { room?: number }) => MeshStandardMaterial;
  moulded: (c: string, roughness: number, room?: number, relief?: number) => MeshStandardMaterial;
  packed: (m: MeshStandardMaterial) => MeshStandardMaterial;
  add: (p: Object3D, g: BufferGeometry, m: Material, x?: number, y?: number, z?: number) => Mesh;
  group: (p: Object3D, x?: number, y?: number, z?: number) => Group;
  prints: ReturnType<typeof createPrints>;
  print: (
    p: Object3D,
    at: [number, number, number],
    g: ReturnType<ReturnType<typeof createPrints>['print']>,
  ) => Mesh;
  woodMap: Texture;
  woodN: Texture;
  chips: Texture;
  top: number;
};
// Rewirable carriers were colour coded by rating.
const carriers = [
  { spot: '#e9e6da', amps: '5', tape: 'lights' },
  { spot: '#e9e6da', amps: '5', tape: 'lights up' },
  { spot: '#c22d22', amps: '30', tape: 'sockets' },
  { spot: '#c22d22', amps: '30', tape: 'kitchen?' },
  { spot: '#2f62a8', amps: '15', tape: 'heater' },
  { spot: '#c22d22', amps: '30', tape: 'cooker' },
];
export function createOldBoard({
  make,
  packed,
  moulded,
  add,
  group,
  prints,
  print,
  woodMap,
  woodN,
  chips,
  top,
}: Kit) {
  const old = new Group();
  const timber = packed(
    make('#7c4a2c', {
      roughness: 0.55,
      map: woodMap,
      normalMap: woodN,
      normalScale: new Vector2(0.7, 0.7),
      room: 0.6,
    }),
  );
  // Hammered grey paint, with bare steel showing where it has chipped.
  const paint = make('#76817f', { roughness: 0.42, metalness: 0.1, room: 0.62 });
  paint.onBeforeCompile = (s) => {
    s.uniforms.uChips = { value: chips };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vAt; uniform sampler2D uChips;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float chip = 1. - texture2D(uChips, vAt.xy * .23 + vAt.z * .31 + .13).r;
        float worn = smoothstep(.35, .7, chip) * .55;
        float grime = texture2D(uChips, vAt.yx * .05 + .4).r;
        diffuseColor.rgb = mix(diffuseColor.rgb * (.82 + .2 * grime), vec3(.13,.135,.13), worn);`,
      );
  };
  const bakelite = moulded('#3a1d14', 0.3, 0.95, 0.06);
  const cream = moulded('#e2d8bd', 0.36, 0.85, 0.08);
  const brass = make('#a98544', { roughness: 0.42, metalness: 1, room: 0.8 });
  const dark = make('#161b1c', { roughness: 0.8, room: 0.3 });
  const steel = make('#9da3a2', { roughness: 0.4, metalness: 1, room: 0.7 });

  const backing = group(old);
  const board = add(backing, new RoundedBoxGeometry(5.1, 3.5, 0.2, 2, 0.03), timber, 0, -0.05, 0.1);
  {
    const p = board.geometry.attributes.position,
      uv = board.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 1.3, p.getY(i) * 1.3 + p.getZ(i));
  }
  for (const x of [-2.35, 2.35])
    for (const y of [-1.55, 1.45]) {
      const s = add(backing, new CylinderGeometry(0.07, 0.08, 0.04, 18), brass, x, y, 0.21);
      s.rotation.x = Math.PI / 2;
    }
  const box = group(old, 0.05, -0.05, 0.2);
  const pulled: Group[] = [];
  const [w, h, d] = [4.4, 2.35, 0.86];
  const windowAt = { w: 2.98, h: 1.12, r: 0.05, x: 0.55, y: 0.06 };
  add(box, ring(w, h, 0.18, 0.07, d, 0.02), paint);
  add(box, plate(w, h, 0.13, 0.1, 0.05, [windowAt], 5), paint, 0, 0, d - 0.04);
  add(box, plate(w - 0.1, h - 0.1, 0.1, 0.04, 0.005), dark, 0, 0, 0.02);
  add(
    box,
    new RoundedBoxGeometry(windowAt.w + 0.1, windowAt.h + 0.1, 0.3, 2, 0.02),
    bakelite,
    windowAt.x,
    windowAt.y,
    0.55,
  );

  // Fuse carriers: push-in blocks with a finger grip and a coloured spot.
  const wide = windowAt.w / carriers.length;
  const block = join([
    new RoundedBoxGeometry(wide - 0.05, 0.92, 0.24, 4, 0.045).translate(0, 0, 0.02),
    new RoundedBoxGeometry(wide - 0.17, 0.4, 0.34, 5, 0.075).translate(0, -0.05, 0.17),
  ]);
  carriers.forEach((c, i) => {
    const holder = group(
      box,
      windowAt.x + (i - (carriers.length - 1) / 2) * wide,
      windowAt.y,
      0.86,
    );
    pulled.push(holder);
    const at = group(holder);
    // Years of being pulled out have left them sitting slightly crooked.
    at.rotation.z = [0.012, -0.02, 0.008, 0.03, -0.012, 0.004][i];
    at.position.z += [0, 0.02, 0, 0.05, 0.01, 0][i];
    add(at, block, i === 3 ? bakelite : cream);
    const spot = add(
      at,
      new CylinderGeometry(0.075, 0.075, 0.02, 24),
      moulded(c.spot, 0.35),
      0,
      0.31,
      0.145,
    );
    spot.rotation.x = Math.PI / 2;
    print(
      at,
      [0, -0.36, 0.143],
      prints.print(0.3, 0.12, 300, (g, pw, ph) =>
        words(g, c.amps + ' AMP', pw / 2, ph / 2, 0.095, i === 3 ? '#d9c8a4' : '#5b5140'),
      ),
    );
  });
  // Tape labels, in whoever's handwriting it was.
  const tape = prints.print(windowAt.w, 0.3, 330, (g, pw, ph) => {
    g.fillStyle = '#ddd0a2';
    g.beginPath();
    g.moveTo(0, 0.03);
    g.lineTo(pw, 0);
    g.lineTo(pw - 0.02, ph - 0.03);
    g.lineTo(0.02, ph);
    g.fill();
    carriers.forEach((c, i) =>
      words(
        g,
        c.tape,
        (i + 0.5) * wide,
        ph / 2 + [0.01, -0.01, 0.02, 0, 0.01, -0.01][i],
        0.165,
        '#33425a',
        { font: HAND, max: wide - 0.05 },
      ),
    );
  });
  const strip = print(box, [windowAt.x, windowAt.y - 0.81, d + 0.062], tape);
  strip.rotation.z = -0.008;

  // The big main switch.
  const sx = -1.55;
  add(box, plate(0.86, 1.3, 0.06, 0.16, 0.05, [], 4), bakelite, sx, windowAt.y, d + 0.03);
  const plateZ = d + 0.19;
  const dolly = group(box, sx, windowAt.y, plateZ);
  add(dolly, new CylinderGeometry(0.17, 0.17, 0.5, 28).rotateZ(Math.PI / 2), bakelite);
  add(
    dolly,
    new RoundedBoxGeometry(0.34, 0.5, 0.17, 5, 0.075),
    moulded('#8d1f17', 0.32, 0.95, 0.05),
    0,
    0.2,
    0.16,
  ).rotation.x = -0.75;
  print(
    box,
    [sx, windowAt.y + 0.5, plateZ + 0.002],
    prints.print(0.7, 0.14, 300, (g, pw, ph) => words(g, 'ON', pw / 2, ph / 2, 0.15, '#d9c8a4')),
  );
  print(
    box,
    [sx, windowAt.y - 0.46, plateZ + 0.002],
    prints.print(0.7, 0.24, 300, (g, pw) => {
      words(g, 'OFF', pw / 2, 0.07, 0.15, '#d9c8a4');
      words(g, 'MAIN SWITCH', pw / 2, 0.19, 0.08, '#d9c8a4');
    }),
  );
  // Two slotted screws and a lead seal.
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) {
    const s = add(
      box,
      new CylinderGeometry(0.075, 0.085, 0.05, 20),
      steel,
      x,
      -h / 2 + 0.18,
      d + 0.07,
    );
    s.rotation.x = Math.PI / 2;
  }
  // Red and black, the way it used to be.
  const red = make('#8f2a22', { roughness: 0.55, room: 0.7 }),
    black = make('#1d2021', { roughness: 0.55, room: 0.7 });
  const supply = group(old);
  for (const [x, m, bend] of [
    [-1.72, red, 0.05],
    [-1.44, black, -0.03],
  ] as const)
    add(
      supply,
      cableGeometry(
        [
          [x, top, 0.12],
          [x + bend, 2, 0.12],
          [x, 1.75, 0.45],
          [x, 1.05, 0.6],
        ],
        0.09,
        0.3,
        14,
      ),
      m,
    );
  const conduits = group(old);
  const conduit = make('#6d7573', { roughness: 0.5, metalness: 0.4, room: 0.8 });
  add(
    conduits,
    join(
      [-1.58, 0.55].map((x) =>
        new RoundedBoxGeometry(x < 0 ? 0.6 : 3.05, 0.12, 0.5, 2, 0.03).translate(x, 1.17, 0.55),
      ),
    ),
    conduit,
  );
  // Taking it out, 0 to 1: each carrier is pulled, then the box and its cables
  // come away, then the backboard. Every piece comes forward, drops and is gone.
  const home = new Map(
    [...pulled, box, supply, conduits, backing].map((g) => [g, g.position.clone()]),
  );
  const remove = (g: Group, t: number) => {
    const u = Math.min(1, Math.max(0, t));
    const from = home.get(g)!;
    const out = 1 - (1 - Math.min(1, u * 1.7)) ** 3,
      fall = Math.max(0, (u - 0.42) / 0.58);
    g.position.set(from.x, from.y - fall * fall * 2.6, from.z + out * 1.5);
    g.rotation.x = fall * 0.7;
    g.scale.setScalar(Math.max(0.001, 1 - fall * fall));
    g.visible = u < 1;
  };
  function pose(t: number) {
    old.visible = t < 1;
    if (!old.visible) return;
    pulled.forEach((g, i) => remove(g, (t - i * 0.07) / 0.3));
    remove(box, (t - 0.5) / 0.36);
    remove(conduits, (t - 0.46) / 0.34);
    remove(supply, (t - 0.58) / 0.34);
    remove(backing, (t - 0.68) / 0.32);
  }
  return { group: old, pose };
}
