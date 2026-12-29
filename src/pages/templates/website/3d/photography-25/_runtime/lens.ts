// Four generic lenses, each turned from rings and ground elements, in six units
// that come apart along the axis: front element, focus ring, zoom or focus
// group, aperture, rear element, mount. z = 0 is the mount face on the body.
import { Group, Material, Mesh, type BufferGeometry, type Object3D } from 'three';
import { createIris } from './aperture';
import type { Glass, Materials } from './materials';
import { arc, strip, type Mark } from './print';
import { circle, element, gear, ring, sweep, type Corner } from './shape';

import type { LensId } from '../../../../../../content/photography-demo';
export type { LensId };
export type UnitId = 'front' | 'focus' | 'group' | 'iris' | 'rear' | 'mount';
export const unitIds: UnitId[] = ['mount', 'rear', 'iris', 'group', 'focus', 'front'];

export function createLens(id: LensId, m: Materials) {
  const root = new Group();
  const units = {} as Record<UnitId, Group>;
  for (const u of unitIds) root.add((units[u] = new Group()));
  const tints: Glass[] = [];
  const add = (unit: Object3D, g: BufferGeometry, material: Material, z = 0) => {
    const mesh = new Mesh(g, material);
    mesh.position.z = z;
    mesh.castShadow = mesh.receiveShadow = !(material as Glass).body;
    unit.add(mesh);
    return mesh;
  };
  // Ribbed rubber over a metal sleeve, in one or more bands.
  const grip = (
    unit: Object3D,
    bands: [number, number][],
    r: number,
    teeth: number,
    depth = 0.1,
  ) => {
    const g = gear(r, teeth, depth, 0.46, 0.16);
    for (const [a, b] of bands)
      add(
        unit,
        sweep(
          g,
          [
            [-0.16, a],
            [0, a, 0.05],
            [0, b, 0.05],
            [-0.16, b],
          ],
          { steps: 2, tile: 1.6 },
        ),
        m.rubber,
      );
    const a = bands[0][0],
      b = bands[bands.length - 1][1];
    add(
      unit,
      ring(a - 0.06, b + 0.06, r - 0.5, r - depth - 0.02, r - depth - 0.02, 0.03),
      m.rubber,
    );
    // Plain collars close the ends, so no bright metal glints between the ribs.
    add(unit, ring(a - 0.07, a + 0.03, r - 0.5, r + 0.012, r + 0.012, 0.03), m.rubber);
    add(unit, ring(b - 0.03, b + 0.05, r - 0.5, r + 0.012, r + 0.012, 0.03), m.rubber);
  };
  const knurl = (
    unit: Object3D,
    a: number,
    b: number,
    r: number,
    teeth: number,
    material = m.nickel,
  ) =>
    add(
      unit,
      sweep(
        gear(r, teeth, 0.035, 0.3, 0.26),
        [
          [-0.3, a],
          [0, a, 0.05],
          [0, b, 0.05],
          [-0.3, b],
        ],
        { steps: 2 },
      ),
      material,
    );
  // One element in its black cell, with a bright spanner ring.
  const cell = (
    unit: Object3D,
    z: number,
    r: number,
    shape: { edge: number; front: number; back: number },
    tint: string,
    order: number,
    outer = r + 0.3,
    strength = 1,
    swing = 0,
  ) => {
    add(unit, ring(z - 0.12, z + shape.edge + 0.12, r - 0.02, outer, outer, 0.04), m.black);
    add(
      unit,
      ring(z + shape.edge + 0.1, z + shape.edge + 0.17, r - 0.1, r + 0.1, r + 0.1, 0.02),
      m.dull,
    );
    const material = m.glass(tint, strength, swing);
    tints.push(material);
    const g = add(unit, element(r, shape.edge, shape.front, shape.back), material, z);
    g.renderOrder = order;
    return g;
  };
  // Lip, filter thread, engraved bevel and stepped baffle in front of the glass.
  const face = (
    unit: Object3D,
    lip: number,
    r: number,
    glass: number,
    deep: number,
    words: string,
  ) => {
    const w = r - 0.22,
      inner = glass + 0.06;
    const thread: Corner[] = [];
    for (let i = 0; i <= 9; i++) thread.push([w + (i % 2 ? 0.045 : 0), lip - 0.04 - i * 0.04]);
    add(unit, sweep(circle(), thread), m.black);
    const bevel = lip - 0.42;
    const wide = Math.min(0.62, w - inner);
    const cone: Corner[] = [
      [w, bevel],
      [w - wide, bevel - 0.16],
    ];
    add(unit, sweep(circle(), cone), m.black);
    const steps: Corner[] = [[w - wide, bevel - 0.16]];
    const n = Math.max(1, Math.round((w - wide - inner) / 0.16));
    for (let i = 1; i <= n; i++) {
      const o = w - wide - ((w - wide - inner) * i) / n,
        h = bevel - 0.16 - ((bevel - 0.16 - deep) * i) / n;
      steps.push([steps[steps.length - 1][0], h], [o, h]);
    }
    steps.push([inner, deep - 0.25]);
    add(unit, sweep(circle(), steps), m.dull);
    if (words) {
      const text = strip(
        circle(),
        cone.map(([o, h]) => [o - 0.004, h + 0.012]),
        [{ at: 0.75, text: words }],
        { width: 4096, height: 128, flip: true, size: 52 },
      );
      unit.add(text);
    }
  };
  const marks = (
    unit: Object3D,
    z0: number,
    z1: number,
    r: number,
    from: number,
    to: number,
    list: Mark[],
    size = 58,
  ) =>
    unit.add(
      strip(
        arc(from, to),
        [
          [r + 0.004, z0],
          [r + 0.004, z1],
        ],
        list,
        { size },
      ),
    );
  const spread = (list: string[], a = 0.06, b = 0.94): Mark[] =>
    list.map((text, i) => ({ text, at: a + ((b - a) * i) / (list.length - 1) }));

  // Bayonet and flange are the same on every lens, so any of them fits.
  const mount = units.mount;
  add(mount, ring(-0.5, 0.02, 2.2, 2.6, 2.6, 0.03), m.nickel);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3;
    add(
      mount,
      sweep(
        arc(a, a + 1),
        [
          [2.5, -0.5],
          [2.84, -0.5, 0.03],
          [2.84, -0.32, 0.03],
          [2.5, -0.32],
        ],
        { steps: 2 },
      ),
      m.bright,
    );
  }
  add(mount, ring(0, 0.2, 2.3, 3.12, 3.12, 0.04), m.bright);

  let iris: ReturnType<typeof createIris>;
  const diaphragm = (z: number, housing: number, shell: number) => {
    iris = createIris(housing, m.steel);
    iris.mesh.position.z = z;
    units.iris.add(iris.mesh);
    // Front mask with a chamfered lip, back plate, and the drum between them.
    const s = iris.shape;
    add(units.iris, ring(z + 0.16, z + 0.26, s.inner, shell, shell, 0.03), m.black);
    add(
      units.iris,
      sweep(circle(), [
        [s.inner + 0.16, z + 0.275],
        [s.inner, z + 0.16],
      ]),
      m.nickel,
    );
    add(units.iris, ring(z - 0.2, z - 0.12, s.inner, shell, shell, 0.03), m.black);
    add(units.iris, ring(z - 0.2, z + 0.26, housing + 0.04, shell, shell, 0.03), m.black);
  };
  let length = 0;
  let zoom = (_: number) => {};
  const { front, focus, group, rear } = units;

  if (id === 'portrait') {
    add(mount, ring(0.2, 1.2, 2.5, 3.2, 3.42, 0.07), m.black);
    cell(rear, 0.35, 1.9, { edge: 0.2, front: 0.32, back: 0.2 }, '#ff9d4a', 2, 2.35, 1, 0.5);
    diaphragm(1.95, 3.2, 3.3);
    add(units.iris, ring(1.26, 2.12, 3.3, 3.5, 3.5, 0.04), m.nickel);
    knurl(units.iris, 1.3, 1.62, 3.55, 168, m.black);
    marks(
      units.iris,
      1.7,
      2.08,
      3.5,
      0.75,
      2.6,
      spread(['1.4', '2', '2.8', '4', '5.6', '8', '11', '16']).map((k) => ({
        ...k,
        color: '#1a1512',
      })),
      62,
    );
    cell(group, 2.75, 2.45, { edge: 0.24, front: 0.42, back: -0.16 }, '#4fd08a', 3, 3.05, 1, -0.5);
    cell(group, 3.4, 2.7, { edge: 0.2, front: 0.36, back: -0.2 }, '#ff6ac4', 4, 3.05, 0.9, 1.2);
    grip(
      focus,
      [
        [2.28, 3.22],
        [3.32, 4.3],
      ],
      3.76,
      96,
      0.065,
    );
    add(front, ring(4.42, 4.86, 3.1, 3.72, 3.72, 0.05), m.black);
    marks(front, 4.46, 4.82, 3.72, 0.9, 2.3, spread(['0.8', '1', '1.5', '2', '3', '∞ m']), 58);
    add(front, ring(4.92, 5.06, 3.1, 3.82, 3.82, 0.03), m.nickel);
    add(front, ring(5.08, 6.0, 3.62, 3.86, 3.86, 0.08), m.black);
    cell(front, 4.4, 2.92, { edge: 0.22, front: 0.62, back: -0.3 }, '#8d9dff', 5, 3.4, 1, 0.25);
    face(front, 6.0, 3.86, 2.92, 4.7, 'PORTRAIT   85 mm   1 : 1.4');
    length = 6;
  } else if (id === 'zoom') {
    add(mount, ring(0.2, 1.3, 2.5, 3.15, 3.2, 0.07), m.black);
    cell(rear, 0.4, 1.7, { edge: 0.2, front: 0.26, back: 0.18 }, '#7fc6ff', 2, 2.2, 1, 0.4);
    diaphragm(2.1, 2.8, 2.9);
    add(units.iris, ring(1.36, 2.3, 2.9, 3.24, 3.24, 0.05), m.black);
    add(units.iris, ring(2.3, 2.44, 2.9, 3.3, 3.3, 0.03), m.nickel);
    cell(group, 2.9, 2.0, { edge: 0.2, front: 0.3, back: 0.22 }, '#ffb04f', 3, 2.5, 1, -0.4);
    cell(group, 4.4, 2.1, { edge: 0.18, front: -0.22, back: -0.22 }, '#5fdc9c', 4, 2.5, 1, 0.9);
    // Zoom ring behind, focus ring in front.
    grip(focus, [[2.56, 5.0]], 3.52, 56, 0.09);
    add(focus, ring(5.08, 5.6, 2.9, 3.36, 3.36, 0.05), m.black);
    marks(focus, 5.12, 5.56, 3.36, 0.8, 2.4, spread(['24', '35', '50', '70', '105']), 66);
    grip(focus, [[5.74, 6.7]], 3.46, 104, 0.055);
    add(focus, ring(6.78, 7.0, 2.86, 3.4, 3.4, 0.05), m.black);
    // The inner barrel slides out through the focus ring.
    const slide = new Group();
    front.add(slide);
    add(slide, ring(3.4, 7.3, 2.62, 2.84, 2.84, 0.04), m.black);
    for (const [z, t] of [
      [5.1, '70'],
      [4.0, '105'],
    ] as const)
      marks(
        slide,
        z,
        z + 0.4,
        2.84,
        1.2,
        1.95,
        [
          { at: 0.5, text: t },
          { at: 0.2, text: '|' },
        ],
        70,
      );
    add(slide, ring(7.12, 7.26, 2.6, 3.34, 3.34, 0.03), m.nickel);
    add(slide, ring(7.28, 8.2, 3.1, 3.38, 3.38, 0.08), m.black);
    cell(slide, 6.9, 2.5, { edge: 0.22, front: 0.46, back: -0.2 }, '#b07bff', 5, 2.62, 1, 0.2);
    face(slide, 8.2, 3.38, 2.5, 7.2, 'ZOOM   24–105 mm   1 : 4');
    zoom = (t) => {
      slide.position.z = t * 3.3;
      group.position.z = group.userData.apart + t * 1.0;
    };
    length = 8.2;
  } else if (id === 'macro') {
    add(mount, ring(0.2, 1.1, 2.5, 3.15, 3.3, 0.07), m.black);
    cell(rear, 0.35, 1.6, { edge: 0.18, front: 0.22, back: 0.16 }, '#5fdca0', 2, 2.2, 1, 0.4);
    diaphragm(1.75, 2.7, 2.8);
    add(units.iris, ring(1.16, 2.0, 2.8, 3.36, 3.36, 0.05), m.black);
    knurl(units.iris, 1.22, 1.9, 3.42, 110, m.black);
    // Focus-distance window: a curved pane over a scale that turns with focus.
    const shell: Corner[] = [
      [3.0, 2.06],
      [3.36, 2.06, 0.05],
      [3.36, 3.7, 0.05],
      [3.0, 3.7],
    ];
    const open = 0.46;
    add(
      focus,
      sweep(arc(Math.PI / 2 + open, Math.PI / 2 - open + Math.PI * 2, 96), shell, { steps: 2 }),
      m.black,
    );
    for (const [a, b] of [
      [2.06, 2.46],
      [3.3, 3.7],
    ])
      add(
        focus,
        sweep(
          arc(Math.PI / 2 - open, Math.PI / 2 + open, 24),
          [
            [3.0, a],
            [3.36, a, 0.04],
            [3.36, b, 0.04],
            [3.0, b],
          ],
          { steps: 2 },
        ),
        m.black,
      );
    add(focus, ring(2.2, 3.6, 2.9, 3.1, 3.1, 0.03), m.dull);
    const scale = new Group();
    focus.add(scale);
    scale.add(
      strip(
        arc(0.5, 2.7),
        [
          [3.11, 2.5],
          [3.11, 2.86],
        ],
        spread(['0.3', '0.35', '0.4', '0.5', '0.7', '1', '2', '∞']).map((k) => ({
          ...k,
          color: '#f1c35a',
        })),
        { size: 66 },
      ),
      strip(
        arc(0.5, 2.7),
        [
          [3.11, 2.92],
          [3.11, 3.28],
        ],
        spread(['1 : 1', '1 : 1.4', '1 : 2', '1 : 3', '1 : 5', 'm']),
        { size: 58 },
      ),
    );
    const pane = m.glass('#cfe6ff', 0.5);
    tints.push(pane);
    const window = add(
      focus,
      sweep(arc(Math.PI / 2 - open, Math.PI / 2 + open, 24), [
        [3.33, 2.44],
        [3.33, 3.32],
      ]),
      pane,
    );
    window.renderOrder = 4;
    cell(group, 2.7, 1.9, { edge: 0.22, front: 0.3, back: 0.2 }, '#ff8a5c', 3, 2.5, 1, -0.4);
    grip(
      focus,
      [
        [3.84, 5.1],
        [5.24, 6.5],
      ],
      3.5,
      96,
      0.06,
    );
    add(front, ring(6.6, 6.74, 2.8, 3.44, 3.44, 0.03), m.nickel);
    add(front, ring(6.76, 7.5, 3.1, 3.42, 3.42, 0.08), m.black);
    cell(front, 5.5, 1.62, { edge: 0.22, front: 0.3, back: -0.1 }, '#86a8ff', 5, 2.7, 1, 0.2);
    face(front, 7.5, 3.42, 1.62, 5.8, 'MACRO   100 mm   1 : 2.8');
    length = 7.5;
  } else {
    add(mount, ring(0.2, 1.0, 2.5, 3.2, 3.36, 0.07), m.black);
    cell(rear, 0.35, 1.7, { edge: 0.2, front: 0.24, back: 0.26 }, '#ffa04f', 2, 2.2, 1, 0.4);
    diaphragm(1.6, 2.5, 2.7);
    add(units.iris, ring(1.06, 1.86, 2.7, 3.42, 3.42, 0.05), m.black);
    cell(group, 2.2, 1.9, { edge: 0.22, front: 0.36, back: -0.2 }, '#5fdca0', 3, 2.6, 1, -0.5);
    grip(focus, [[1.98, 3.0]], 3.58, 96, 0.06);
    add(focus, ring(3.06, 3.4, 2.9, 3.46, 3.46, 0.05), m.black);
    marks(focus, 3.08, 3.38, 3.46, 0.9, 2.3, spread(['0.25', '0.3', '0.5', '1', '∞ m']), 58);
    add(front, ring(3.46, 3.6, 2.9, 3.56, 3.56, 0.03), m.nickel);
    // Petal hood: long top and bottom, cut away at the sides and corners.
    const hood = sweep(
      circle(288),
      [
        [3.36, 3.6],
        [3.6, 3.6, 0.04],
        [3.92, 5.6, 0.04],
        [3.8, 5.6, 0.03],
        [3.36, 3.7],
      ],
      { steps: 2 },
    );
    const p = hood.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const a = Math.abs(Math.atan2(y, x)); // 0 at the sides, π/2 top and bottom
      const up = Math.abs(Math.sin(a));
      const smooth = (t: number) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));
      const cut = 0.3 + 0.7 * smooth((up - 0.7) / 0.13) + 0.3 * smooth((0.5 - up) / 0.16);
      const t = Math.max(0, (z - 3.7) / 1.9);
      const nz = z > 3.7 ? 3.7 + t * 1.9 * cut : z;
      const r = Math.hypot(x, y),
        k = z > 3.7 ? (r - 0.32 * t * (1 - cut)) / r : 1;
      p.setXYZ(i, x * k, y * k, nz);
    }
    add(front, hood, m.black);
    add(front, ring(3.0, 3.7, 2.76, 3.36, 3.36, 0.05), m.black);
    cell(front, 2.9, 2.72, { edge: 0.2, front: 1.05, back: -0.4 }, '#9a86ff', 5, 2.8, 1, 0.2);
    add(
      front,
      sweep(circle(), [
        [3.36, 3.72],
        [2.74, 3.4],
      ]),
      m.black,
    );
    front.add(
      strip(
        circle(),
        [
          [3.34, 3.725],
          [2.92, 3.51],
        ],
        [{ at: 0.75, text: 'WIDE   16 mm   1 : 2.8' }],
        { width: 4096, height: 128, flip: true, size: 54 },
      ),
    );
    length = 4.1;
  }

  // Exploded positions: each unit clears the one behind it by an even gap.
  const extents: Record<LensId, Record<UnitId, [number, number]>> = {
    portrait: {
      mount: [-0.5, 1.2],
      rear: [0.1, 0.95],
      iris: [1.26, 2.24],
      group: [2.5, 4.0],
      focus: [2.2, 4.4],
      front: [4.1, 6.0],
    },
    zoom: {
      mount: [-0.5, 1.3],
      rear: [0.1, 0.95],
      iris: [1.36, 2.44],
      group: [2.7, 4.8],
      focus: [2.5, 7.0],
      front: [3.4, 8.2],
    },
    macro: {
      mount: [-0.5, 1.1],
      rear: [0.1, 0.9],
      iris: [1.16, 2.02],
      group: [2.4, 3.3],
      focus: [2.06, 6.56],
      front: [5.3, 7.5],
    },
    wide: {
      mount: [-0.5, 1.0],
      rear: [0.1, 0.9],
      iris: [1.06, 1.88],
      group: [1.9, 2.8],
      focus: [1.92, 3.4],
      front: [2.5, 5.6],
    },
  };
  const apart = {} as Record<UnitId, number>;
  let edge = extents[id].mount[1];
  const gap = 2.2;
  apart.mount = 0;
  for (const u of unitIds.slice(1)) {
    const [a, b] = extents[id][u];
    apart[u] = edge + gap - a;
    edge = b + apart[u];
  }
  let zoomed = 0;
  function explode(t: number) {
    unitIds.forEach((u) => {
      units[u].userData.apart = apart[u] * t;
      units[u].position.z = apart[u] * t;
    });
    // Out of the barrel the glass is lit from all sides, so it reads as glass.
    tints.forEach((g) => {
      g.body.value = Math.max(0.02, Math.min(1, t * 1.6));
      g.envMapIntensity = 1.15 - 0.7 * Math.min(1, t * 1.6);
    });
    zoom(zoomed);
  }
  explode(0);
  return {
    id,
    root,
    units,
    length,
    apart,
    extents: extents[id],
    exploded: edge,
    open: (t: number) => iris.open(t),
    zoom: (t: number) => zoom((zoomed = t)),
    explode,
    dispose() {
      root.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        const mat = o.material as Glass;
        if (mat.body || mat.transparent) {
          mat.map?.dispose();
          mat.dispose();
        }
      });
      for (const g of tints) m.glasses.splice(m.glasses.indexOf(g), 1);
    },
  };
}
