// Spudger & Co: five generic devices, built entirely in code. No models or
// textures are downloaded. Reflections come from three.js's own RoomEnvironment
// (a procedural studio "softbox" room), so no HDRI file is needed either.
//
// The camera is a narrow perspective camera set so that the z = 0 plane maps
// one unit to one CSS pixel. The page places the device over any HTML box by
// passing that box's centre (from the middle of the viewport) and a scale.
import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Texture,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { DeviceId, FaultKind } from '../../../../../../content/repairs-demo';
import { drawCracks, drawScreen, WARM, type ScreenIcon, type ScreenShape, type ScreenState } from './screen';

export type Pose = { x: number; y: number; scale: number; spin: number; tilt: number; visible: number };
export type Look = {
  // 0 assembled, 1 fully apart. The page drives it by scroll or by step.
  explode: number;
  // 0 closed, 1 open: only the laptop has a lid.
  lid: number;
  // A layer id to lift out and glow, or ''.
  focus: string;
  lift: number;
};
type Part = {
  id: string;
  obj: Group;
  home: Vector3;
  out: Vector3;
  mats: MeshStandardMaterial[];
  halo: Group;
  haloMat: MeshBasicMaterial;
  glow: number;
  fade: number;
  slide: number;
};
type Rig = {
  id: DeviceId;
  body: Group;
  parts: Part[];
  fit: [number, number];
  fitApart: [number, number];
  rest: Euler;
  apart: Euler;
  screen?: { ctx: CanvasRenderingContext2D; tex: Texture; shape: ScreenShape };
  back?: { ctx: CanvasRenderingContext2D; tex: Texture; colour: string };
  glassCrack?: { ctx: CanvasRenderingContext2D; tex: Texture };
  lid?: Group;
  stick?: Group;
  keys?: InstancedMesh;
  stuckKey?: number;
  fan?: Group;
  puddle?: Mesh;
  strapLow?: Group;
  stuckButton?: Mesh;
  light?: MeshStandardMaterial;
  port?: MeshStandardMaterial;
};

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const inOut = (t: number) => {
  t = Math.min(1, Math.max(0, t));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const FOV = 15;

// Shapes
function rr(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2,
    y = -h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function slab(w: number, h: number, r: number, d: number, bevel = 0.005) {
  const g = new ExtrudeGeometry(rr(w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel)), {
    depth: Math.max(0.001, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 20,
  });
  g.center();
  return g;
}
function ring(w: number, h: number, r: number, t: number, d: number) {
  const s = rr(w, h, r);
  s.holes.push(rr(w - t * 2, h - t * 2, Math.max(0.005, r - t)) as never);
  const g = new ExtrudeGeometry(s, {
    depth: d - 0.02,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 4,
    curveSegments: 24,
  });
  g.center();
  return g;
}
// A flat rounded face whose UVs span its own bounds, so a canvas maps edge to edge.
function face(w: number, h: number, r: number) {
  const g = new ShapeGeometry(rr(w, h, r), 20);
  const pos = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}
const box = (w: number, h: number, d: number, r = 0.01, seg = 2) =>
  new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2));
const cyl = (r: number, h: number, seg = 32) => new CylinderGeometry(r, r, h, seg);
const at = <T extends Object3D>(o: T, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
};

function canvasTexture(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  // CPU-backed: these canvases are uploaded to WebGL often, and a GPU-backed
  // 2D canvas can arrive as garbage tiles on some drivers.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return { ctx, tex };
}

export async function createRepairScene(
  canvas: HTMLCanvasElement,
  { mobile, accent }: { mobile: boolean; accent: string },
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !mobile || devicePixelRatio < 2,
    alpha: true,
    powerPreference: mobile ? 'low-power' : 'default',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.035);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.95;
  room.dispose();
  pmrem.dispose();
  const key = new DirectionalLight('#ffffff', 1.9);
  key.position.set(-2, 3, 4);
  const rim = new DirectionalLight('#c9d4ff', 1.3);
  rim.position.set(3, 1.5, -3);
  scene.add(key, rim);
  const camera = new PerspectiveCamera(FOV, 1, 1, 10000);

  // rig: page position and scale. turn: drag spin and scroll tilt. The device's
  // own body blends between its resting angle and its "apart" viewing angle.
  const rig = new Group();
  const turn = new Group();
  rig.add(turn);
  scene.add(rig);

  const pose: Pose = { x: 0, y: 0, scale: 100, spin: 0, tilt: 0, visible: 0 };
  const look: Look = { explode: 0, lid: 1, focus: '', lift: 0 };
  const screenState: ScreenState = {
    mode: 'lock',
    icon: 'battery',
    caption: '',
    crack: 0,
    light: 1,
    name: '',
    neutral: false,
    spin: 0,
  };
  let accentColour = accent;
  let current: Rig | undefined;
  let fault: FaultKind | '' = '';
  let faultTime = 0;
  let clock = 0;
  let lastMinute = '';
  let apartNow = 0;
  let lidNow = 1;
  let swap: { to: DeviceId; t: number; built: boolean } | undefined;
  let swapScale = 1,
    swapSpin = 0;
  let fixing: { t: number; part?: Part; done: () => void; skip: boolean; fresh: boolean } | undefined;
  let fixedGlow = 0;
  let bounce = 0;

  // Materials. Phones get the cheaper standard material: no clearcoat or
  // brushed-metal anisotropy, which costs real frame time on mobile GPUs.
  type Opts = { color: string; roughness?: number; metalness?: number; clearcoat?: number; anisotropy?: number };
  const mat = ({ color, roughness = 0.5, metalness = 0, clearcoat = 0, anisotropy = 0 }: Opts) =>
    mobile
      ? new MeshStandardMaterial({ color, roughness: clearcoat ? Math.min(roughness, 0.3) : roughness, metalness })
      : new MeshPhysicalMaterial({
          color,
          roughness,
          metalness,
          clearcoat,
          clearcoatRoughness: 0.06,
          anisotropy,
        });
  const metal = (color = '#c9ced4', roughness = 0.3) =>
    mat({ color, metalness: 1, roughness, anisotropy: 0.65 });
  const glassBlack = () => mat({ color: '#07080a', roughness: 0.08, clearcoat: 1 });
  const plastic = (color: string, roughness = 0.45) => mat({ color, roughness, clearcoat: 0.4 });
  const pcbMat = () => mat({ color: '#1e4a46', roughness: 0.6, metalness: 0.15 });
  const chipMat = () => mat({ color: '#121417', roughness: 0.35, metalness: 0.4 });
  const goldMat = () => mat({ color: '#d4b26a', roughness: 0.28, metalness: 1 });
  const cellMat = () => mat({ color: '#24272b', roughness: 0.5, metalness: 0.25 });
  const stripMat = () => mat({ color: WARM, roughness: 0.6 });
  const screenMat = (tex: Texture) => {
    const m = mat({ color: '#000000', roughness: 0.06, clearcoat: 1 });
    m.emissive = new Color('#ffffff');
    m.emissiveMap = tex;
    m.emissiveIntensity = 1;
    m.userData.keep = true;
    return m;
  };

  function board(w: number, h: number, chips: [number, number, number, number][], depth = 0.018) {
    const g = new Group();
    g.add(new Mesh(box(w, h, depth, 0.015), pcbMat()));
    const c = chipMat(),
      gold = goldMat();
    for (const [x, y, cw, ch] of chips) g.add(at(new Mesh(box(cw * w, ch * h, 0.028, 0.006), c), x * w, y * h, depth / 2 + 0.008));
    for (let i = 0; i < 6; i++)
      g.add(at(new Mesh(new BoxGeometry(w * 0.05, h * 0.05, 0.004), gold), -w * 0.3 + i * w * 0.12, -h * 0.4, depth / 2 + 0.002));
    return g;
  }
  function cell(w: number, h: number, d: number, label = true) {
    const g = new Group();
    g.add(new Mesh(box(w, h, d, 0.02), cellMat()));
    if (label) g.add(at(new Mesh(new BoxGeometry(w * 1.002, h * 0.09, d * 1.04), stripMat()), 0, h * 0.32, 0));
    return g;
  }
  function screenAssembly(w: number, h: number, r: number, shape: ScreenShape, rig: Partial<Rig>, bezel = 0.022) {
    const g = new Group();
    g.add(new Mesh(slab(w, h, r, 0.012, 0.004), glassBlack()));
    const px = shape === 'phone' ? 520 : shape === 'watch' ? 340 : 1024;
    const fw = w - bezel * 2,
      fh = h - bezel * 2;
    const cw = fw >= fh ? px : Math.round((px * fw) / fh),
      ch = fw >= fh ? Math.round((px * fh) / fw) : px;
    const t = canvasTexture(cw, ch);
    rig.screen = { ...t, shape };
    g.add(at(new Mesh(face(fw, fh, Math.max(0.01, r - bezel)), screenMat(t.tex)), 0, 0, 0.0065));
    return g;
  }
  function backGlass(w: number, h: number, r: number, colour: string, rig: Partial<Rig>) {
    const t = canvasTexture(256, Math.round((256 * h) / w));
    rig.back = { ...t, colour };
    const m = mat({ color: '#ffffff', roughness: 0.32, clearcoat: 1, metalness: 0.05 });
    m.map = t.tex;
    const g = new Group();
    const shell = new Mesh(slab(w, h, r, 0.012, 0.004), m);
    g.add(shell);
    return g;
  }

  // Each part: a group, its resting position and the direction it travels when
  // the device comes apart. Its materials are its own, so it can glow alone.
  function part(id: string, obj: Group, home: [number, number, number], out: [number, number, number]): Part {
    obj.position.set(...home);
    const mats = new Set<MeshStandardMaterial>();
    const haloMat = new MeshBasicMaterial({
      color: WARM,
      side: BackSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const halo = new Group();
    const meshes: Mesh[] = [];
    obj.traverse((o) => {
      if ((o as Mesh).isMesh) meshes.push(o as Mesh);
    });
    for (const m of meshes) {
      const list = Array.isArray(m.material) ? m.material : [m.material];
      for (const x of list) if ((x as MeshStandardMaterial).isMeshStandardMaterial) mats.add(x as MeshStandardMaterial);
      if ((m as InstancedMesh).isInstancedMesh) continue;
      // A back-face shell a hair larger than the mesh: a glowing outline.
      m.geometry.computeBoundingBox();
      const size = new Vector3();
      m.geometry.boundingBox!.getSize(size);
      const shell = new Mesh(m.geometry, haloMat);
      shell.position.copy(m.position);
      shell.rotation.copy(m.rotation);
      const grow = 0.022;
      shell.scale.set(
        m.scale.x * (1 + grow / Math.max(size.x, 0.02)),
        m.scale.y * (1 + grow / Math.max(size.y, 0.02)),
        m.scale.z * (1 + grow / Math.max(size.z, 0.02)),
      );
      shell.visible = false;
      shell.renderOrder = -1;
      (m.parent ?? obj).add(shell);
      halo.add(new Object3D());
      (halo.userData.shells ??= []).push(shell);
    }
    return {
      id,
      obj,
      home: new Vector3(...home),
      out: new Vector3(...out),
      mats: [...mats],
      halo,
      haloMat,
      glow: 0,
      fade: 1,
      slide: 0,
    };
  }

  // DEVICES ------------------------------------------------------------------
  function buildPhone(tablet = false): Rig {
    const r: Partial<Rig> = {};
    const W = tablet ? 2.5 : 0.76,
      H = tablet ? 1.76 : 1.58,
      R = tablet ? 0.15 : 0.12,
      D = tablet ? 0.05 : 0.064;
    const body = new Group();
    const screen = screenAssembly(W - 0.03, H - 0.03, R - 0.015, tablet ? 'tablet' : 'phone', r, tablet ? 0.06 : 0.026);
    const frame = new Group();
    frame.add(new Mesh(ring(W, H, R, 0.026, D), metal()));
    const buttons = metal('#c4c9cf', 0.25);
    if (tablet) {
      frame.add(at(new Mesh(box(0.22, 0.018, 0.024, 0.008), buttons), W * 0.3, H / 2 + 0.006, 0));
    } else {
      frame.add(at(new Mesh(box(0.018, 0.2, 0.024, 0.008), buttons), W / 2 + 0.006, H * 0.18, 0));
      frame.add(at(new Mesh(box(0.018, 0.13, 0.024, 0.008), buttons), -W / 2 - 0.006, H * 0.24, 0));
    }
    // The charging port: a dark slot in the bottom edge.
    const portMat = mat({ color: '#0b0c0e', roughness: 0.5 });
    frame.add(at(new Mesh(box(tablet ? 0.16 : 0.11, 0.03, 0.026, 0.012), portMat), 0, -H / 2 + 0.006, 0));
    r.port = portMat as MeshStandardMaterial;
    const battery = new Group();
    if (tablet) {
      battery.add(at(cell(W * 0.36, H * 0.62, 0.036), -W * 0.2, -H * 0.04, 0));
      battery.add(at(cell(W * 0.36, H * 0.62, 0.036, false), W * 0.2, -H * 0.04, 0));
    } else battery.add(cell(W * 0.72, H * 0.48, 0.036));
    const brd = tablet
      ? board(W * 0.8, H * 0.18, [[-0.3, 0, 0.12, 0.6], [-0.05, 0, 0.18, 0.7], [0.25, 0.05, 0.1, 0.5]])
      : board(W * 0.84, H * 0.34, [[-0.16, 0.12, 0.3, 0.28], [0.2, 0.16, 0.18, 0.18], [0.12, -0.16, 0.3, 0.16], [-0.22, -0.18, 0.18, 0.14]]);
    const cam = new Group();
    const bumpMat = metal('#d0d5db', 0.22);
    cam.add(new Mesh(box(tablet ? 0.2 : 0.25, tablet ? 0.2 : 0.14, 0.03, tablet ? 0.07 : 0.05), bumpMat));
    const lensMat = mat({ color: '#05070a', roughness: 0.05, clearcoat: 1, metalness: 0.3 });
    const lens = at(new Mesh(cyl(tablet ? 0.055 : 0.046, 0.04, 40), lensMat), tablet ? 0 : -0.05, 0, 0.004, Math.PI / 2);
    const ringM = at(new Mesh(new TorusGeometry(tablet ? 0.058 : 0.049, 0.007, 10, 40), metal('#e3e6ea', 0.2)), lens.position.x, 0, 0.024);
    cam.add(lens, ringM);
    if (!tablet) {
      const flash = mat({ color: '#fff3dc', roughness: 0.3 });
      flash.emissive = new Color('#ffd9a0');
      flash.emissiveIntensity = 0.25;
      cam.add(at(new Mesh(cyl(0.017, 0.036, 20), flash), 0.07, 0, 0.004, Math.PI / 2));
    }
    // The camera faces backwards, out through the back glass.
    cam.rotation.y = Math.PI;
    const back = backGlass(W - 0.03, H - 0.03, R - 0.015, accentColour, r);
    const camHome: [number, number, number] = tablet ? [W / 2 - 0.2, H / 2 - 0.2, -0.034] : [0, H * 0.38, -0.036];
    const parts = [
      part('screen', screen, [0, 0, D / 2 - 0.004], [0, 0, tablet ? 1.2 : 1.12]),
      part('frame', frame, [0, 0, 0], [0, 0, tablet ? 0.62 : 0.6]),
      part('battery', battery, [0, tablet ? 0 : -H * 0.12, -0.002], [0, 0, 0.12]),
      part('board', brd, [0, tablet ? H * 0.36 : H * 0.27, -0.012], [0, 0, tablet ? -0.34 : -0.38]),
      part('camera', cam, camHome, [0, 0, tablet ? -0.74 : -0.8]),
      part('back', back, [0, 0, -D / 2 + 0.004], [0, 0, tablet ? -1.2 : -1.22]),
    ];
    for (const p of parts) body.add(p.obj);
    return {
      id: tablet ? 'tablet' : 'phone',
      body,
      parts,
      fit: tablet ? [2.75, 2.0] : [1.05, 1.78],
      fitApart: tablet ? [3.3, 3.6] : [1.9, 2.9],
      rest: new Euler(0, 0, 0),
      apart: tablet ? new Euler(-1.1, 0, 0.42) : new Euler(-1.05, 0, 0.62),
      ...r,
    } as Rig;
  }

  function buildLaptop(): Rig {
    const r: Partial<Rig> = {};
    const W = 3.0,
      DP = 2.05,
      R = 0.12;
    const body = new Group();
    const shellMetal = () => metal('#c3c8ce', 0.34);
    // Flat parts are built in x-y then laid down, so y is up.
    const flat = (g: BufferGeometry, m: Material) => at(new Mesh(g, m), 0, 0, 0, -Math.PI / 2);

    const base = new Group();
    base.add(flat(slab(W, DP, R, 0.035, 0.008), shellMetal()));
    const feet = mat({ color: '#2a2d31', roughness: 0.8 });
    for (const [x, z] of [[-1.25, -0.8], [1.25, -0.8], [-1.25, 0.8], [1.25, 0.8]])
      base.add(at(new Mesh(cyl(0.07, 0.016, 20), feet), x, -0.024, z));
    const portMat = mat({ color: '#0b0c0e', roughness: 0.5 });
    base.add(at(new Mesh(box(0.03, 0.03, 0.14, 0.01), portMat), -W / 2 + 0.006, 0.03, -0.2));
    r.port = portMat as MeshStandardMaterial;

    const fan = new Group();
    fan.add(new Mesh(cyl(0.32, 0.014, 40), mat({ color: '#2c3034', roughness: 0.55, metalness: 0.3 })));
    const blades = new Group();
    const bladeMat = mat({ color: '#565c63', roughness: 0.5 });
    for (let i = 0; i < 11; i++) {
      const b = at(new Mesh(new BoxGeometry(0.2, 0.012, 0.03), bladeMat), 0, 0.011, 0, 0, (i / 11) * Math.PI * 2, 0);
      b.translateX(0.13);
      blades.add(b);
    }
    blades.add(at(new Mesh(cyl(0.07, 0.016, 24), mat({ color: '#1b1e21', roughness: 0.4 })), 0, 0.011, 0));
    fan.add(blades);
    r.fan = blades;

    const brd = new Group();
    const pcb = board(1.4, 0.72, [[-0.25, 0.1, 0.18, 0.4], [0.02, 0.12, 0.2, 0.35], [0.28, -0.1, 0.14, 0.3], [-0.05, -0.25, 0.3, 0.16]], 0.016);
    pcb.rotation.x = -Math.PI / 2;
    brd.add(pcb);

    const battery = new Group();
    battery.add(at(cell(1.15, 0.62, 0.026), -0.62, 0, 0, -Math.PI / 2));
    battery.add(at(cell(1.15, 0.62, 0.026, false), 0.62, 0, 0, -Math.PI / 2));

    const deck = new Group();
    deck.add(flat(slab(W, DP, R, 0.026, 0.008), shellMetal()));
    deck.add(at(new Mesh(box(W * 0.86, 0.006, DP * 0.42, 0.02), mat({ color: '#9aa1a8', roughness: 0.5, metalness: 0.8 })), 0, 0.012, -DP * 0.17));
    // Keys: one instanced mesh, so 70 keys cost one draw call.
    const cols = 13,
      rows = 5;
    const keyW = (W * 0.84) / cols - 0.022;
    const keyD = (DP * 0.4) / rows - 0.024;
    const keys = new InstancedMesh(box(keyW, 0.03, keyD, 0.012), plastic('#22262a', 0.55), cols * rows - 4);
    const m4 = new Matrix4();
    let n = 0;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        if (j === rows - 1 && i > 3 && i < 9) {
          if (i !== 4) continue;
          // One long space bar.
          m4.makeScale(5.3, 1, 1).setPosition(0, 0.024, -DP * 0.37 + (j + 0.5) * (keyD + 0.024));
        } else
          m4.makeTranslation(
            -W * 0.42 + (i + 0.5) * (keyW + 0.022),
            0.024,
            -DP * 0.37 + (j + 0.5) * (keyD + 0.024),
          );
        keys.setMatrixAt(n++, m4);
      }
    keys.count = n;
    deck.add(keys);
    r.keys = keys;
    r.stuckKey = 22;
    deck.add(at(new Mesh(box(1.15, 0.006, 0.7, 0.06), mat({ color: '#b5bbc2', roughness: 0.25, metalness: 0.6, clearcoat: 0.6 })), 0, 0.012, DP * 0.25));
    const puddle = new Mesh(
      new CylinderGeometry(0.3, 0.3, 0.004, 40),
      new MeshStandardMaterial({ color: '#a8692c', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75 }),
    );
    puddle.scale.set(1.3, 1, 0.8);
    at(puddle, -0.55, 0.044, -0.25);
    puddle.visible = false;
    deck.add(puddle);
    r.puddle = puddle;

    // The lid hinges at the back edge. Its screen faces +z when it stands up.
    const lid = new Group();
    const HL = 1.95;
    const panel = new Group();
    panel.add(at(new Mesh(slab(W, HL, R, 0.026, 0.007), shellMetal()), 0, HL / 2, -0.012));
    panel.add(at(screenAssembly(W - 0.05, HL - 0.05, R - 0.02, 'laptop', r, 0.08), 0, HL / 2, 0.006));
    lid.add(panel);
    r.lid = lid;
    const lidHolder = new Group();
    lidHolder.add(lid);

    const parts = [
      part('screen', lidHolder, [0, 0.05, -DP / 2 + 0.04], [0, 1.85, -0.1]),
      part('keyboard', deck, [0, 0.022, 0], [0, 1.15, 0]),
      part('battery', battery, [0, -0.004, 0.42], [0, 0.66, 0]),
      part('board', brd, [-0.35, -0.004, -0.5], [0, 0.22, 0]),
      part('fan', fan, [0.95, -0.012, -0.5], [0, -0.24, 0]),
      part('base', base, [0, -0.034, 0], [0, -0.72, 0]),
    ];
    for (const p of parts) body.add(p.obj);
    // Centre the open laptop on its visual middle.
    body.position.set(0, -0.6, 0.15);
    return {
      id: 'laptop',
      body,
      parts,
      fit: [3.4, 2.9],
      fitApart: [3.9, 6.0],
      rest: new Euler(0.18, 0, 0),
      apart: new Euler(0.5, -0.55, 0),
      ...r,
    } as Rig;
  }

  function buildWatch(): Rig {
    const r: Partial<Rig> = {};
    const W = 0.92,
      H = 1.08,
      R = 0.27;
    const body = new Group();
    const caseG = new Group();
    caseG.add(new Mesh(slab(W, H, R, 0.22, 0.05), metal('#5b6168', 0.32)));
    caseG.add(at(new Mesh(cyl(0.065, 0.09, 30), metal('#7d848c', 0.28)), W / 2 + 0.03, H * 0.16, 0, 0, 0, Math.PI / 2));
    caseG.add(at(new Mesh(box(0.03, 0.2, 0.07, 0.014), metal('#7d848c', 0.3)), W / 2 + 0.004, -H * 0.14, 0));
    caseG.add(at(new Mesh(cyl(0.28, 0.05, 40), glassBlack()), 0, 0, -0.12, Math.PI / 2));
    const display = screenAssembly(W - 0.08, H - 0.08, R - 0.05, 'watch', r, 0.045);
    const glass = new Group();
    const glassMat = new MeshPhysicalMaterial({
      color: '#dfe7ff',
      roughness: 0.02,
      metalness: 0,
      clearcoat: 1,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    glass.add(new Mesh(slab(W - 0.04, H - 0.04, R - 0.03, 0.035, 0.012), glassMat));
    const gc = canvasTexture(256, 300);
    r.glassCrack = gc;
    const crackFace = new Mesh(
      face(W - 0.08, H - 0.08, R - 0.05),
      new MeshBasicMaterial({ map: gc.tex, transparent: true, depthWrite: false }),
    );
    glass.add(at(crackFace, 0, 0, 0.019));
    const battery = new Group();
    battery.add(cell(0.56, 0.62, 0.06));
    // Strap: links around a loop that passes behind the case. Two halves, so
    // a snapped strap can hang loose.
    const strap = new Group();
    const top = new Group(),
      low = new Group();
    const band = plastic('#d6c8b1', 0.6);
    const Rs = 0.82,
      c = -0.77,
      t0 = 0.74;
    const count = 20;
    for (let i = 0; i < count; i++) {
      const t = t0 + ((Math.PI * 2 - t0 * 2) * (i + 0.5)) / count;
      const link = at(new Mesh(box(0.66, 0.2, 0.05, 0.022), band), 0, Rs * Math.sin(t), c + Rs * Math.cos(t), -t);
      (t < Math.PI ? top : low).add(link);
    }
    const buckle = at(new Mesh(box(0.74, 0.1, 0.07, 0.03), metal('#8d949b', 0.3)), 0, 0, c - Rs);
    top.add(buckle);
    // The lower half pivots where it meets the case.
    low.position.set(0, -Rs * Math.sin(t0), c + Rs * Math.cos(t0));
    low.children.forEach((l) => l.position.sub(low.position));
    strap.add(top, low);
    r.strapLow = low;
    const parts = [
      part('glass', glass, [0, 0, 0.138], [0, 0, 1.0]),
      part('display', display, [0, 0, 0.117], [0, 0, 0.6]),
      part('case', caseG, [0, 0, 0], [0, 0, 0.1]),
      part('battery', battery, [0, 0, -0.03], [0, 0, -0.38]),
      part('strap', strap, [0, 0, 0], [0, 0, -0.95]),
    ];
    for (const p of parts) body.add(p.obj);
    return {
      id: 'watch',
      body,
      parts,
      fit: [2.3, 2.15],
      fitApart: [2.3, 3.9],
      rest: new Euler(0.05, 0, 0),
      apart: new Euler(-1.0, 0, 0.55),
      ...r,
    } as Rig;
  }

  function buildController(): Rig {
    const r: Partial<Rig> = {};
    const body = new Group();
    const outline = new Shape();
    outline.moveTo(-0.55, 0.56);
    outline.lineTo(0.55, 0.56);
    outline.bezierCurveTo(1.05, 0.58, 1.26, 0.36, 1.27, 0.04);
    outline.bezierCurveTo(1.28, -0.36, 1.16, -0.8, 0.88, -0.82);
    outline.bezierCurveTo(0.64, -0.84, 0.54, -0.46, 0.4, -0.34);
    outline.bezierCurveTo(0.24, -0.22, -0.24, -0.22, -0.4, -0.34);
    outline.bezierCurveTo(-0.54, -0.46, -0.64, -0.84, -0.88, -0.82);
    outline.bezierCurveTo(-1.16, -0.8, -1.28, -0.36, -1.27, 0.04);
    outline.bezierCurveTo(-1.26, 0.36, -1.05, 0.58, -0.55, 0.56);
    const half = (m: Material) => {
      const g = new ExtrudeGeometry(outline, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.07,
        bevelSegments: 6,
        curveSegments: 32,
      });
      g.translate(0, 0, -0.04);
      return new Mesh(g, m);
    };
    const shellColour = '#ecebe6';
    const shell = new Group();
    shell.add(half(plastic(shellColour, 0.4)));
    const light = mat({ color: '#ffffff', roughness: 0.3 });
    light.emissive = new Color(accentColour);
    light.emissiveIntensity = 0.6;
    shell.add(at(new Mesh(cyl(0.05, 0.03, 24), light), 0, 0.3, 0.115, Math.PI / 2));
    r.light = light as MeshStandardMaterial;
    const back = new Group();
    back.add(half(plastic('#d9d7d0', 0.5)));
    const portMat = mat({ color: '#0b0c0e', roughness: 0.5 });
    back.add(at(new Mesh(box(0.16, 0.05, 0.05, 0.02), portMat), 0, 0.57, 0.02));
    r.port = portMat as MeshStandardMaterial;

    const ink = () => plastic('#1f2327', 0.5);
    const sticks = new Group();
    const stick = (x: number) => {
      const s = new Group();
      s.add(at(new Mesh(cyl(0.06, 0.12, 20), ink()), 0, 0, 0.06, Math.PI / 2));
      s.add(at(new Mesh(cyl(0.155, 0.05, 36), ink()), 0, 0, 0.13, Math.PI / 2));
      s.add(at(new Mesh(new TorusGeometry(0.14, 0.022, 10, 36), plastic('#30353a', 0.6)), 0, 0, 0.155));
      s.position.set(x, -0.14, 0.11);
      return s;
    };
    const left = stick(-0.43);
    sticks.add(left, stick(0.43));
    r.stick = left;
    const buttons = new Group();
    const btn = ink();
    buttons.add(at(new Mesh(box(0.3, 0.095, 0.05, 0.02), btn), -0.82, 0.2, 0.12));
    buttons.add(at(new Mesh(box(0.095, 0.3, 0.05, 0.02), btn), -0.82, 0.2, 0.12));
    const face: Mesh[] = [];
    for (const [dx, dy] of [[0, 0.13], [0.13, 0], [0, -0.13], [-0.13, 0]]) {
      const b = at(new Mesh(cyl(0.066, 0.05, 28), dx === 0.13 ? plastic(WARM, 0.45) : ink()), 0.82 + dx, 0.2 + dy, 0.125, Math.PI / 2);
      face.push(b);
      buttons.add(b);
    }
    r.stuckButton = face[2];
    for (const x of [-0.16, 0.16]) buttons.add(at(new Mesh(box(0.11, 0.05, 0.03, 0.02), btn), x, 0.36, 0.115));
    for (const x of [-0.78, 0.78]) buttons.add(at(new Mesh(box(0.5, 0.08, 0.17, 0.035), plastic('#2a2f34', 0.45)), x, 0.6, 0.0, 0, 0, x < 0 ? 0.08 : -0.08));
    const brd = board(1.5, 0.62, [[-0.2, 0.1, 0.16, 0.35], [0.1, 0.05, 0.14, 0.3], [0.32, -0.12, 0.12, 0.25]], 0.016);
    const battery = cell(0.9, 0.32, 0.08);
    const parts = [
      part('sticks', sticks, [0, 0, 0], [0, 0, 1.05]),
      part('buttons', buttons, [0, 0, 0.085], [0, 0, 0.7]),
      part('shell', shell, [0, 0, 0.075], [0, 0, 0.3]),
      part('board', brd, [0, 0.05, 0.0], [0, 0, -0.18]),
      part('battery', battery, [0, -0.3, -0.02], [0, 0, -0.52]),
      part('back', back, [0, 0, -0.075], [0, 0, -0.92]),
    ];
    for (const p of parts) body.add(p.obj);
    body.position.y = 0.1;
    return {
      id: 'controller',
      body,
      parts,
      fit: [2.9, 1.85],
      fitApart: [3.1, 3.5],
      rest: new Euler(0.2, 0, 0),
      apart: new Euler(-0.95, 0, 0.32),
      ...r,
    } as Rig;
  }

  const builders: Record<DeviceId, () => Rig> = {
    phone: () => buildPhone(false),
    tablet: () => buildPhone(true),
    laptop: buildLaptop,
    watch: buildWatch,
    controller: buildController,
  };

  function dispose(o: Object3D) {
    const seen = new Set<unknown>();
    o.traverse((x) => {
      const m = x as Mesh;
      if (!m.isMesh) return;
      if (!seen.has(m.geometry)) {
        seen.add(m.geometry);
        m.geometry.dispose();
      }
      for (const mm of Array.isArray(m.material) ? m.material : [m.material]) {
        if (seen.has(mm)) continue;
        seen.add(mm);
        const s = mm as MeshStandardMaterial;
        s.map?.dispose();
        s.emissiveMap?.dispose();
        mm.dispose();
      }
    });
  }

  function mount(id: DeviceId) {
    if (current) {
      turn.remove(current.body);
      dispose(current.body);
    }
    current = builders[id]();
    turn.add(current.body);
    redrawScreen(true);
    redrawBack();
    applyFault(true);
  }

  // SCREEN -------------------------------------------------------------------
  const iconFor: Partial<Record<FaultKind, [ScreenIcon, string]>> = {
    battery: ['battery', '1%'],
    port: ['plug', 'Not charging'],
    camera: ['camera', 'Camera unavailable'],
    water: ['drop', 'Moisture detected'],
    fan: ['heat', 'Too hot'],
    spill: ['drop', 'Sticky keys'],
    slow: ['spinner', 'Please wait'],
    keyboard: ['typing', ''],
    other: ['question', 'Hmm'],
  };
  let screenKey = '';
  function redrawScreen(force = false) {
    const s = current?.screen;
    if (!s) return;
    const state = { ...screenState };
    if (s.shape === 'watch') state.crack = 0;
    const key = JSON.stringify(state) + s.shape + accentColour + lastMinute;
    if (!force && key === screenKey) return;
    screenKey = key;
    drawScreen(s.ctx, state, s.shape, accentColour);
    s.tex.needsUpdate = true;
    if (current?.glassCrack) {
      const g = current.glassCrack;
      g.ctx.clearRect(0, 0, g.ctx.canvas.width, g.ctx.canvas.height);
      drawCracks(g.ctx, screenState.crack, [0.6, 0.38]);
      g.tex.needsUpdate = true;
    }
  }
  let backCrack = 0;
  function redrawBack() {
    const b = current?.back;
    if (!b) return;
    const { width: w, height: h } = b.ctx.canvas;
    const g = b.ctx.createLinearGradient(0, 0, w, h);
    const c = new Color(accentColour);
    g.addColorStop(0, '#' + c.clone().offsetHSL(0, 0, 0.08).getHexString());
    g.addColorStop(1, '#' + c.clone().offsetHSL(0, 0, -0.1).getHexString());
    b.ctx.fillStyle = g;
    b.ctx.fillRect(0, 0, w, h);
    drawCracks(b.ctx, backCrack, [0.45, 0.58]);
    b.tex.needsUpdate = true;
  }

  // FAULTS -------------------------------------------------------------------
  // `fresh` resets everything the fault changed, used when the new part goes in.
  function applyFault(fresh = false) {
    if (!current) return;
    const f = fresh || fixedGlow > 0 ? '' : fault;
    const icon = f ? iconFor[f] : undefined;
    Object.assign(screenState, {
      crack: f === 'crack' ? 1 : 0,
      mode: fixedGlow > 0 && !fault ? screenState.mode : icon ? 'icon' : 'lock',
    });
    if (icon) Object.assign(screenState, { icon: icon[0], caption: icon[1] });
    backCrack = f === 'backglass' ? 1 : 0;
    if (current.puddle) current.puddle.visible = f === 'spill';
    redrawScreen();
    redrawBack();
  }

  // PAGE API -----------------------------------------------------------------
  const tmp = new Vector3();
  const api = {
    pose,
    look,
    get device() {
      return current?.id;
    },
    get fixing() {
      return Boolean(fixing);
    },
    setDevice(id: DeviceId, instant = false) {
      if (instant || !current) {
        swap = undefined;
        swapScale = 1;
        swapSpin = 0;
        mount(id);
        return;
      }
      if (current.id === id && !swap) return;
      if (swap) {
        swap.to = id;
        return;
      }
      swap = { to: id, t: 0, built: false };
    },
    setName(name: string) {
      screenState.name = name;
      redrawScreen();
    },
    setNeutral(on: boolean) {
      screenState.neutral = on;
      redrawScreen(true);
    },
    setAccent(colour: string) {
      accentColour = colour;
      redrawScreen(true);
      redrawBack();
    },
    setFault(kind: FaultKind | '') {
      fault = kind;
      faultTime = 0;
      fixedGlow = 0;
      if (!kind) screenState.mode = 'lock';
      screenState.light = 1;
      applyFault();
    },
    // Show the fixed state without the animation (reduced effort, or arriving
    // at DROP OFF directly).
    setFixed(on: boolean) {
      fixedGlow = on ? 1 : 0;
      if (on) {
        fault = '';
        Object.assign(screenState, { mode: 'tick', crack: 0, light: 1 });
        applyFault(true);
        redrawScreen(true);
      } else {
        screenState.mode = 'lock';
        applyFault();
        redrawScreen(true);
      }
    },
    fix(done: () => void) {
      if (!current) return done();
      const p = current.parts.find((x) => x.id === look.focus);
      fixing = { t: 0, part: p, done, skip: false, fresh: false };
    },
    skipFix() {
      if (fixing) fixing.skip = true;
    },
    layerPoints() {
      if (!current) return [];
      return current.parts.map((p) => {
        p.obj.getWorldPosition(tmp);
        tmp.project(camera);
        return { id: p.id, x: ((tmp.x + 1) / 2) * size.w, y: ((1 - tmp.y) / 2) * size.h };
      });
    },
    // Width and height the device needs, in device units, for the current explode.
    fit(explode: number): [number, number] {
      const d = current ?? ({ fit: [1, 2], fitApart: [2, 3] } as Rig);
      const t = ease(explode);
      return [d.fit[0] + (d.fitApart[0] - d.fit[0]) * t, d.fit[1] + (d.fitApart[1] - d.fit[1]) * t];
    },
    // Back faults turn the device round.
    facesBack: (kind: FaultKind | '') => kind === 'backglass' || kind === 'camera',
    update,
    render: () => renderer.render(scene, camera),
    resize,
    async prepare() {
      if (!current) return;
      if ('compileAsync' in renderer) await renderer.compileAsync(scene, camera);
      renderer.render(scene, camera);
    },
    snapshot(width: number, height: number) {
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      resizeCamera(width, height);
      renderer.render(scene, camera);
      return canvas.toDataURL('image/png');
    },
    dispose() {
      if (current) dispose(current.body);
      envTarget.dispose();
      renderer.dispose();
    },
    set: (p: Partial<Pose>) => Object.assign(pose, p),
    // Move the drawn device with its box (scrolling, sticky panels) at once, so
    // only real changes of place are eased.
    nudge(dx: number, dy: number) {
      if (!live.scale) return;
      live.x += dx;
      live.y += dy;
    },
    now: { explode: () => apartNow },
  };

  const size = { w: 1, h: 1 };
  function resizeCamera(w: number, h: number) {
    size.w = w;
    size.h = h;
    camera.aspect = w / h;
    camera.position.set(0, 0, h / 2 / Math.tan((FOV * Math.PI) / 360));
    // A tight depth range around z = 0 (devices never reach 2,500 px deep), so
    // a screen and the glass behind it don't fight at small scales.
    camera.near = Math.max(10, camera.position.z - 2500);
    camera.far = camera.position.z + 2500;
    camera.updateProjectionMatrix();
  }
  function resize(w: number, h: number, dpr: number) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    resizeCamera(w, h);
  }

  const live = { x: 0, y: 0, scale: 0, spin: 0, tilt: 0, visible: 0 };
  function update(dt: number, goal: Pose, k = 9) {
    clock += dt;
    let moving = false;
    const step = (from: number, to: number, kk = k) => {
      const v = damp(from, to, kk, dt);
      if (Math.abs(v - to) > 0.0005 * Math.max(1, Math.abs(to))) moving = true;
      return v;
    };
    if (!live.scale) Object.assign(live, goal);
    live.x = step(live.x, goal.x);
    live.y = step(live.y, goal.y);
    live.scale = step(live.scale, goal.scale);
    live.spin = step(live.spin, goal.spin, 7);
    live.tilt = step(live.tilt, goal.tilt, 7);
    live.visible = step(live.visible, goal.visible, 10);

    // Device swap: the old one spins away small, the new one spins in.
    if (swap) {
      moving = true;
      swap.t += dt;
      if (!swap.built) {
        const t = Math.min(1, swap.t / 0.22);
        swapScale = 1 - inOut(t) * 0.55;
        swapSpin = inOut(t) * 1.2;
        if (t >= 1) {
          mount(swap.to);
          swap.built = true;
          swap.t = 0;
        }
      } else {
        const t = Math.min(1, swap.t / 0.42);
        swapScale = 0.45 + ease(t) * 0.55;
        swapSpin = -1.2 * (1 - ease(t));
        if (t >= 1) {
          // Another device may have been asked for while this one spun in.
          swap = current && current.id !== swap.to ? { to: swap.to, t: 0, built: false } : undefined;
          swapScale = 1;
          swapSpin = 0;
        }
      }
    }
    if (!current) return moving;

    // Fix timeline (about 1.7 s): out, in, close, light up.
    let explodeGoal = look.explode;
    let lift = look.lift;
    if (fixing) {
      moving = true;
      fixing.t += fixing.skip ? 10 : dt;
      const t = fixing.t;
      const p = fixing.part;
      if (p) {
        // A: the faulty part slides out sideways and fades.
        const a = Math.min(1, t / 0.4);
        // B: the fresh part slides in from the other side, glowing blue.
        const b = Math.min(1, Math.max(0, (t - 0.4) / 0.45));
        if (t < 0.4) {
          p.slide = ease(a) * 2.2;
          p.fade = 1 - a;
        } else {
          if (!fixing.fresh) {
            fixing.fresh = true;
            fault = '';
            applyFault(true);
            Object.assign(screenState, { mode: 'off', crack: 0 });
            redrawScreen();
          }
          p.slide = -2.2 * (1 - ease(b));
          p.fade = Math.min(1, b * 1.6);
        }
      } else if (!fixing.fresh && t > 0.4) {
        fixing.fresh = true;
        fault = '';
        applyFault(true);
      }
      // C: close up. D: screen lights with a tick.
      const c = Math.min(1, Math.max(0, (t - 0.85) / 0.45));
      explodeGoal = look.explode * (1 - inOut(c));
      lift = look.lift * (1 - inOut(c));
      const d = Math.min(1, Math.max(0, (t - 1.25) / 0.45));
      if (t > 1.25) {
        Object.assign(screenState, { mode: 'tick', light: ease(d) });
        redrawScreen();
        bounce = Math.sin(Math.min(1, d) * Math.PI) * 0.05;
        fixedGlow = 1;
      }
      if (t >= 1.7) {
        const done = fixing.done;
        if (p) {
          p.slide = 0;
          p.fade = 1;
        }
        fixing = undefined;
        bounce = 0;
        Object.assign(screenState, { mode: 'tick', light: 1 });
        redrawScreen();
        done();
      }
    }

    faultTime += dt;
    const d = current;
    // Explode follows its goal quickly on scroll, gently in the repair flow.
    apartNow = fixing ? explodeGoal : step(apartNow, explodeGoal, 6);
    lidNow = step(lidNow, d.id === 'laptop' ? look.lid : 1, 5);

    rig.position.set(live.x, live.y, 0);
    rig.scale.setScalar(Math.max(0.0001, live.scale * swapScale * (1 + bounce)) * (live.visible > 0.01 ? 1 : 0.0001));
    turn.rotation.set(live.tilt, live.spin + swapSpin, 0);
    const v = ease(apartNow);
    d.body.rotation.set(
      d.rest.x + (d.apart.x - d.rest.x) * v,
      d.rest.y + (d.apart.y - d.rest.y) * v,
      d.rest.z + (d.apart.z - d.rest.z) * v,
    );
    if (d.lid) d.lid.rotation.x = ((90 - lidNow * 108) * Math.PI) / 180;

    const focusGlow = Math.min(1, Math.max(0, (faultTime - 0.7) / 0.5));
    for (const p of d.parts) {
      const focused = p.id === look.focus;
      const lifted = focused ? lift : 0;
      p.obj.position.copy(p.home).addScaledVector(p.out, apartNow);
      if (lifted) {
        const dir = p.out.lengthSq() ? p.out.clone().normalize() : new Vector3(0, 0, 1);
        p.obj.position.addScaledVector(dir, lifted * 0.4);
      }
      // Slides happen across the device, so the part clears the others.
      p.obj.position.x += p.slide * (d.fit[0] * 0.6);
      const fresh = fixing && fixing.fresh && p === fixing.part;
      const target = fresh ? 1 : focused && look.focus ? (fault ? focusGlow : 1) * (fixing ? 1 - Math.min(1, fixing.t / 0.3) : 1) : 0;
      p.glow = step(p.glow, target, 8);
      const colour = fresh ? accentColour : WARM;
      const pulse = 0.75 + Math.sin(clock * 5) * 0.25;
      p.haloMat.color.set(colour);
      p.haloMat.opacity = p.glow * (fresh ? 0.9 : pulse) * p.fade;
      for (const s of p.halo.userData.shells ?? []) (s as Mesh).visible = p.glow > 0.01;
      for (const m of p.mats) {
        if (m.userData.keep) continue;
        m.emissive.set(colour);
        m.emissiveIntensity = p.glow * 0.32 * (fresh ? 1 : pulse);
        const fading = p.fade < 0.999;
        if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.transparent ? m.opacity : 1;
        if (fading !== Boolean(m.userData.fading)) {
          m.userData.fading = fading;
          if (!m.userData.wasTransparent) m.userData.wasTransparent = m.transparent ? 1 : 0;
          m.transparent = fading || m.userData.wasTransparent === 1;
          m.needsUpdate = true;
        }
        m.opacity = m.userData.baseOpacity * p.fade;
      }
      if (p.glow > 0.01 || p.fade < 1) moving = true;
    }

    // Live fault animations.
    const active = fault && !fixing;
    if (d.stick) {
      const s = active && fault === 'drift' ? 1 : 0;
      d.stick.rotation.x = Math.sin(clock * 1.7) * 0.28 * s;
      d.stick.rotation.y = Math.cos(clock * 1.1) * 0.24 * s;
      if (s) moving = true;
    }
    if (d.stuckButton) d.stuckButton.position.z = active && fault === 'buttons' ? 0.095 : 0.125;
    if (d.keys && d.stuckKey !== undefined) {
      const m = new Matrix4();
      d.keys.getMatrixAt(d.stuckKey, m);
      const y = active && fault === 'keyboard' ? 0.006 : 0.024;
      if (Math.abs(m.elements[13] - y) > 1e-4) {
        m.elements[13] = y;
        d.keys.setMatrixAt(d.stuckKey, m);
        d.keys.instanceMatrix.needsUpdate = true;
      }
    }
    if (d.fan) {
      const fast = active && fault === 'fan';
      d.fan.rotation.y += dt * (fast ? 24 : 0);
      d.fan.position.x = fast ? Math.sin(clock * 60) * 0.006 : 0;
      if (fast) moving = true;
    }
    if (d.strapLow) {
      const snapped = active && fault === 'strap';
      d.strapLow.rotation.x = step(d.strapLow.rotation.x, snapped ? 0.75 : 0, 6);
    }
    if (d.port) {
      const on = active && (fault === 'port' || fault === 'charge');
      d.port.emissive.set(WARM);
      d.port.emissiveIntensity = on ? 0.6 + Math.sin(clock * 6) * 0.4 : 0;
      if (on) moving = true;
    }
    if (d.light) {
      const charge = active && fault === 'charge';
      d.light.emissive.set(charge ? WARM : accentColour);
      d.light.emissiveIntensity = charge ? (Math.sin(clock * 7) > 0 ? 1.4 : 0.1) : fixedGlow ? 1.4 : 0.5;
      if (charge) moving = true;
    }
    if (active && fault === 'other') {
      d.body.rotation.z += Math.sin(clock * 4) * 0.05 * Math.max(0, 1 - faultTime / 1.6);
      if (faultTime < 1.6) moving = true;
    }
    if (active && fault === 'slow') {
      screenState.spin = clock * 4;
      redrawScreen();
      moving = true;
    }
    // The lock-screen clock ticks over once a minute.
    const minute = new Date().getMinutes().toString();
    if (minute !== lastMinute) {
      lastMinute = minute;
      if (screenState.mode === 'lock' && !screenState.neutral) redrawScreen(true);
    }
    return moving;
  }

  return api;
}
export type RepairScene = Awaited<ReturnType<typeof createRepairScene>>;
