// Saucy Shapes: one chunky ceramic pasta bowl, built entirely in code. No
// models, textures or HDRIs are downloaded: reflections come from three.js's
// own RoomEnvironment, generated on the GPU at start-up. The camera is
// orthographic in CSS pixels, so the page can place the bowl over any HTML box.
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Curve,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Recipe = {
  sauce: string;
  heat: string;
  protein: string;
  veg: string[];
  pasta: string;
  finish: string[];
};
export type Pose = {
  x: number;
  y: number;
  scale: number;
  spin: number;
  tilt: number;
  visible: number;
};
export type Look = { explode: number; steam: number; drift: number };
export const EMPTY: Recipe = { sauce: '', heat: '', protein: '', veg: [], pasta: '', finish: [] };

// Bowl units. The bowl stands on y = 0; the rim is at H.
const RIM = 2.0,
  FOOT = 0.95,
  H = 1.25,
  WALL = 0.16,
  INNER_FLOOR = 0.24,
  SAUCE_LEVEL = 0.86,
  GAP = 0.95; // layer spacing when the bowl lifts apart
const innerRadius = (y: number) => {
  const t = Math.min(1, Math.max(0, (y - INNER_FLOOR) / (H - INNER_FLOOR)));
  const a = Math.acos(1 - t);
  return FOOT - 0.12 + (RIM - WALL - (FOOT - 0.12)) * Math.sin(a) ** 0.85;
};
const HEAP_R = innerRadius(SAUCE_LEVEL) - 0.12;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
function bounce(t: number) {
  t = clamp01(t);
  if (t < 0.62) return (t / 0.62) ** 2;
  const u = (t - 0.62) / 0.38;
  return 1 - Math.sin(u * Math.PI) * 0.14 * (1 - u);
}
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
// Seeded random: a recipe always lands the same way.
function seeded(seed: string) {
  let s = 2166136261;
  for (const ch of seed) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// The bowl's profile: outer wall, rounded lip, inner wall. Returns the points
// and how many belong to the glazed outside.
function bowlProfile() {
  const p: Vector2[] = [new Vector2(0.001, 0), new Vector2(FOOT - 0.05, 0)];
  p.push(new Vector2(FOOT, 0.04), new Vector2(FOOT - 0.02, 0.12));
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 0.5;
    p.push(
      new Vector2(FOOT + (RIM - FOOT) * Math.sin(a) ** 0.85, 0.12 + (H - 0.12) * (1 - Math.cos(a))),
    );
  }
  const glazed = p.length + 3;
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    p.push(new Vector2(RIM - WALL / 2 + (Math.cos(a) * WALL) / 2, H + Math.sin(a) * 0.07));
  }
  for (let i = N; i >= 0; i--) {
    const a = (i / N) * Math.PI * 0.5;
    const r = FOOT - 0.12 + (RIM - WALL - (FOOT - 0.12)) * Math.sin(a) ** 0.85;
    p.push(new Vector2(Math.max(0.001, r), INNER_FLOOR + (H - INNER_FLOOR) * (1 - Math.cos(a))));
  }
  p.push(new Vector2(0.001, INNER_FLOOR));
  return { points: p, glazed };
}

// Pasta shapes ----------------------------------------------------------------
function tube(radius: number, length: number, ridges: number, depth: number, cut: number) {
  const g = new CylinderGeometry(radius, radius, length, 22, 6, true);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const r = 1 + depth * Math.cos(Math.atan2(z, x) * ridges);
    // A diagonal cut at both ends, so penne looks like penne.
    const end = Math.min(1, Math.abs(y) / (length / 2));
    pos.setXYZ(i, x * r, y + x * cut * end, z * r);
  }
  g.computeVertexNormals();
  return g;
}
class Helix extends Curve<Vector3> {
  constructor(private phase = 0) {
    super();
  }
  getPoint(t: number, v = new Vector3()) {
    const a = t * Math.PI * 2 * 3 + this.phase;
    return v.set(Math.cos(a) * 0.065, (t - 0.5) * 0.56, Math.sin(a) * 0.065);
  }
}
// Two strands twisted together: fusilli, not a spring.
function fusilli() {
  const a = new TubeGeometry(new Helix(0), 90, 0.05, 8, false);
  const b = new TubeGeometry(new Helix(Math.PI), 90, 0.05, 8, false);
  const merged = new BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const x = a.getAttribute(name).array as Float32Array,
      y = b.getAttribute(name).array as Float32Array;
    const out = new Float32Array(x.length + y.length);
    out.set(x);
    out.set(y, x.length);
    merged.setAttribute(name, new Float32BufferAttribute(out, a.getAttribute(name).itemSize));
  }
  const offset = a.getAttribute('position').count;
  const ia = [...a.getIndex()!.array],
    ib = [...b.getIndex()!.array].map((i) => i + offset);
  merged.setIndex([...ia, ...ib]);
  a.dispose();
  b.dispose();
  return merged;
}
function farfalle() {
  // A pinched bow-tie with real thickness and frilly ends, gently bent.
  const w = 0.27,
    h = 0.18,
    pinch = 0.035;
  const s = new Shape();
  s.moveTo(-w, -h);
  s.quadraticCurveTo(-w * 0.4, -h * 0.9, 0, -pinch);
  s.quadraticCurveTo(w * 0.4, -h * 0.9, w, -h);
  for (let i = 1; i <= 6; i++) s.lineTo(w + (i % 2 ? 0.03 : 0), -h + (2 * h * i) / 6);
  s.quadraticCurveTo(w * 0.4, h * 0.9, 0, pinch);
  s.quadraticCurveTo(-w * 0.4, h * 0.9, -w, h);
  for (let i = 1; i <= 6; i++) s.lineTo(-w - (i % 2 ? 0.03 : 0), h - (2 * h * i) / 6);
  const g = new ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -0.015);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i);
    // Wings lift and ripple, the middle stays pinched.
    pos.setZ(i, pos.getZ(i) + 0.9 * x * x * Math.sign(y || 1) * 0.12 + 0.02 * Math.sin(y * 34) * Math.min(1, Math.abs(x) / 0.15));
  }
  g.computeVertexNormals();
  return g;
}
function shell() {
  const g = new SphereGeometry(0.2, 22, 12, 0, Math.PI * 1.3, 0.2, Math.PI * 0.75);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const r = 1 + 0.05 * Math.cos(Math.atan2(y, x) * 14);
    pos.setXYZ(i, x * r, y * r * 0.8, z * 1.15);
  }
  g.computeVertexNormals();
  return g;
}
function pastaGeometry(kind: string): BufferGeometry {
  if (kind === 'rigatoni') return tube(0.15, 0.56, 12, 0.08, 0);
  if (kind === 'macaroni') {
    const g = new TorusGeometry(0.2, 0.075, 10, 18, Math.PI * 0.75);
    g.center();
    return g;
  }
  if (kind === 'fusilli') return fusilli();
  if (kind === 'farfalle') return farfalle();
  if (kind === 'conchiglie') return shell();
  return tube(0.11, 0.62, 9, 0.06, 0.9);
}

function leafShape(size: number) {
  const s = new Shape();
  s.moveTo(0, -size);
  s.quadraticCurveTo(size * 0.85, -size * 0.1, 0, size);
  s.quadraticCurveTo(-size * 0.85, -size * 0.1, 0, -size);
  const g = new ShapeGeometry(s, 8);
  // A gentle curl, so leaves never look like paper.
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, (pos.getX(i) / size) ** 2 * size * 0.35);
  g.computeVertexNormals();
  return g;
}
function mushroomSlice() {
  const s = new Shape();
  s.moveTo(-0.05, -0.16);
  s.lineTo(0.05, -0.16);
  s.lineTo(0.06, -0.02);
  s.quadraticCurveTo(0.2, -0.04, 0.2, 0.04);
  s.quadraticCurveTo(0.18, 0.16, 0, 0.17);
  s.quadraticCurveTo(-0.18, 0.16, -0.2, 0.04);
  s.quadraticCurveTo(-0.2, -0.04, -0.06, -0.02);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
}

type Spec = {
  geometry: () => BufferGeometry;
  colours: string[];
  count: number;
  rough?: number;
  gloss?: number;
  // How far below the heap surface pieces sit (0 = on top), and their size range.
  sink?: number;
  scale?: [number, number];
  flat?: boolean;
  spread?: number;
};
// Every ingredient the builder offers has a model here.
const SPECS: Record<string, Spec> = {
  // proteins
  chicken: { geometry: () => new RoundedBoxGeometry(0.28, 0.17, 0.21, 2, 0.06), colours: ['#d99a52', '#c98a45', '#e3aa62'], count: 13, gloss: 0.5 },
  beef: { geometry: () => new RoundedBoxGeometry(0.42, 0.06, 0.11, 2, 0.025), colours: ['#6b2e1c', '#7c3a22'], count: 14, gloss: 0.8, rough: 0.3 },
  lamb: { geometry: () => new IcosahedronGeometry(0.15, 1).scale(1.2, 0.85, 1), colours: ['#7a3b25', '#8b4a2c', '#6c321f'], count: 12, gloss: 0.7, rough: 0.35 },
  mince: { geometry: () => new IcosahedronGeometry(0.065, 0), colours: ['#6e3420', '#7d3f26', '#5d2b19'], count: 46, gloss: 0.6, spread: 1 },
  // veggies
  mushrooms: { geometry: mushroomSlice, colours: ['#cfae88', '#bf9a72'], count: 12, rough: 0.6 },
  peppers: { geometry: () => new CylinderGeometry(0.26, 0.26, 0.09, 12, 1, true, 0, 1.9), colours: ['#e0301e', '#3f8f2a', '#f2b51c'], count: 15, gloss: 1, rough: 0.22 },
  sweetcorn: { geometry: () => new SphereGeometry(0.055, 10, 8).scale(1, 0.7, 0.85), colours: ['#f4c430', '#f7d046'], count: 40, gloss: 0.8, rough: 0.3, spread: 1 },
  spinach: { geometry: () => leafShape(0.19), colours: ['#2f6b2a', '#3b7d31'], count: 13, gloss: 0.6, rough: 0.35 },
  onion: { geometry: () => new TorusGeometry(0.19, 0.035, 8, 22, Math.PI), colours: ['#a8396b', '#b8517e'], count: 13, gloss: 0.8, rough: 0.3 },
  olives: { geometry: () => new TorusGeometry(0.065, 0.04, 8, 16), colours: ['#2a2026', '#6b7d2c'], count: 15, gloss: 1, rough: 0.2 },
  tomatoes: { geometry: () => new SphereGeometry(0.13, 18, 12), colours: ['#e1261b', '#d01f15'], count: 8, gloss: 1, rough: 0.12 },
  jalapenos: { geometry: () => new TorusGeometry(0.075, 0.035, 8, 16), colours: ['#3f8f2a', '#4c9c33'], count: 13, gloss: 0.9, rough: 0.25 },
  // finishes (sprinkled from above)
  cheese: { geometry: () => new BoxGeometry(0.026, 0.026, 0.12), colours: ['#fff3c8', '#ffeab0'], count: 90, rough: 0.7, spread: 0.9 },
  oregano: { geometry: () => new BoxGeometry(0.045, 0.006, 0.035), colours: ['#4f6b2a', '#5d7a32'], count: 80, rough: 0.8, spread: 0.95 },
  chilli: { geometry: () => new BoxGeometry(0.04, 0.008, 0.04), colours: ['#c41d12', '#d9301a'], count: 55, rough: 0.6, spread: 0.95 },
  basil: { geometry: () => leafShape(0.17), colours: ['#2f7d32', '#3a8c3a'], count: 6, gloss: 0.8, rough: 0.3, flat: true, spread: 0.6 },
};

type Item = {
  a: number;
  f: number;
  sink: number;
  lift: number;
  scale: number;
  quat: Quaternion;
  axis: Vector3;
  delay: number;
  from: Vector3;
  pos: Vector3;
  target: Vector3;
};
type Anim = 'drop' | 'sprinkle' | 'tumble' | 'settle' | 'leave' | 'none';
type Layer = 'sauce' | 'pasta' | 'protein' | 'veg' | 'finish';

export async function createBowlScene(
  canvas: HTMLCanvasElement,
  { mobile, glaze, band }: { mobile: boolean; glaze: string; band: string },
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !mobile || devicePixelRatio < 2,
    alpha: true,
    powerPreference: 'default',
  });
  renderer.outputColorSpace = SRGBColorSpace;
  // Neutral tone mapping keeps tomato red red (filmic curves turn it pink).
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.34;
  const camera = new OrthographicCamera(-1, 1, 1, -1, -4000, 4000);
  camera.position.set(0, 0, 10);
  scene.add(new HemisphereLight('#fff0d8', '#b0603a', 1.1));
  const key = new DirectionalLight('#ffe2b8', 2.3);
  key.position.set(-3, 6, 4);
  scene.add(key);
  const rim = new DirectionalLight('#ffd2a8', 1.1);
  rim.position.set(4, 3, -4);
  scene.add(rim);

  const disposables: { dispose(): void }[] = [env];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const physical = (colour: string, extra: Record<string, unknown> = {}) =>
    keep(new MeshPhysicalMaterial({ color: new Color(colour), roughness: 0.4, ...extra }));

  // rig follows the page; tilter leans the bowl towards us; spinner turns it.
  const rig = new Group();
  const tilter = new Group();
  const spinner = new Group();
  const tosser = new Group();
  rig.add(tilter);
  tilter.add(spinner);
  spinner.add(tosser);
  scene.add(rig);

  // A soft contact shadow, painted once into a small canvas.
  const paint = (size: number, stops: [number, string][]) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [at, colour] of stops) g.addColorStop(at, colour);
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    return keep(new CanvasTexture(c));
  };
  const shadow = new Mesh(
    keep(new PlaneGeometry(5.4, 5.4)),
    keep(
      new MeshBasicMaterial({
        map: paint(128, [
          [0, 'rgba(60,15,10,0.5)'],
          [0.55, 'rgba(60,15,10,0.2)'],
          [1, 'rgba(60,15,10,0)'],
        ]),
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  tilter.add(shadow);

  // The bowl: glazed outside, cream inside, clear glossy coat over both.
  const { points, glazed } = bowlProfile();
  const SEG = mobile ? 56 : 80;
  const lathe = keep(new LatheGeometry(points, SEG));
  const outside = new Color(glaze),
    inside = new Color('#fbf1dc');
  const colours: number[] = [];
  for (let s = 0; s <= SEG; s++)
    points.forEach((_, j) => {
      const c = j < glazed ? outside : inside;
      colours.push(c.r, c.g, c.b);
    });
  lathe.setAttribute('color', new Float32BufferAttribute(colours, 3));
  const ceramic = keep(
    new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }),
  );
  tosser.add(new Mesh(lathe, ceramic));
  const stripe = new Mesh(
    keep(new TorusGeometry(RIM - 0.03, 0.03, 8, 96)),
    physical(band, { roughness: 0.3, clearcoat: 1 }),
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = H - 0.15;
  tosser.add(stripe);

  // One group per layer, bottom to top, so the bowl can lift apart.
  const order: Layer[] = ['sauce', 'pasta', 'protein', 'veg', 'finish'];
  const groups = Object.fromEntries(
    order.map((name) => {
      const g = new Group();
      tosser.add(g);
      return [name, g];
    }),
  ) as Record<Layer, Group>;

  // Sauce: a domed, glossy pool. Its level rises when it is poured.
  const sauceGeo = keep(new CircleGeometry(1, 64));
  {
    const pos = sauceGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i);
      pos.setZ(i, 0.1 * (1 - (x * x + y * y)) + 0.014 * Math.sin(x * 7) * Math.cos(y * 6));
    }
    sauceGeo.computeVertexNormals();
  }
  const sauceMat = physical('#b8200f', { roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.06 });
  const sauce = new Mesh(sauceGeo, sauceMat);
  sauce.rotation.x = -Math.PI / 2;
  groups.sauce.add(sauce);
  // The pour: a ribbon of sauce from above that thins out.
  const pour = new Mesh(keep(new CylinderGeometry(0.11, 0.16, 1, 16, 1, true)), sauceMat);
  pour.visible = false;
  groups.sauce.add(pour);

  const pastaMat = physical('#f0b03a', {
    roughness: 0.38,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
    sheen: 0.25,
    sheenColor: new Color('#ffe2a0'),
    side: DoubleSide,
  });

  // Steam: soft sprites drifting up, painted once.
  const steamTex = paint(64, [
    [0, 'rgba(255,255,255,0.6)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const puffs: Sprite[] = [];
  const steamRand = seeded('steam');
  for (let i = 0; i < (mobile ? 6 : 9); i++) {
    const material = keep(new SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }));
    const p = new Sprite(material);
    p.userData = { phase: i / (mobile ? 6 : 9), x: (steamRand() - 0.5) * 1.6, z: (steamRand() - 0.5) * 0.9 };
    tilter.add(p);
    puffs.push(p);
  }

  // Batches: one instanced mesh per ingredient in the bowl.
  type Batch = {
    id: string;
    layer: Layer;
    mesh: InstancedMesh;
    items: Item[];
    anim: Anim;
    start: number;
    spec: Spec;
    pasta?: boolean;
  };
  const batches = new Map<string, Batch>();
  const geometries = new Map<string, BufferGeometry>();
  const materials = new Map<string, Material>();
  const density = mobile ? 0.6 : 1;
  let clock = 0;
  const recipe: Recipe = { ...EMPTY, veg: [], finish: [] };
  const state = {
    sauceLevel: 0,
    sauceTarget: 0,
    sauceColour: new Color('#b8200f'),
    pourUntil: 0,
    tossAt: -10,
  };

  // Height of the food surface at radius r: a heap when there is pasta,
  // floating on the sauce when there isn't.
  const surface = (r: number) => {
    const base = recipe.sauce ? SAUCE_LEVEL : INNER_FLOOR + 0.05;
    if (!recipe.pasta) return base + 0.03;
    return SAUCE_LEVEL + 0.12 + 0.52 * (1 - (r / HEAP_R) ** 2);
  };
  const v = new Vector3();
  function place(item: Item, batch: Batch, out: Vector3) {
    const r = item.f * HEAP_R * (batch.spec.spread ?? 0.88);
    const s = surface(r);
    const depth = batch.pasta ? item.sink * (s - SAUCE_LEVEL) : 0;
    return out.set(Math.cos(item.a) * r, s - depth + item.lift, Math.sin(item.a) * r);
  }
  const matrix = new Matrix4(),
    scaleV = new Vector3(),
    spinQ = new Quaternion();

  function makeBatch(id: string, layer: Layer, spec: Spec, anim: Anim, pasta = false) {
    if (!geometries.has(id)) geometries.set(id, keep(spec.geometry()));
    const material = pasta
      ? pastaMat
      : (materials.get(id) ??
        materials
          .set(
            id,
            physical('#ffffff', {
              roughness: spec.rough ?? 0.45,
              clearcoat: spec.gloss ?? 0,
              clearcoatRoughness: 0.15,
              side: DoubleSide,
            }),
          )
          .get(id)!);
    const count = Math.max(4, Math.round(spec.count * density));
    const mesh = new InstancedMesh(geometries.get(id)!, material, count);
    mesh.frustumCulled = false;
    const rand = seeded(id);
    const items: Item[] = [];
    const colour = new Color();
    for (let i = 0; i < count; i++) {
      const quat = new Quaternion();
      if (spec.flat) quat.setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2 + (rand() - 0.5) * 0.5);
      else
        quat.setFromAxisAngle(
          new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
          rand() * Math.PI * 2,
        );
      if (spec.flat) quat.premultiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rand() * 6.28));
      const item: Item = {
        a: rand() * Math.PI * 2,
        f: Math.sqrt(rand()),
        sink: pasta ? rand() ** 1.6 * 0.6 : 0,
        lift: pasta ? 0 : (rand() - 0.3) * 0.08,
        scale: (spec.scale?.[0] ?? 0.88) + rand() * ((spec.scale?.[1] ?? 1.12) - (spec.scale?.[0] ?? 0.88)),
        quat,
        axis: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
        delay: 0,
        from: new Vector3(),
        pos: new Vector3(),
        target: new Vector3(),
      };
      const batch = { spec, pasta } as Batch;
      place(item, batch, item.target);
      item.pos.copy(item.target);
      // Stagger so things land one after another, not as a block.
      item.delay =
        anim === 'sprinkle' ? rand() * 0.9 : anim === 'tumble' ? rand() * 0.55 : (i / count) * 0.35;
      items.push(item);
      colour.set(spec.colours[i % spec.colours.length]);
      mesh.setColorAt(i, colour);
    }
    const batch: Batch = { id, layer, mesh, items, anim, start: clock, spec, pasta };
    groups[layer].add(mesh);
    batches.set(id, batch);
    writeBatch(batch, anim === 'none' ? 1 : 0);
    return batch;
  }

  function writeBatch(batch: Batch, progress: number) {
    const t = clock - batch.start;
    let moving = false;
    batch.items.forEach((item, i) => {
      let k = 1,
        s = item.scale,
        spin = 0;
      const p = item.pos;
      if (batch.anim === 'leave') {
        k = clamp01(t / 0.2);
        s *= 1 - easeOut(k);
        p.copy(item.target);
      } else if (batch.anim === 'drop' || batch.anim === 'tumble') {
        const dur = batch.anim === 'tumble' ? 0.75 : 0.6;
        k = progress >= 1 ? 1 : clamp01((t - item.delay) / dur);
        const fall = 1 - bounce(k);
        p.copy(item.target).y += fall * (batch.anim === 'tumble' ? 3.2 : 2.6);
        spin = (1 - easeOut(k)) * (batch.anim === 'tumble' ? 7 : 3);
        if (k === 0) s = 0;
      } else if (batch.anim === 'sprinkle') {
        k = progress >= 1 ? 1 : clamp01((t - item.delay) / 0.7);
        p.copy(item.target).y += (1 - k * k) * 3.4;
        p.x += Math.sin((1 - k) * 5 + i) * 0.12 * (1 - k);
        spin = (1 - k) * 5;
        if (k === 0) s = 0;
      } else if (batch.anim === 'settle') {
        k = clamp01((t - item.delay * 0.3) / 0.55);
        const e = easeOut(k);
        p.lerpVectors(item.from, item.target, e).y += Math.sin(k * Math.PI) * 0.7;
        spin = Math.sin(k * Math.PI) * 2;
      } else p.copy(item.target);
      if (k < 1) moving = true;
      spinQ.setFromAxisAngle(item.axis, spin).multiply(item.quat);
      matrix.compose(p, spinQ, scaleV.setScalar(Math.max(0.0001, s)));
      batch.mesh.setMatrixAt(i, matrix);
    });
    batch.mesh.instanceMatrix.needsUpdate = true;
    if (!moving && batch.anim !== 'none') {
      if (batch.anim === 'leave') {
        groups[batch.layer].remove(batch.mesh);
        batch.mesh.dispose();
      } else batch.anim = 'none';
    }
    return moving;
  }

  // Everything already in the bowl moves to its new place (after a toss, or
  // when pasta is taken out again).
  function relayout(animate: boolean) {
    for (const batch of batches.values()) {
      if (batch.anim === 'leave') continue;
      for (const item of batch.items) {
        item.from.copy(item.pos);
        place(item, batch, item.target);
      }
      if (animate && batch.anim === 'none') {
        batch.anim = 'settle';
        batch.start = clock;
      } else if (!animate) {
        batch.anim = 'none';
        writeBatch(batch, 1);
      }
    }
  }

  function setIngredient(id: string, layer: Layer, on: boolean, animate: boolean, anim: Anim, pasta = false) {
    const key = pasta ? 'pasta:' + id : id;
    const existing = batches.get(key);
    if (on && !existing) {
      const spec = pasta ? { geometry: () => pastaGeometry(id), colours: ['#ffffff', '#fff3e0', '#ffeacc'], count: id === 'farfalle' ? 62 : 92 } : SPECS[id];
      if (spec) makeBatch(key, layer, spec, animate ? anim : 'none', pasta);
    } else if (!on && existing) {
      batches.delete(key);
      if (animate) {
        existing.anim = 'leave';
        existing.start = clock;
        leaving.add(existing);
      } else {
        groups[layer].remove(existing.mesh);
        existing.mesh.dispose();
      }
    }
  }
  const leaving = new Set<Batch>();

  function setRecipe(next: Recipe, animate = false) {
    const prev = { ...recipe, veg: [...recipe.veg], finish: [...recipe.finish] };
    Object.assign(recipe, { ...next, veg: [...next.veg], finish: [...next.finish] });
    // Sauce
    const sauceColour = new Color(SAUCE_COLOURS[next.sauce] ?? '#b8200f');
    if (next.heat === 'hot') sauceColour.lerp(new Color('#8a1408'), 0.18);
    if (next.heat === 'medium') sauceColour.lerp(new Color('#8a1408'), 0.08);
    state.sauceColour.copy(sauceColour);
    state.sauceTarget = next.sauce ? SAUCE_LEVEL : 0;
    if (!animate) {
      state.sauceLevel = state.sauceTarget;
      sauceMat.color.copy(sauceColour);
    } else if (next.sauce && !prev.sauce) state.pourUntil = clock + 0.8;
    // Protein ("none" adds nothing)
    for (const id of ['chicken', 'beef', 'lamb', 'mince'])
      setIngredient(id, 'protein', next.protein === id, animate, 'drop');
    for (const id of Object.keys(SPECS).filter((k) => VEG.has(k)))
      setIngredient(id, 'veg', next.veg.includes(id), animate, 'drop');
    for (const id of ['cheese', 'oregano', 'chilli', 'basil'])
      setIngredient(id, 'finish', next.finish.includes(id), animate, 'sprinkle');
    // Pasta last: it changes where everything else sits.
    for (const id of PASTAS) setIngredient(id, 'pasta', next.pasta === id, animate, 'tumble', true);
    if (prev.pasta !== next.pasta || prev.sauce !== next.sauce) {
      if (animate && next.pasta && !prev.pasta) state.tossAt = clock + 0.55;
      relayout(animate);
    }
  }

  // Projected extents of the bowl at a tilt, in bowl units: [minY, maxY, halfWidth].
  function extents(tilt: number, explode: number) {
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    const proj = (y: number, z: number) => y * c - z * s;
    const top = H + 0.75 + explode * GAP * 5;
    const minY = Math.min(proj(0, FOOT), proj(H + 0.07, RIM));
    const maxY = Math.max(proj(H + 0.07, -RIM), proj(top, 0) + 0.2);
    return [minY - 0.05, maxY, RIM + 0.1] as const;
  }

  const pose: Pose = { x: 0, y: 0, scale: 100, spin: 0.4, tilt: 0.6, visible: 0 };
  const look: Look = { explode: 0, steam: 1, drift: 0 };
  let width = 1,
    height = 1;

  function apply() {
    rig.position.set(pose.x, pose.y, 0);
    rig.scale.setScalar(pose.scale * (0.9 + 0.1 * pose.visible));
    rig.visible = pose.visible > 0.02;
    tilter.rotation.x = pose.tilt;
    spinner.rotation.y = pose.spin;
    // Layers lift apart, the sauce included; the bowl stays put.
    order.forEach((name, i) => (groups[name].position.y = look.explode * GAP * (i + 1)));
  }

  function update(dt: number, goal: Pose, k = 9) {
    clock += dt;
    let moving = false;
    for (const key of Object.keys(goal) as (keyof Pose)[]) {
      const next = damp(pose[key], goal[key], key === 'visible' ? 5 : k, dt);
      if (Math.abs(next - goal[key]) > (key === 'scale' ? 0.05 : 0.0008)) moving = true;
      pose[key] = next;
    }
    // Sauce level and colour.
    state.sauceLevel = damp(state.sauceLevel, state.sauceTarget, 4.5, dt);
    if (Math.abs(state.sauceLevel - state.sauceTarget) > 0.002) moving = true;
    if (!sauceMat.color.equals(state.sauceColour)) {
      sauceMat.color.lerp(state.sauceColour, 1 - Math.exp(-7 * dt));
      moving = true;
    }
    const level = Math.max(0.0001, state.sauceLevel);
    sauce.visible = level > INNER_FLOOR - 0.02;
    const r = innerRadius(Math.max(INNER_FLOOR, level)) - 0.02;
    sauce.scale.set(r, r, 1);
    sauce.position.y = Math.max(INNER_FLOOR + 0.01, level);
    // Pasta picks up some of the sauce colour, so it looks coated.
    const coat = new Color('#f0b03a').lerp(sauceMat.color, recipe.sauce ? 0.3 : 0);
    pastaMat.color.copy(coat);
    // The pour stream.
    const pouring = clock < state.pourUntil;
    pour.visible = pouring;
    if (pouring) {
      const left = (state.pourUntil - clock) / 0.8;
      const bottom = Math.max(INNER_FLOOR, level);
      const length = 3.2;
      pour.scale.set(Math.max(0.15, left), length, Math.max(0.15, left));
      pour.position.set(-0.25, bottom + length / 2, 0.1);
      moving = true;
    }
    // One quick toss when the pasta goes in.
    const toss = clock - state.tossAt;
    if (toss >= 0 && toss < 0.6) {
      const u = toss / 0.6;
      tosser.position.y = Math.sin(u * Math.PI) * 0.45;
      tosser.rotation.z = Math.sin(u * Math.PI * 2) * 0.12;
      moving = true;
    } else {
      tosser.position.y = 0;
      tosser.rotation.z = 0;
    }
    for (const batch of batches.values())
      if (batch.anim !== 'none' && writeBatch(batch, 0)) moving = true;
    // Batches on their way out are dropped from the set once they have gone.
    for (const batch of leaving) {
      if (writeBatch(batch, 0)) moving = true;
      else leaving.delete(batch);
    }
    // Steam rises while anything is on screen; it drifts with scrolling.
    const steamOn = look.steam * (recipe.sauce || recipe.pasta ? 1 : 0.35);
    puffs.forEach((p) => {
      const u = (clock * 0.22 + p.userData.phase) % 1;
      p.position.set(
        p.userData.x * (1 + u * 0.5) + Math.sin(u * 6 + p.userData.phase * 9) * 0.2 + look.drift * u * 1.2,
        H + 0.5 + u * 2.3,
        p.userData.z,
      );
      p.scale.setScalar(0.5 + u * 1.3);
      p.material.opacity = steamOn * 0.24 * Math.sin(u * Math.PI) * (1 - look.explode);
    });
    apply();
    return moving;
  }

  function render() {
    renderer.render(scene, camera);
  }
  function resize(w: number, h: number, dpr: number) {
    width = w;
    height = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
  }
  // Where each layer's right-hand edge is on screen, top layer first, in CSS px.
  function layerPoints() {
    apply();
    scene.updateMatrixWorld(true);
    return [...order].reverse().map((name) => {
      const y = name === 'sauce' ? SAUCE_LEVEL : name === 'pasta' ? SAUCE_LEVEL + 0.35 : SAUCE_LEVEL + 0.6;
      v.set(HEAP_R * 0.95, y, 0);
      groups[name].localToWorld(v);
      v.project(camera);
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
    });
  }
  async function prepare() {
    apply();
    await renderer.compileAsync(scene, camera);
  }
  function dispose() {
    for (const batch of [...batches.values(), ...leaving]) batch.mesh.dispose();
    for (const m of materials.values()) m.dispose();
    for (const d of disposables) d.dispose();
    renderer.dispose();
  }
  apply();
  return { pose, look, setRecipe, update, render, resize, layerPoints, extents, prepare, dispose };
}

const SAUCE_COLOURS: Record<string, string> = {
  garlic: '#f1dcae',
  peri: '#d9461f',
  tomato: '#b8200f',
  arrabbiata: '#a51d12',
  pesto: '#5f8f2c',
  cheese: '#f3c965',
};
const VEG = new Set(['mushrooms', 'peppers', 'sweetcorn', 'spinach', 'onion', 'olives', 'tomatoes', 'jalapenos']);
const PASTAS = ['penne', 'macaroni', 'fusilli', 'farfalle', 'rigatoni', 'conchiglie'];
export type BowlScene = Awaited<ReturnType<typeof createBowlScene>>;
