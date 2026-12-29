// The camera body: satin nickel plates over a leatherette-wrapped shell. It is a
// generic design with no maker's shape, name or number. The front plate carries
// the business name from the page.
import {
  CanvasTexture,
  Group,
  type Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
  type Object3D,
} from 'three';
import type { Materials } from './materials';
import { label, sheet } from './print';
import { circle, gear, knob, ring, roundedRect, sweep } from './shape';

export const MOUNT = { x: 0.55, y: -0.55, z: 2.02 };
const W = 13.4,
  D = 3.4;

export function createBody(m: Materials) {
  const root = new Group();
  const add = (
    g: BufferGeometry,
    material: Material,
    x = 0,
    y = 0,
    z = 0,
    parent: Object3D = root,
  ) => {
    const mesh = new Mesh(g, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const y = { axis: 'y' as const };
  const shell = roundedRect(W, D, 1.5, 16);

  // Shell, base plate, top plate, each with a dark shadow gap between them.
  // The wrap is cut away behind the mount, so the throat and sensor show.
  const wrap = m.leather.clone();
  wrap.onBeforeCompile = (shader, renderer) => {
    m.leather.onBeforeCompile(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'varying vec3 vCut;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = position;');
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {',
      `varying vec3 vCut;\nvoid main() {\nif (vCut.z > 0. && length(vCut.xy - vec2(${MOUNT.x.toFixed(3)}, ${MOUNT.y.toFixed(3)})) < 2.95) discard;`,
    );
  };
  wrap.customProgramCacheKey = () => 'wrap';
  add(
    sweep(
      shell,
      [
        [-0.03, -3.98],
        [-0.03, 2.62],
      ],
      { ...y, tile: 4.4 },
    ),
    wrap,
  );
  add(
    sweep(
      shell,
      [
        [-0.4, -4.55],
        [0.05, -4.55, 0.14],
        [0.05, -4.04, 0.04],
        [-0.3, -4.04],
      ],
      { ...y, cap: 'start' },
    ),
    m.nickel,
  );
  add(
    sweep(
      shell,
      [
        [-0.09, -4.06],
        [-0.09, -3.96],
      ],
      y,
    ),
    m.dull,
  );
  add(
    sweep(
      shell,
      [
        [-0.09, 2.6],
        [-0.09, 2.72],
      ],
      y,
    ),
    m.dull,
  );
  add(
    sweep(
      shell,
      [
        [-0.3, 2.69],
        [0.05, 2.69, 0.04],
        [0.05, 3.72, 0.26],
        [-0.9, 3.72],
      ],
      { ...y, cap: 'end', steps: 6 },
    ),
    m.nickel,
  );

  // Hand grip, wrapped in the same leatherette.
  const grip = roundedRect(2.7, 2.5, 1.05, 12);
  add(
    sweep(
      grip,
      [
        [-0.04, -3.98],
        [0, -3.98],
        [0, 1.95, 0.55],
        [-0.9, 2.2],
      ],
      { ...y, tile: 4.4, cap: 'end', steps: 6 },
    ),
    m.leather,
    -5.2,
    0,
    1.75,
  );
  add(
    sweep(
      grip,
      [
        [-0.4, -4.55],
        [0.06, -4.55, 0.14],
        [0.06, -4.04, 0.04],
        [-0.3, -4.04],
      ],
      { ...y, cap: 'start' },
    ),
    m.nickel,
    -5.2,
    0,
    1.75,
  );

  // Viewfinder bridge over the lens, with the name plate on its sloping front.
  const bridge = roundedRect(7.0, 3.1, 0.7, 12);
  const LEAN = 0.32;
  add(
    sweep(
      bridge,
      [
        [0, 3.6],
        [0, 3.72, 0.1],
        [-LEAN, 5.0, 0.24],
        [-1.3, 5.06],
      ],
      { ...y, cap: 'end', steps: 6 },
    ),
    m.nickel,
    MOUNT.x,
    0,
    0.12,
  );
  const plate = new Group();
  plate.position.set(MOUNT.x, 4.33, 0.12 + 1.55 - LEAN / 2 + 0.035);
  plate.rotation.x = -Math.atan2(LEAN, 1.28);
  root.add(plate);
  const PW = 5.7,
    PH = 0.86;
  const tag = roundedRect(PW, PH, 0.16, 6);
  add(
    sweep(
      tag,
      [
        [0.1, -0.12],
        [0.1, 0.035, 0.03],
        [0.02, 0.035],
        [0.02, 0.0],
      ],
      { steps: 2 },
    ),
    m.bright,
    0,
    0,
    0,
    plate,
  );
  add(
    sweep(
      tag,
      [
        [0.03, -0.1],
        [0.03, 0.004],
      ],
      { cap: 'end' },
    ),
    m.enamel,
    0,
    0,
    0,
    plate,
  );
  const nameSheet = sheet(1536, Math.round((1536 * PH) / PW));
  const nameMap = new CanvasTexture(nameSheet.canvas);
  nameMap.colorSpace = SRGBColorSpace;
  nameMap.anisotropy = 8;
  const nameMesh = add(
    new PlaneGeometry(PW, PH),
    new MeshStandardMaterial({
      map: nameMap,
      transparent: true,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    0,
    0,
    0.012,
    plate,
  );
  nameMesh.castShadow = false;
  // Text only. Long names take two lines, then shrink to fit.
  function name(value: string, font: string) {
    const { canvas, c } = nameSheet;
    const w = canvas.width,
      h = canvas.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#f1e8d6';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    let lines = [value];
    let size = 178;
    const wide = (s: number) => {
      c.font = font.replace('{}', String(s));
      return Math.max(...lines.map((l) => c.measureText(l).width));
    };
    if (wide(size) > w * 0.92 * 1.7) {
      const words = value.split(' ');
      let best = Infinity,
        cut = 1;
      for (let i = 1; i < words.length; i++) {
        const a = c.measureText(words.slice(0, i).join(' ')).width,
          b = c.measureText(words.slice(i).join(' ')).width;
        if (Math.max(a, b) < best) {
          best = Math.max(a, b);
          cut = i;
        }
      }
      if (words.length > 1) lines = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
      size = lines.length > 1 ? 104 : 178;
    }
    size = Math.min(size, (size * w * 0.92) / wide(size));
    c.font = font.replace('{}', String(size));
    const step = size * 1.05;
    const box = c.measureText('Hx');
    const mid = h / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent * 0) / 2;
    lines.forEach((l, i) => c.fillText(l, w / 2, mid + (i - (lines.length - 1) / 2) * step));
    nameMap.needsUpdate = true;
  }

  // Hot shoe on top of the bridge.
  const shoe = new Group();
  shoe.position.set(MOUNT.x, 5.05, 0.1);
  root.add(shoe);
  add(
    sweep(
      roundedRect(2.0, 1.9, 0.08, 3),
      [
        [0, 0],
        [0, 0.06, 0.02],
        [-0.2, 0.06],
      ],
      { ...y, cap: 'end', steps: 2 },
    ),
    m.black,
    0,
    0,
    0,
    shoe,
  );
  for (const s of [-1, 1]) {
    add(
      sweep(
        roundedRect(0.12, 1.9, 0.03, 2),
        [
          [0, 0],
          [0, 0.26, 0.03],
          [-0.04, 0.26],
        ],
        { ...y, cap: 'end', steps: 2 },
      ),
      m.nickel,
      s * 0.98,
      0,
      0,
      shoe,
    );
    add(
      sweep(
        roundedRect(0.32, 1.9, 0.03, 2),
        [
          [0, 0.19],
          [0, 0.26, 0.03],
          [-0.04, 0.26],
        ],
        { ...y, cap: 'both', steps: 2 },
      ),
      m.nickel,
      s * 0.86,
      0,
      0,
      shoe,
    );
  }

  // Dials. Knurled edges are cut into the metal, not painted on.
  const dial = (
    x: number,
    z: number,
    r: number,
    base: number,
    height: number,
    marks: string[],
    teeth: number,
  ) => {
    const g = new Group();
    g.position.set(x, base, z);
    root.add(g);
    add(
      sweep(
        circle(72),
        [
          [r + 0.1, 0],
          [r + 0.1, 0.1, 0.04],
          [r * 0.6, 0.1],
        ],
        { ...y, steps: 3 },
      ),
      m.black,
      0,
      0,
      0,
      g,
    );
    const top = new Group();
    g.add(top);
    add(
      sweep(
        gear(r, teeth, 0.06, 0.34, 0.26),
        [
          [-0.05, 0.12],
          [0, 0.12, 0.05],
          [0, height - 0.12, 0.06],
          [-0.1, height - 0.06],
        ],
        { ...y, steps: 2 },
      ),
      m.nickel,
      0,
      0,
      0,
      top,
    );
    add(
      sweep(
        circle(72),
        [
          [r - 0.09, height - 0.1],
          [r - 0.09, height, 0.05],
          [r * 0.45, height],
          [r * 0.4, height - 0.05],
          [0.02, height - 0.05],
        ],
        { ...y, steps: 3, cap: 'end' },
      ),
      m.nickel,
      0,
      0,
      0,
      top,
    );
    const face = label(
      r * 1.84,
      r * 1.84,
      (c, w, h) => {
        c.translate(w / 2, h / 2);
        c.fillStyle = '#1d1714';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        marks.forEach((t, i) => {
          c.save();
          c.rotate((i / marks.length) * Math.PI * 2);
          c.fillStyle = t === 'A' || t === '0' ? '#a3150d' : '#1d1714';
          c.font = `600 ${w * 0.094}px 'Familjen Grotesk', Arial, sans-serif`;
          c.fillText(t, 0, -h * 0.375);
          c.restore();
        });
      },
      220,
    );
    face.rotation.x = -Math.PI / 2;
    face.position.y = height + 0.004;
    top.add(face);
    return top;
  };
  dial(
    5.25,
    0.1,
    1.22,
    3.72,
    0.95,
    ['A', '1', '2', '4', '8', '15', '30', '60', '125', '250', '500', '1000'],
    96,
  );
  dial(-4.25, -0.62, 0.86, 3.72, 0.72, ['0', '+1', '+2', '+3', '–3', '–2', '–1'], 72);

  // Shutter button in its collar, on the grip side.
  const button = new Group();
  button.position.set(-5.35, 3.72, 0.72);
  root.add(button);
  add(
    sweep(
      gear(0.68, 48, 0.04, 0.34, 0.26),
      [
        [-0.05, 0],
        [0, 0.02, 0.03],
        [0, 0.26, 0.05],
        [-0.2, 0.3],
      ],
      { ...y, steps: 2 },
    ),
    m.nickel,
    0,
    0,
    0,
    button,
  );
  const press = add(
    sweep(
      circle(48),
      [
        [0.4, 0.1],
        [0.4, 0.44, 0.1],
        [0.22, 0.41],
        [0.02, 0.38],
      ],
      { ...y, cap: 'end', steps: 5 },
    ),
    m.red,
    0,
    0,
    0,
    button,
  );
  // Power lever.
  add(
    sweep(
      roundedRect(0.9, 0.22, 0.1, 5),
      [
        [0, 0.04],
        [0, 0.2, 0.05],
        [-0.06, 0.2],
      ],
      { ...y, cap: 'end', steps: 3 },
    ),
    m.black,
    -0.82,
    0,
    0.1,
    button,
  ).rotation.y = 0.35;

  // Lens mount: escutcheon, steel throat, contacts and the sensor behind it.
  const mount = new Group();
  mount.position.set(MOUNT.x, MOUNT.y, 0);
  root.add(mount);
  add(ring(1.5, 1.93, 3.0, 3.72, 3.62, 0.07), m.nickel, 0, 0, 0, mount);
  add(ring(1.6, MOUNT.z, 2.88, 3.2, 3.2, 0.04), m.bright, 0, 0, 0, mount);
  add(
    sweep(circle(), [
      [2.88, 1.61],
      [2.88, 1.3],
      [2.5, 1.2],
      [2.5, 0.35],
    ]),
    m.dull,
    0,
    0,
    0,
    mount,
  );
  add(
    sweep(circle(), [
      [2.5, 0.35],
      [0.01, 0.35],
    ]),
    m.dull,
    0,
    0,
    0,
    mount,
  );
  const sensor = add(
    new PlaneGeometry(3.6, 2.4),
    new MeshPhysicalMaterial({
      color: '#0d1512',
      roughness: 0.12,
      metalness: 0.4,
      iridescence: 1,
      iridescenceIOR: 1.9,
      iridescenceThicknessRange: [330, 330],
      envMapIntensity: 1.2,
    }),
    0,
    0,
    0.42,
    mount,
  );
  sensor.castShadow = false;
  add(
    sweep(
      roundedRect(3.72, 2.52, 0.05, 2),
      [
        [0.1, 0.36],
        [0.1, 0.44, 0.02],
        [0, 0.44],
        [0, 0.38],
      ],
      { steps: 2 },
    ),
    m.nickel,
    0,
    0,
    0,
    mount,
  );
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i - 3.5) * 0.085;
    add(
      knob(1.3, 1.62, 0.065, 0.02, circle(12)),
      m.brass,
      Math.cos(a) * 2.7,
      Math.sin(a) * 2.7,
      0,
      mount,
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (Math.PI / 2);
    add(
      knob(MOUNT.z - 0.02, MOUNT.z + 0.006, 0.085, 0.01, circle(16)),
      m.black,
      Math.cos(a) * 3.04,
      Math.sin(a) * 3.04,
      0,
      mount,
    );
  }
  // White index mark for lining up the lens.
  add(
    new SphereGeometry(0.1, 16, 10),
    new MeshStandardMaterial({ color: '#efe7d8', roughness: 0.4 }),
    Math.cos(0.5) * 3.45,
    Math.sin(0.5) * 3.45,
    1.88,
    mount,
  );

  // Lens release, a small lamp, and a capped socket on the front.
  add(knob(1.6, 1.98, 0.42, 0.1, circle(40)), m.nickel, 5.05, -2.3, 0);
  add(ring(1.6, 1.84, 0.4, 0.56, 0.56, 0.04, circle(40)), m.black, 5.05, -2.3, 0);
  add(ring(1.6, 1.8, 0.24, 0.36, 0.36, 0.03, circle(32)), m.nickel, 5.35, 1.6, 0);
  add(new SphereGeometry(0.25, 20, 12), m.glass('#ffcf9a', 1), 5.35, 1.6, 1.66).castShadow = false;
  add(
    sweep(circle(32), [
      [0.25, 1.68],
      [0.01, 1.68],
    ]),
    m.dull,
    5.35,
    1.6,
    0,
  );

  // Strap lugs.
  for (const s of [-1, 1]) {
    const post = add(knob(0, 0.3, 0.2, 0.05, circle(24)), m.bright, s * (W / 2 - 0.02), 2.0, 0);
    post.rotation.y = (s * Math.PI) / 2;
    const loop = add(new TorusGeometry(0.34, 0.06, 12, 40), m.bright, s * (W / 2 + 0.28), 1.76, 0);
    loop.rotation.set(0.25, 0, 0);
  }

  // Back: screen, eyepiece, thumb rest, buttons and a wheel.
  const back = new Group();
  back.rotation.y = Math.PI;
  root.add(back);
  const SX = -0.75,
    SY = -1.0,
    SW = 6.9,
    SH = 4.6;
  add(
    sweep(
      roundedRect(SW + 0.7, SH + 0.6, 0.3, 8),
      [
        [0, 1.55],
        [0, 1.95, 0.08],
        [-0.2, 1.95],
      ],
      { cap: 'end', steps: 3 },
    ),
    m.black,
    SX,
    SY,
    0,
    back,
  );
  add(
    sweep(
      roundedRect(SW + 0.3, SH + 0.26, 0.12, 6),
      [
        [0, 1.94],
        [0, 1.965],
      ],
      { cap: 'end' },
    ),
    m.enamel,
    SX,
    SY,
    0,
    back,
  );
  const eye = roundedRect(2.3, 1.5, 0.45, 10);
  add(
    sweep(
      eye,
      [
        [0.1, 1.3],
        [0.1, 1.95, 0.1],
        [-0.1, 2.1, 0.08],
        [-0.34, 1.9],
        [-0.4, 1.5],
      ],
      { steps: 4, tile: 1.6 },
    ),
    m.rubber,
    -MOUNT.x,
    4.1,
    0,
    back,
  );
  add(
    sweep(eye, [[-0.38, 1.52]].concat([[-0.6, 1.52]]) as [number, number][], { cap: 'end' }),
    m.enamel,
    -MOUNT.x,
    4.1,
    0,
    back,
  );
  add(
    sweep(
      roundedRect(2.0, 3.0, 0.7, 10),
      [
        [0, 1.6],
        [0, 1.98, 0.25],
        [-0.5, 2.0],
      ],
      { cap: 'end', steps: 5, tile: 4.4 },
    ),
    m.leather,
    5.2,
    1.0,
    0,
    back,
  );
  add(
    sweep(
      gear(0.86, 56, 0.05, 0.34, 0.26),
      [
        [-0.05, 1.6],
        [0, 1.6],
        [0, 1.94, 0.05],
        [-0.2, 1.94],
      ],
      { steps: 2 },
    ),
    m.nickel,
    5.05,
    -1.9,
    0,
    back,
  );
  add(knob(1.6, 1.98, 0.42, 0.08, circle(40)), m.black, 5.05, -1.9, 0, back);
  for (const [x, yy] of [
    [4.5, -3.3],
    [5.6, -3.3],
  ] as const)
    add(knob(1.6, 1.86, 0.24, 0.05, circle(28)), m.nickel, x, yy, 0, back);

  function dispose() {
    wrap.dispose();
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      const mat = o.material as MeshStandardMaterial;
      if (mat.transparent) {
        mat.map?.dispose();
        mat.dispose();
      }
    });
  }
  return {
    root,
    back,
    screen: { x: SX, y: SY, z: 1.972, w: SW, h: SH },
    press: (t: number) => (press.position.y = -0.16 * t),
    name,
    plate,
    dispose,
  };
}
