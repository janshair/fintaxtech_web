// The Bramble & Edge garden plot, built entirely in code: one floating square
// of back garden with a bit of brick house wall and a back door, a fence line
// with a gate, a lawn, a hedge, a border and room for a patio and decking.
// Everything is Lambert-lit primitives, instanced where there are many (grass,
// weeds, slabs, boards, plants), plus small canvas-drawn textures (bricks,
// soil, mown stripes, crushed stone). No downloaded models, textures or HDRIs.
//
// Plot space: the top of the soil is y = 0, x and z run from -5 to 5. The
// house wall is on the back edge (z = -5), the fence and gate on the right
// (x = 5). The world group is measured in CSS pixels at the focal plane, so
// the controller can place the plot over any HTML box.
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LAYOUT, PATH } from './layout';

export type FeatureId = 'lawn' | 'patio' | 'decking' | 'fencing' | 'planting' | 'path' | 'raised';
export type PatioTone = 'sandstone' | 'grey' | 'charcoal';
export type DeckTone = 'natural' | 'grey';
export type FenceStyle = 'closeboard' | 'slatted' | 'trellis';
export type Mood = 'cottage' | 'cool' | 'bright';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type PartId = 'lawn' | 'hedge' | 'weeds' | 'borders' | 'leaves' | 'fence';
export type Show = 'plot' | 'layers';
export const FEATURES: FeatureId[] = [
  'lawn',
  'patio',
  'decking',
  'fencing',
  'planting',
  'path',
  'raised',
];
export const PARTS: PartId[] = ['lawn', 'hedge', 'weeds', 'borders', 'leaves', 'fence'];

const PATIO: Record<PatioTone, string> = {
  sandstone: '#d4b487',
  grey: '#a9a8a1',
  charcoal: '#5a5b5f',
};
const DECK: Record<DeckTone, string> = { natural: '#b97c47', grey: '#938d86' };
const C = {
  soil: '#5a3d2a',
  soilSide: '#7a5435',
  soilDeep: '#5f4129',
  grassBase: '#2c5124',
  grassTip: '#7fae4c',
  grassDry: '#c2b15e',
  fresh: '#8cc456',
  hedge: '#2f5a2f',
  hedgeLight: '#4d8040',
  frame: '#f6f1e6',
  door: '#2f5f73',
  oldFence: '#8a6a4b',
  newFence: '#b5875a',
  oldSlab: '#bdb19c',
  moss: '#6d7d38',
  stone: '#cdc3b1',
  sleeper: '#7d5a3c',
  trunk: '#6b4a33',
  foxglove: '#d9457a',
};

// Where each service points on the plot.
const SPOTS: Record<string, readonly number[]> = {
  mowing: LAYOUT.lawn,
  leaves: LAYOUT.lawn,
  turf: LAYOUT.lawn,
  hedges: [-5.1, -1.5, -3.95, 3.6],
  borders: LAYOUT.border,
  weeding: [-4.85, -4.85, -0.75, -1.75],
  patios: LAYOUT.patio,
  decking: LAYOUT.deck,
  fencing: [4.45, -5.0, 5.15, 5.0],
  planting: LAYOUT.border,
  paths: [-1.2, -1.45, 4.4, 3.2],
};

// Layer model for "Under the patio", bottom to top: ground, membrane,
// sub-base, bedding mortar, slabs. Thicknesses are for looks, not a spec.
const LAYER_H = [0.85, 0.05, 0.42, 0.13, 0.14];
const LAYER_GAP = 0.6;
const CORNER = 3.1;

const inRect = (x: number, z: number, r: readonly number[], pad = 0) =>
  x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeBack = (t: number) => {
  if (t <= 0) return 0;
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};
// Falls, lands, one small bounce.
const drop = (t: number) => {
  if (t < 0.62) return (t / 0.62) ** 2;
  const u = (t - 0.62) / 0.38;
  return 1 - Math.sin(u * Math.PI) * 0.12 * (1 - u);
};
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const breathe = () => new Promise((r) => requestAnimationFrame(() => r(null)));

const lambert = (color: string, extra: Partial<MeshLambertMaterial> = {}) =>
  Object.assign(new MeshLambertMaterial({ color }), extra);
function mesh(geometry: BufferGeometry, material: Material, x = 0, y = 0, z = 0, cast = true) {
  const m = new Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}
const box = (w: number, h: number, d: number, r = 0.03) =>
  r ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d);
const tiny = 0.0001;

// A grass blade: a tapered strip one unit tall. Its normals point up, so it
// lights like the ground it grows from instead of flickering edge-on.
function bladeGeometry(segments = 4) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < segments; i++) {
    const w = 0.5 * (1 - i / segments) ** 0.8;
    pos.push(-w, i / segments, 0, w, i / segments, 0);
  }
  pos.push(0, 1, 0);
  for (let i = 0; i < segments - 1; i++) {
    const a = 2 * i;
    idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const a = 2 * (segments - 1);
  idx.push(a, a + 1, 2 * segments);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const normals = new Float32Array(pos.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setIndex(idx);
  return g;
}

function canvas(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}
function texture(c: HTMLCanvasElement, repeat = false) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
function speckleCanvas(
  size: number,
  base: string,
  colours: string[],
  n: number,
  seed: number,
  r0: number,
  r1: number,
) {
  const [c, x] = canvas(size);
  x.fillStyle = base;
  x.fillRect(0, 0, size, size);
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    x.fillStyle = colours[Math.floor(r() * colours.length)];
    x.beginPath();
    x.ellipse(
      r() * size,
      r() * size,
      r0 + r() * (r1 - r0),
      r0 + r() * (r1 - r0) * 0.7,
      r() * 3,
      0,
      Math.PI * 2,
    );
    x.fill();
  }
  return [c, x] as const;
}

const SEASONS: Record<
  Season,
  {
    tip: string;
    sun: string;
    sunI: number;
    sky: string;
    ground: string;
    tree: string[];
    frost: number;
    apples: boolean;
  }
> = {
  spring: {
    tip: '#8fbb52',
    sun: '#fff4df',
    sunI: 2.6,
    sky: '#e4f1f2',
    ground: '#6a5a3c',
    tree: ['#f3c6d3', '#7bb25a', '#e9a9bd'],
    frost: 0,
    apples: false,
  },
  summer: {
    tip: C.grassTip,
    sun: '#fff0d4',
    sunI: 2.7,
    sky: '#e2f0f4',
    ground: '#6a5a3c',
    tree: ['#3f7a3a', '#5a9142', '#2f6532'],
    frost: 0,
    apples: true,
  },
  autumn: {
    tip: '#b9a24e',
    sun: '#ffd9a6',
    sunI: 2.5,
    sky: '#f2e6d6',
    ground: '#6a4a32',
    tree: ['#d08a2c', '#b8562a', '#c99a35'],
    frost: 0,
    apples: true,
  },
  winter: {
    tip: '#9fb39a',
    sun: '#e8eefc',
    sunI: 2.0,
    sky: '#e6eef6',
    ground: '#5a5a5a',
    tree: ['#4f6b4a', '#5f7a58', '#45603f'],
    frost: 0.55,
    apples: false,
  },
};

export type GardenLook = {
  tidy: number; // 0 overgrown, 1 tidy: drives the mower sweep across the plot
  parts: Record<PartId, number>; // which jobs are done, 0..1 each
  size: number; // plot scale
  features: Record<FeatureId, number>; // 0..1 build progress each
  explode: number; // "Under the patio": 0 together, 1 apart
  highlight: number; // ring strength
};
export type Choices = {
  patio: PatioTone;
  deck: DeckTone;
  fence: FenceStyle;
  mood: Mood;
  season: Season;
  spot: string; // service the ring points at, or ''
  show: Show;
  activeLayer: number;
};
const zeroFeatures = () =>
  Object.fromEntries(FEATURES.map((f) => [f, 0])) as Record<FeatureId, number>;
const fullParts = () => Object.fromEntries(PARTS.map((p) => [p, 1])) as Record<PartId, number>;

export type Placement = {
  x: number;
  y: number;
  scale: number;
  spin: number;
  tilt: number;
  visible: number;
};
export type Bounds = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };

export class Garden {
  renderer: WebGLRenderer;
  scene = new Scene();
  camera = new PerspectiveCamera(22, 1, 1, 10);
  world = new Group(); // placed over an HTML box
  plotHolder = new Group(); // pops in and out, bobs gently
  plot = new Group(); // scaled by garden size
  layersHolder = new Group();
  // `look` eases towards `goal`; `choices` apply at once.
  look: GardenLook = {
    tidy: 0,
    parts: fullParts(),
    size: 1,
    features: zeroFeatures(),
    explode: 0,
    highlight: 0,
  };
  goal: GardenLook = {
    tidy: 0,
    parts: fullParts(),
    size: 1,
    features: zeroFeatures(),
    explode: 0,
    highlight: 0,
  };
  choices: Choices = {
    patio: 'sandstone',
    deck: 'natural',
    fence: 'closeboard',
    mood: 'cottage',
    season: 'summer',
    spot: '',
    show: 'plot',
    activeLayer: -1,
  };
  pose: Placement = { x: 0, y: 0, scale: 60, spin: 0, tilt: 0.5, visible: 0 };
  private pop = { plot: 1, layers: 0 };
  private width = 1;
  private height = 1;
  private clock = 0;
  private shadowScale = 0;
  private uniforms = {
    uTime: { value: 0 },
    uSweep: { value: -7 },
    uMow: { value: 1 },
    uBorder: { value: 1 },
    uTurf: { value: -10 },
    uTip: { value: new Color(C.grassTip) },
    uFrost: { value: 0 },
  };
  private dummy = new Object3D();
  private mobile: boolean;
  private hemi = new HemisphereLight('#e2f0f4', '#6a5a3c', 1.55);
  sun = new DirectionalLight('#fff0d4', 2.7);
  private grass!: InstancedMesh;
  private cover!: InstancedBufferAttribute;
  private hedgeBlobs!: InstancedMesh;
  private hedgeWild: { p: [number, number, number]; s: number }[] = [];
  private weeds: { mesh: InstancedMesh; items: { x: number; m: Matrix4 }[] }[] = [];
  private fallen!: InstancedMesh;
  private fallenItems: { x: number; z: number; r: number; s: number; c: string }[] = [];
  private falling!: InstancedMesh;
  private oldSlabs!: InstancedMesh;
  private oldSlabItems: {
    x: number;
    z: number;
    w: number;
    d: number;
    tilt: number;
    sink: number;
  }[] = [];
  private leanPanel!: Group;
  private oldFence = new Group();
  private newFences = {} as Record<FenceStyle, Group>;
  private newPanels = {} as Record<FenceStyle, Group[]>;
  private patioSlabs!: InstancedMesh;
  private patioItems: { x: number; z: number; w: number; d: number; h: number; tint: number }[] =
    [];
  private mortar!: Mesh;
  private deckBoards!: InstancedMesh;
  private deckFrame!: Group;
  private deckItems: { z: number; w: number; tint: number }[] = [];
  private stones!: InstancedMesh;
  private beds: Group[] = [];
  private turf: { strip: Mesh; roll: Mesh; x: number }[] = [];
  private plants!: PlantSet;
  private shrubs!: InstancedMesh;
  private shrubItems: { x: number; z: number; s: number }[] = [];
  private treeLeaves!: InstancedMesh;
  private apples!: InstancedMesh;
  private mower!: Group;
  private ring!: Mesh;
  private ringMat!: MeshBasicMaterial;
  private layerMeshes: Mesh[] = [];
  private layerMats: MeshLambertMaterial[] = [];
  private sign!: CanvasTexture;
  private signCanvas!: HTMLCanvasElement;
  private shadowBlob!: Mesh;
  private coverKey = '';
  private seasonNow: Season | '' = '';
  private colours = { patio: '', deck: '' };
  private disposables: { dispose(): void }[] = [];
  private font: string;

  constructor(
    public el: HTMLCanvasElement,
    options: { mobile: boolean; font?: string; name?: string },
  ) {
    this.mobile = options.mobile;
    this.font = options.font || 'Georgia, serif';
    this.renderer = new WebGLRenderer({
      canvas: el,
      antialias: !this.mobile,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    const map = this.mobile ? 1024 : 2048;
    this.sun.shadow.mapSize.set(map, map);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.world);
    this.world.add(this.plotHolder, this.layersHolder);
    this.plotHolder.add(this.plot);

    this.buildBase();
    this.buildHouse();
    this.buildGrass(this.mobile ? 9000 : 24000);
    this.buildHedge();
    this.buildTree();
    this.buildShrubs();
    this.buildFences();
    this.buildOldPatio();
    this.buildWeeds();
    this.buildLeaves();
    this.buildPatio();
    this.buildDeck();
    this.buildTurf();
    this.buildPath();
    this.buildRaised();
    this.buildMower();
    this.buildRing();
    this.plants = new PlantSet(this.plot);
    this.buildLayers();
    this.drawSign(options.name ?? '');
    this.apply();
  }
  // ---------------------------------------------------------------- building
  private buildBase() {
    // Two soil layers, like a slice cut out of real ground.
    this.plot.add(mesh(box(10.5, 0.45, 10.5, 0.16), lambert(C.soilSide), 0, -0.24, 0, false));
    this.plot.add(mesh(box(10.2, 1.0, 10.2, 0.3), lambert(C.soilDeep), 0, -0.86, 0, false));
    const r = rng(7);
    const pebbles = new InstancedMesh(
      new IcosahedronGeometry(1, 0),
      lambert('#a89a86', { flatShading: true }),
      26,
    );
    for (let i = 0; i < 26; i++) {
      const t = r() * 9.6 - 4.8;
      const y = -0.35 - r() * 0.8;
      const side = i % 4;
      const [x, z] =
        side === 0 ? [t, 5.12] : side === 1 ? [5.12, t] : side === 2 ? [t, -5.12] : [-5.12, t];
      this.dummy.position.set(x, y, z);
      this.dummy.rotation.set(r() * 3, r() * 3, r() * 3);
      this.dummy.scale.setScalar(0.06 + r() * 0.08);
      this.dummy.updateMatrix();
      pebbles.setMatrixAt(i, this.dummy.matrix);
    }
    this.plot.add(pebbles);

    // Ground: a wild texture and a tidy one, mixed by the mower sweep and by
    // which jobs are done (the lawn and the rest separately).
    const [wildC, wild] = canvas(1024);
    paintWild(wild);
    const [tidyC, tidy] = canvas(1024);
    paintTidy(tidy);
    const wildTex = texture(wildC);
    const tidyTex = texture(tidyC);
    this.disposables.push(wildTex, tidyTex);
    const mat = lambert('#ffffff', { map: tidyTex });
    const u = this.uniforms;
    const L = LAYOUT.lawn;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {
        uWild: { value: wildTex },
        uSweep: u.uSweep,
        uMow: u.uMow,
        uBorder: u.uBorder,
        uFrost: u.uFrost,
      });
      s.uniforms.uLawn = { value: [L[0], L[1], L[2], L[3]] };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPlot;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvPlot = vec2(position.x, -position.y);',
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform sampler2D uWild; uniform float uSweep, uMow, uBorder, uFrost; uniform vec4 uLawn; varying vec2 vPlot;',
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 wildCol = texture2D(uWild, vMapUv).rgb;
          float sweepT = smoothstep(uSweep + 0.35, uSweep - 0.35, vPlot.x);
          float inLawn = step(uLawn.x, vPlot.x) * step(vPlot.x, uLawn.z) * step(uLawn.y, vPlot.y) * step(vPlot.y, uLawn.w);
          float tidyAt = sweepT * mix(uBorder, uMow, inLawn);
          diffuseColor.rgb = mix(wildCol, diffuseColor.rgb, tidyAt);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.95), uFrost * 0.35);`,
        );
    };
    const ground = new Mesh(new PlaneGeometry(10.5, 10.5), mat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.plot.add(ground);

    // A soft shadow far below, so the plot reads as floating.
    const [sc, sx] = canvas(256);
    const g = sx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(20,50,35,0.4)');
    g.addColorStop(1, 'rgba(20,50,35,0)');
    sx.fillStyle = g;
    sx.fillRect(0, 0, 256, 256);
    this.shadowBlob = new Mesh(
      new PlaneGeometry(15, 15),
      new MeshBasicMaterial({ map: texture(sc), transparent: true, depthWrite: false }),
    );
    this.shadowBlob.rotation.x = -Math.PI / 2;
    this.shadowBlob.position.y = -3.2;
    this.plotHolder.add(this.shadowBlob);
  }

  private buildHouse() {
    const house = new Group();
    const z = -5.0;
    const x0 = -5.2,
      x1 = 1.05,
      h = 3.9;
    const wallW = x1 - x0;
    const cx = (x0 + x1) / 2;
    const bricks = brickTexture();
    bricks.repeat.set(wallW / 1.28, h / 0.66);
    house.add(
      mesh(
        new BoxGeometry(wallW, h, 0.5),
        lambert('#ffffff', { map: bricks }),
        cx,
        h / 2,
        z - 0.25,
      ),
    );
    // Eaves and a few rows of clay roof tiles.
    house.add(mesh(box(wallW + 0.3, 0.16, 0.7, 0.03), lambert('#ffffff'), cx, h + 0.02, z - 0.15));
    const roof = new Group();
    roof.position.set(cx, h + 0.1, z + 0.12);
    roof.rotation.x = -0.62;
    for (let i = 0; i < 5; i++)
      roof.add(
        mesh(
          box(wallW + 0.34, 0.1, 0.36, 0.03),
          lambert(i % 2 ? '#9c4f36' : '#a95a3e'),
          0,
          0.05 + i * 0.012,
          -0.18 - i * 0.3,
        ),
      );
    house.add(roof);
    // Back door with a little glass, a frame, a step and a handle.
    const dx = -3.05;
    const glass = lambert('#bcd6dc', { emissive: new Color('#25444c'), emissiveIntensity: 0.25 });
    house.add(mesh(box(1.12, 2.22, 0.12, 0.02), lambert(C.frame), dx, 1.21, z + 0.02));
    house.add(mesh(box(0.92, 2.05, 0.1, 0.02), lambert(C.door), dx, 1.15, z + 0.08));
    for (const [px, py] of [
      [-0.2, 1.75],
      [0.2, 1.75],
      [-0.2, 1.38],
      [0.2, 1.38],
    ])
      house.add(mesh(new BoxGeometry(0.32, 0.3, 0.03), glass, dx + px, py, z + 0.135, false));
    for (const py of [0.72, 0.34])
      house.add(mesh(box(0.7, 0.26, 0.03, 0.01), lambert('#2a5566'), dx, py, z + 0.14, false));
    house.add(
      mesh(
        new CylinderGeometry(0.035, 0.035, 0.08, 8).rotateX(Math.PI / 2),
        lambert('#d8b35a'),
        dx + 0.34,
        1.08,
        z + 0.17,
        false,
      ),
    );
    house.add(mesh(box(1.4, 0.14, 0.5, 0.03), lambert('#cfc7b8'), dx, 0.07, z + 0.25));
    // Window over the back bed.
    const wx = -0.25;
    house.add(mesh(box(1.5, 1.2, 0.1, 0.02), lambert(C.frame), wx, 2.05, z + 0.02));
    house.add(mesh(new BoxGeometry(0.62, 0.98, 0.03), glass, wx - 0.36, 2.05, z + 0.08, false));
    house.add(mesh(new BoxGeometry(0.62, 0.98, 0.03), glass, wx + 0.36, 2.05, z + 0.08, false));
    house.add(mesh(box(1.7, 0.08, 0.24, 0.02), lambert('#e8e1d3'), wx, 1.42, z + 0.12));
    // Lamp by the door, and a downpipe.
    house.add(mesh(box(0.14, 0.24, 0.12, 0.03), lambert('#2d2f31'), dx + 0.85, 2.15, z + 0.06));
    house.add(
      mesh(new CylinderGeometry(0.05, 0.05, h, 10), lambert('#3a3d40'), 0.86, h / 2, z + 0.06),
    );
    this.plot.add(house);
  }

  private buildGrass(count: number) {
    const geo = bladeGeometry(4);
    const mat = new MeshLambertMaterial({ color: '#ffffff', side: DoubleSide });
    const u = this.uniforms;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.uniforms.uBase = { value: new Color(C.grassBase) };
      s.uniforms.uDry = { value: new Color(C.grassDry) };
      s.uniforms.uFresh = { value: new Color(C.fresh) };
      s.uniforms.uStripeA = { value: new Color('#4c8a2c') };
      s.uniforms.uStripeB = { value: new Color('#8cc257') };
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec4 aBlade; attribute float aCover;
          uniform float uTime, uSweep, uMow, uBorder, uTurf;
          varying float vY, vTint, vTidy, vX, vFresh;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec2 bp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
          float tidy = smoothstep(uSweep + 0.35, uSweep - 0.35, bp.x) * mix(uBorder, uMow, aBlade.y);
          float fresh = aBlade.y * step(bp.y, uTurf);
          float hTidy = aBlade.y * (0.085 + 0.04 * aBlade.w + 0.04 * fresh) * (1.0 - aCover);
          float h = mix(aBlade.x * (1.0 - aCover * aBlade.y), hTidy, tidy);
          float t = position.y;
          transformed.x *= mix(0.055, 0.075, aBlade.w);
          transformed.y = t * h;
          float sway = sin(uTime * 1.7 + aBlade.z + bp.x * 0.45 + bp.y * 0.2);
          transformed.z += (sway * 0.22 + (aBlade.z - 3.14) * 0.09) * t * t * h;
          vY = t; vTint = aBlade.w; vTidy = tidy; vX = bp.x; vFresh = fresh;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uBase, uTip, uDry, uFresh, uStripeA, uStripeB;
          uniform float uFrost;
          varying float vY, vTint, vTidy, vX, vFresh;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 tip = mix(uTip, uDry, smoothstep(0.62, 1.0, vTint) * (1.0 - vTidy));
          vec3 col = mix(uBase, tip, smoothstep(0.0, 1.0, vY)) * (0.82 + 0.36 * vTint);
          // Mown: two stripe greens, darker at the base, little else.
          float stripe = step(0.5, fract((vX + 5.0) / 2.1));
          vec3 mown = mix(uStripeA, uStripeB, stripe);
          mown = mix(mown, uFresh, vFresh * 0.5) * mix(0.7, 1.0, vY) * (0.94 + 0.12 * vTint);
          col = mix(col, mown, vTidy);
          col = mix(col, vec3(0.84, 0.9, 0.95), uFrost * smoothstep(0.3, 1.0, vY));
          diffuseColor.rgb = col;`,
        );
    };
    this.grass = new InstancedMesh(geo, mat, count);
    this.grass.receiveShadow = true;
    this.grass.frustumCulled = false;
    const blade = new Float32Array(count * 4);
    const r = rng(3);
    let i = 0;
    let guard = 0;
    while (i < count && guard++ < count * 6) {
      const x = r() * 10.3 - 5.15;
      const z = r() * 10.3 - 5.15;
      if (z < -4.95 && x < 1.1) continue; // under the house wall
      if (inRect(x, z, LAYOUT.hedge, -0.05)) continue;
      if (Math.hypot(x + 4.3, z - 4.3) < 0.18) continue; // tree trunk
      const lawn = inRect(x, z, LAYOUT.lawn) ? 1 : 0;
      const paved = inRect(x, z, LAYOUT.oldPatio);
      if (paved && r() > 0.1) continue; // only the odd tuft between slabs
      // Clumpy, uneven heights: low-frequency waves plus scatter.
      const n = Math.sin(x * 1.3 + 1.7) * Math.cos(z * 1.1 - 0.4) * 0.5 + 0.5;
      let wild = 0.18 + n * 0.42 + r() * 0.3;
      if (r() < 0.08) wild += 0.35; // the odd seed head
      if (!lawn) wild *= 1.15;
      if (paved) wild *= 0.4;
      if (Math.abs(x) > 4.95 || Math.abs(z) > 4.95) wild *= 0.6;
      this.dummy.position.set(x, 0, z);
      this.dummy.rotation.set(0, r() * Math.PI * 2, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.grass.setMatrixAt(i, this.dummy.matrix);
      const dry = Math.sin(x * 0.9 - 2.1) * Math.sin(z * 1.3 + 0.6) * 0.5 + 0.5;
      blade.set([wild, lawn, r() * 6.28, clamp01(r() * 0.55 + dry * 0.6)], i * 4);
      i++;
    }
    this.grass.count = i;
    geo.setAttribute('aBlade', new InstancedBufferAttribute(blade, 4));
    this.cover = new InstancedBufferAttribute(new Float32Array(count), 1);
    geo.setAttribute('aCover', this.cover);
    this.plot.add(this.grass);
  }

  private buildHedge() {
    const [x0, z0, x1, z1] = LAYOUT.hedge;
    const leaf = leafTexture();
    this.disposables.push(leaf);
    const core = mesh(
      box(x1 - x0, 1.55, z1 - z0, 0.12),
      lambert('#ffffff', { map: leaf }),
      (x0 + x1) / 2,
      0.78,
      (z0 + z1) / 2,
    );
    this.plot.add(core);
    const r = rng(11);
    const n = 70;
    this.hedgeBlobs = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      lambert('#ffffff', { flatShading: true }),
      n,
    );
    this.hedgeBlobs.castShadow = this.hedgeBlobs.receiveShadow = true;
    const col = new Color();
    for (let i = 0; i < n; i++) {
      // Straggly growth all over the box, longest on top and at the ends.
      const face = r();
      let x = x0 + r() * (x1 - x0);
      let y = 0.3 + r() * 1.35;
      let z = z0 + r() * (z1 - z0);
      if (face < 0.4) y = 1.5 + r() * 0.45;
      else if (face < 0.7) x = r() < 0.5 ? x1 + 0.05 : x0;
      else z = r() < 0.5 ? z1 + 0.1 : z0 - 0.1;
      this.hedgeWild.push({ p: [x, y, z], s: 0.14 + r() * 0.2 });
      col.set(r() < 0.5 ? C.hedge : C.hedgeLight).offsetHSL(0, 0, (r() - 0.5) * 0.08);
      this.hedgeBlobs.setColorAt(i, col);
    }
    this.plot.add(this.hedgeBlobs);
  }

  private buildTree() {
    const tree = new Group();
    tree.position.set(-4.3, 0, 4.3);
    const trunk = mesh(new CylinderGeometry(0.09, 0.16, 2.2, 9), lambert(C.trunk), 0, 1.1, 0);
    trunk.rotation.z = 0.06;
    tree.add(trunk);
    const branch = mesh(
      new CylinderGeometry(0.04, 0.07, 0.9, 7),
      lambert(C.trunk),
      0.25,
      1.75,
      0.05,
    );
    branch.rotation.z = -0.7;
    tree.add(branch);
    const r = rng(21);
    this.treeLeaves = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      lambert('#ffffff', { flatShading: true }),
      9,
    );
    this.treeLeaves.castShadow = this.treeLeaves.receiveShadow = true;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rad = i === 0 ? 0 : 0.45 + r() * 0.2;
      this.dummy.position.set(
        Math.cos(a) * rad,
        2.55 + (i === 0 ? 0.35 : r() * 0.5 - 0.1),
        Math.sin(a) * rad,
      );
      this.dummy.rotation.set(r() * 3, r() * 3, r() * 3);
      this.dummy.scale.setScalar(i === 0 ? 0.72 : 0.42 + r() * 0.18);
      this.dummy.updateMatrix();
      this.treeLeaves.setMatrixAt(i, this.dummy.matrix);
      this.treeLeaves.setColorAt(i, new Color('#3f7a3a'));
    }
    tree.add(this.treeLeaves);
    this.apples = new InstancedMesh(new IcosahedronGeometry(1, 1), lambert('#c8452f'), 6);
    for (let i = 0; i < 6; i++) {
      const a = r() * Math.PI * 2;
      this.dummy.position.set(Math.cos(a) * 0.78, 2.25 + r() * 0.6, Math.sin(a) * 0.78);
      this.dummy.scale.setScalar(0.07);
      this.dummy.updateMatrix();
      this.apples.setMatrixAt(i, this.dummy.matrix);
    }
    tree.add(this.apples);
    this.plot.add(tree);
  }

  // A few shrubs already in the beds; they make way for new planting.
  private buildShrubs() {
    const spots: [number, number, number][] = [
      [-2.9, 4.45, 0.36],
      [-1.2, 4.3, 0.3],
      [0.6, 4.5, 0.4],
      [2.3, 4.35, 0.32],
      [4.0, 4.5, 0.38],
      [-0.25, -4.4, 0.3],
      [0.7, -4.35, 0.26],
    ];
    const colours = ['#3f6f35', '#5a8a3f', '#2e5a2e', '#6f9a4a'];
    this.shrubs = new InstancedMesh(
      new IcosahedronGeometry(1, 1),
      lambert('#ffffff', { flatShading: true }),
      spots.length,
    );
    this.shrubs.castShadow = this.shrubs.receiveShadow = true;
    spots.forEach(([x, z, s], i) => {
      this.shrubItems.push({ x, z, s });
      this.shrubs.setColorAt(i, new Color(colours[i % colours.length]));
    });
    this.plot.add(this.shrubs);
  }

  // Fence runs: panels between posts on the back-right and the right edge.
  private fenceRuns() {
    const runs: { x: number; z: number; len: number; rot: number }[] = [];
    const back = [1.05, 2.95, 4.95];
    for (let i = 0; i < back.length - 1; i++)
      runs.push({ x: (back[i] + back[i + 1]) / 2, z: -4.97, len: back[i + 1] - back[i], rot: 0 });
    const right = [-4.95, -3.1, -1.25, 0.6, 2.4];
    for (let i = 0; i < right.length - 1; i++)
      runs.push({
        x: 4.97,
        z: (right[i] + right[i + 1]) / 2,
        len: right[i + 1] - right[i],
        rot: Math.PI / 2,
      });
    runs.push({ x: 4.97, z: (3.8 + 4.95) / 2, len: 4.95 - 3.8, rot: Math.PI / 2 });
    return runs;
  }

  private buildFences() {
    const runs = this.fenceRuns();
    const oldMat = lambert(C.oldFence);
    runs.forEach((run, i) => {
      const panel = fencePanel('closeboard', run.len, oldMat, i === 3 ? 0.06 : 0);
      if (i === 3) {
        // The leaning one pivots on its bottom edge.
        const pivot = new Group();
        pivot.position.set(run.x, 0, run.z);
        pivot.rotation.y = run.rot;
        pivot.add(panel);
        this.leanPanel = pivot;
        this.oldFence.add(pivot);
      } else {
        panel.position.set(run.x, 0, run.z);
        panel.rotation.y = run.rot;
        this.oldFence.add(panel);
      }
    });
    this.plot.add(this.oldFence);
    const postMat = lambert('#6f5238');
    const posts: [number, number][] = [
      [1.05, -4.97],
      [2.95, -4.97],
      [4.97, -4.97],
      [4.97, -3.1],
      [4.97, -1.25],
      [4.97, 0.6],
      [4.97, 2.4],
      [4.97, 3.8],
      [4.97, 4.97],
    ];
    for (const [x, z] of posts) {
      this.plot.add(mesh(box(0.13, 2.05, 0.13, 0.02), postMat, x, 1.02, z));
      this.plot.add(mesh(new ConeGeometry(0.11, 0.1, 4).rotateY(Math.PI / 4), postMat, x, 2.1, z));
    }
    // New panels, one set per style, risen in by the fencing feature.
    for (const style of ['closeboard', 'slatted', 'trellis'] as FenceStyle[]) {
      const g = new Group();
      const mat = lambert(style === 'slatted' ? '#6b5444' : C.newFence);
      this.newPanels[style] = runs.map((run) => {
        const p = new Group();
        p.add(fencePanel(style, run.len, mat, 0));
        p.position.set(run.x, 0, run.z);
        p.rotation.y = run.rot;
        g.add(p);
        return p;
      });
      g.visible = false;
      this.newFences[style] = g;
      this.plot.add(g);
    }
    // The gate, with the business name on a sign.
    const gate = new Group();
    gate.position.set(4.97, 0, (LAYOUT.gate[0] + LAYOUT.gate[1]) / 2);
    gate.rotation.y = Math.PI / 2;
    const gw = LAYOUT.gate[1] - LAYOUT.gate[0] - 0.16;
    const gateMat = lambert('#3f6b4f');
    for (let i = 0; i < 7; i++)
      gate.add(
        mesh(
          box(gw / 7 - 0.025, 1.55, 0.05, 0.015),
          gateMat,
          -gw / 2 + (i + 0.5) * (gw / 7),
          0.88,
          0,
        ),
      );
    for (const y of [0.35, 1.4]) gate.add(mesh(box(gw, 0.1, 0.07, 0.02), gateMat, 0, y, -0.05));
    const brace = mesh(box(Math.hypot(gw * 0.9, 1.0), 0.09, 0.06, 0.02), gateMat, 0, 0.87, -0.05);
    brace.rotation.z = Math.atan2(1.0, gw * 0.9);
    gate.add(brace);
    [this.signCanvas] = canvas(512, 192);
    this.sign = texture(this.signCanvas);
    this.disposables.push(this.sign);
    gate.add(mesh(box(1.08, 0.42, 0.05, 0.03), lambert('#f3ead6'), 0, 1.18, -0.1));
    const face = new Mesh(new PlaneGeometry(1.02, 0.38), lambert('#ffffff', { map: this.sign }));
    face.position.set(0, 1.18, -0.13);
    face.rotation.y = Math.PI;
    gate.add(face);
    this.plot.add(gate);
  }

  // The gate sign. An empty name draws a sprig instead (used for posters, which
  // must never show a name that a preview link could contradict).
  drawSign(name: string) {
    const c = this.signCanvas.getContext('2d')!;
    c.fillStyle = '#f3ead6';
    c.fillRect(0, 0, 512, 192);
    c.strokeStyle = '#1e4a38';
    c.lineWidth = 6;
    c.strokeRect(14, 14, 484, 164);
    c.fillStyle = '#1e4a38';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (name) {
      let size = 78;
      c.font = `${size}px ${this.font}`;
      while (c.measureText(name).width > 450 && size > 24) c.font = `${(size -= 2)}px ${this.font}`;
      c.fillText(name, 256, 102);
    } else {
      c.strokeStyle = '#1e4a38';
      c.lineWidth = 8;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(256, 160);
      c.lineTo(256, 80);
      c.stroke();
      c.fillStyle = '#7fae4c';
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(256 + s * 34, 82, 34, 16, s * -0.5, 0, Math.PI * 2);
        c.fill();
      }
    }
    this.sign.needsUpdate = true;
  }

  private buildOldPatio() {
    const [x0, z0, x1, z1] = LAYOUT.oldPatio;
    const cols = 4,
      rows = 3;
    const w = (x1 - x0) / cols,
      d = (z1 - z0) / rows;
    const r = rng(5);
    this.oldSlabs = new InstancedMesh(box(1, 1, 1, 0.08), lambert('#ffffff'), cols * rows);
    this.oldSlabs.receiveShadow = this.oldSlabs.castShadow = true;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++)
        this.oldSlabItems.push({
          x: x0 + (j + 0.5) * w,
          z: z0 + (i + 0.5) * d,
          w: w - 0.06,
          d: d - 0.06,
          tilt: (r() - 0.5) * 0.12,
          sink: r() * 0.05,
        });
    this.plot.add(this.oldSlabs);
  }

  private buildWeeds() {
    const r = rng(17);
    // Dandelions (a rosette of leaves, a yellow head or a seed clock), and
    // tall weeds in the border and along the fence.
    const leaves: { x: number; m: Matrix4 }[] = [];
    const heads: { x: number; m: Matrix4 }[] = [];
    const clocks: { x: number; m: Matrix4 }[] = [];
    const spires: { x: number; m: Matrix4 }[] = [];
    const n = this.mobile ? 40 : 70;
    for (let i = 0; i < n; i++) {
      let x = r() * 9.6 - 4.8,
        z = r() * 9 - 4.2;
      if (inRect(x, z, LAYOUT.hedge, 0.1) || (z < -4.7 && x < 1.1)) {
        i--;
        continue;
      }
      if (i < 6) {
        // A few in the patio cracks.
        x = LAYOUT.oldPatio[0] + r() * 2.3;
        z = LAYOUT.oldPatio[1] + r() * 1.4;
      }
      for (let k = 0; k < 7; k++) {
        this.dummy.position.set(x, 0.01, z);
        this.dummy.rotation.set(0, (k / 7) * Math.PI * 2 + r(), 0);
        this.dummy.rotateX(1.2);
        this.dummy.scale.set(0.13, 0.32 + r() * 0.12, 1);
        this.dummy.updateMatrix();
        leaves.push({ x, m: this.dummy.matrix.clone() });
      }
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.position.set(x, 0.38 + r() * 0.35, z);
      const clock = r() < 0.3;
      this.dummy.scale.setScalar(clock ? 0.11 : 0.085);
      this.dummy.updateMatrix();
      (clock ? clocks : heads).push({ x, m: this.dummy.matrix.clone() });
    }
    for (let i = 0; i < (this.mobile ? 8 : 14); i++) {
      const x = i < 9 ? -3.2 + r() * 7.6 : 4.4 + r() * 0.4;
      const z = i < 9 ? 4.05 + r() * 0.7 : -4.5 + r() * 7;
      for (let k = 0; k < 3; k++) {
        this.dummy.position.set(x + (r() - 0.5) * 0.25, 0, z + (r() - 0.5) * 0.25);
        this.dummy.rotation.set((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25);
        this.dummy.scale.set(0.07, 0.9 + r() * 0.8, 0.07);
        this.dummy.updateMatrix();
        spires.push({ x, m: this.dummy.matrix.clone() });
      }
    }
    const make = (
      geo: BufferGeometry,
      color: string,
      items: typeof leaves,
      cast = true,
      side = false,
    ) => {
      const m = new InstancedMesh(
        geo,
        lambert(color, { flatShading: true, side: side ? DoubleSide : undefined }),
        items.length,
      );
      m.castShadow = cast;
      m.receiveShadow = true;
      this.plot.add(m);
      this.weeds.push({ mesh: m, items });
    };
    make(bladeGeometry(3), '#4d7a2b', leaves, false, true);
    make(new IcosahedronGeometry(1, 0), '#f2c12e', heads);
    make(new IcosahedronGeometry(1, 1), '#f4f1e8', clocks);
    make(new ConeGeometry(1, 1, 5).translate(0, 0.5, 0), '#5b7f34', spires);
  }

  // Fallen leaves on the lawn and the old paving (cleared by the leaf job), and
  // a few drifting down from the tree in autumn.
  private buildLeaves() {
    const r = rng(23);
    const geo = new IcosahedronGeometry(1, 0).scale(1, 0.18, 0.7);
    this.fallen = new InstancedMesh(geo, lambert('#ffffff', { flatShading: true }), 40);
    this.fallen.receiveShadow = true;
    const colours = ['#c9772b', '#b5502a', '#d9a23a', '#9a5a2a'];
    for (let i = 0; i < 40; i++) {
      const onPatio = i < 8;
      const x = onPatio ? LAYOUT.oldPatio[0] + r() * 2.4 : -3.5 + r() * 7.8;
      const z = onPatio ? LAYOUT.oldPatio[1] + r() * 1.5 : -1.3 + r() * 5;
      this.fallenItems.push({ x, z, r: r() * 6.28, s: 0.09 + r() * 0.05, c: colours[i % 4] });
      this.fallen.setColorAt(i, new Color(colours[i % 4]));
    }
    this.plot.add(this.fallen);
    this.falling = new InstancedMesh(geo, lambert('#d08a2c', { flatShading: true }), 10);
    this.falling.visible = false;
    this.plot.add(this.falling);
  }

  private buildPatio() {
    const [x0, z0, x1, z1] = LAYOUT.patio;
    const r = rng(31);
    const joint = 0.045;
    let z = z0;
    for (const depth of [0.9, 0.6, 0.9, 0.6]) {
      if (z + depth > z1 + 0.01) break;
      let x = x0;
      while (x < x1 - 0.2) {
        let w = [0.6, 0.9, 0.9][Math.floor(r() * 3)];
        if (x + w > x1 - 0.25) w = x1 - x;
        this.patioItems.push({
          x: x + w / 2,
          z: z + depth / 2,
          w: w - joint,
          d: depth - joint,
          h: 0.1 + r() * 0.012,
          tint: r(),
        });
        x += w;
      }
      z += depth;
    }
    this.patioSlabs = new InstancedMesh(
      box(1, 1, 1, 0.025),
      lambert('#ffffff'),
      this.patioItems.length,
    );
    this.patioSlabs.castShadow = this.patioSlabs.receiveShadow = true;
    this.plot.add(this.patioSlabs);
    this.mortar = mesh(
      new BoxGeometry(x1 - x0, 0.06, z1 - z0),
      lambert('#8d8a82'),
      (x0 + x1) / 2,
      0.03,
      (z0 + z1) / 2,
      false,
    );
    this.plot.add(this.mortar);
  }

  private buildDeck() {
    const [x0, z0, x1, z1] = LAYOUT.deck;
    const pitch = 0.245;
    const n = Math.floor((z1 - z0) / pitch);
    const r = rng(41);
    for (let i = 0; i < n; i++)
      this.deckItems.push({ z: z0 + (i + 0.5) * pitch, w: x1 - x0, tint: r() });
    this.deckBoards = new InstancedMesh(box(1, 0.06, 0.22, 0.02), lambert('#ffffff'), n);
    this.deckBoards.castShadow = this.deckBoards.receiveShadow = true;
    this.plot.add(this.deckBoards);
    this.deckFrame = new Group();
    const frameMat = lambert('#5d4330');
    this.deckFrame.add(
      mesh(
        new BoxGeometry(x1 - x0, 0.2, z1 - z0 - 0.1),
        frameMat,
        (x0 + x1) / 2,
        0.1,
        (z0 + z1) / 2 - 0.05,
        false,
      ),
    );
    this.deckFrame.add(
      mesh(box(x1 - x0 + 0.04, 0.24, 0.05, 0.015), frameMat, (x0 + x1) / 2, 0.12, z1 + 0.01),
    );
    this.deckFrame.add(mesh(box(1.2, 0.12, 0.4, 0.02), frameMat, 2.6, 0.06, z1 + 0.22));
    this.plot.add(this.deckFrame);
  }

  private buildTurf() {
    const [x0, z0, x1] = LAYOUT.lawn;
    const strips = 8;
    const w = (x1 - x0) / strips;
    for (let i = 0; i < strips; i++) {
      const x = x0 + (i + 0.5) * w;
      const tone = i % 2 ? '#79b04a' : '#679f3d';
      const strip = mesh(new BoxGeometry(w - 0.02, 0.04, 1), lambert(tone), x, 0.02, z0, false);
      // A roll of turf: soil inside, grass on the outside.
      const roll = mesh(
        new CylinderGeometry(1, 1, w - 0.04, 18).rotateZ(Math.PI / 2),
        lambert('#6e5236'),
        x,
        0,
        z0,
      );
      roll.add(
        new Mesh(
          new CylinderGeometry(1.01, 1.01, w - 0.08, 18, 1, true).rotateZ(Math.PI / 2),
          lambert(tone, { side: DoubleSide }),
        ),
      );
      strip.visible = roll.visible = false;
      this.plot.add(strip, roll);
      this.turf.push({ strip, roll, x });
    }
  }

  private buildPath() {
    this.stones = new InstancedMesh(
      new CylinderGeometry(1, 1, 1, 11),
      lambert('#ffffff'),
      PATH.length,
    );
    this.stones.castShadow = this.stones.receiveShadow = true;
    PATH.forEach((_, i) =>
      this.stones.setColorAt(i, new Color(C.stone).offsetHSL(0, 0, (i % 3) * 0.03 - 0.03)),
    );
    this.plot.add(this.stones);
  }

  private buildRaised() {
    const r = rng(51);
    const timber = lambert(C.sleeper);
    for (const [x0, z0, x1, z1] of LAYOUT.raised) {
      const g = new Group();
      const w = x1 - x0,
        d = z1 - z0,
        h = 0.46;
      const sleepers: BufferGeometry[] = [];
      for (const y of [h * 0.25, h * 0.75]) {
        sleepers.push(part(box(w, h / 2 - 0.02, 0.12, 0.02), 0, y, -d / 2 + 0.06));
        sleepers.push(part(box(w, h / 2 - 0.02, 0.12, 0.02), 0, y, d / 2 - 0.06));
        sleepers.push(part(box(0.12, h / 2 - 0.02, d - 0.24, 0.02), -w / 2 + 0.06, y, 0));
        sleepers.push(part(box(0.12, h / 2 - 0.02, d - 0.24, 0.02), w / 2 - 0.06, y, 0));
      }
      g.add(merged(sleepers, timber));
      g.add(
        mesh(new BoxGeometry(w - 0.2, 0.05, d - 0.2), lambert('#3f2b1e'), 0, h - 0.06, 0, false),
      );
      // Two rows of veg: little leafy rosettes.
      const veg = new InstancedMesh(
        new IcosahedronGeometry(1, 0),
        lambert('#ffffff', { flatShading: true }),
        12,
      );
      veg.castShadow = true;
      for (let i = 0; i < 12; i++) {
        const row = i % 2;
        this.dummy.position.set(
          -w / 2 + 0.3 + Math.floor(i / 2) * ((w - 0.6) / 5),
          h + 0.02,
          row ? d * 0.18 : -d * 0.18,
        );
        this.dummy.rotation.set(r(), r() * 3, r());
        this.dummy.scale.set(0.14, 0.11, 0.14);
        this.dummy.updateMatrix();
        veg.setMatrixAt(i, this.dummy.matrix);
        veg.setColorAt(i, new Color(row ? '#5f9a3a' : '#a63f5a'));
      }
      g.add(veg);
      g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
      g.visible = false;
      g.userData.h = h;
      this.beds.push(g);
      this.plot.add(g);
    }
  }

  // A little robot mower that rides the stripe as the garden tidies.
  private buildMower() {
    const g = new Group();
    const body = lambert('#c0582b');
    g.add(mesh(box(0.5, 0.18, 0.62, 0.08), body, 0, 0.16, 0));
    g.add(mesh(box(0.36, 0.06, 0.34, 0.03), lambert('#f3ead6'), 0, 0.27, -0.05));
    g.add(
      mesh(
        new CylinderGeometry(0.035, 0.035, 0.06, 8),
        lambert('#1e4a38', { emissive: new Color('#7fae4c'), emissiveIntensity: 0.6 }),
        0,
        0.31,
        0.16,
      ),
    );
    const wheel = lambert('#2d2f31');
    for (const [x, z, r] of [
      [-0.27, 0.18, 0.09],
      [0.27, 0.18, 0.09],
      [-0.27, -0.2, 0.11],
      [0.27, -0.2, 0.11],
    ])
      g.add(mesh(new CylinderGeometry(r, r, 0.06, 12).rotateZ(Math.PI / 2), wheel, x, r, z));
    g.visible = false;
    this.mower = g;
    this.plot.add(g);
  }

  // A dashed outline that points at whatever a service is about.
  private buildRing() {
    const [c, x] = canvas(512);
    x.strokeStyle = '#ffffff';
    x.lineWidth = 14;
    x.setLineDash([34, 22]);
    x.lineCap = 'round';
    x.beginPath();
    x.roundRect(14, 14, 484, 484, 60);
    x.stroke();
    const t = texture(c);
    this.disposables.push(t);
    this.ringMat = new MeshBasicMaterial({
      map: t,
      color: C.foxglove,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    this.ring = new Mesh(new PlaneGeometry(1, 1), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.renderOrder = 2;
    this.ring.visible = false;
    this.plot.add(this.ring);
  }

  // "Under the patio": a corner of patio cut out of the ground.
  private buildLayers() {
    const g = this.layersHolder;
    const W = CORNER;
    const tex = (canvasPair: readonly [HTMLCanvasElement, CanvasRenderingContext2D]) => {
      const t = texture(canvasPair[0], true);
      this.disposables.push(t);
      return t;
    };
    const soil = tex(
      speckleCanvas(
        256,
        '#6b4a33',
        ['#5a3d2a', '#7d5a3c', '#4a3222', '#8a6a4b', '#a89a86'],
        900,
        61,
        1.5,
        5,
      ),
    );
    soil.repeat.set(2, 1);
    const stone = tex(
      speckleCanvas(
        256,
        '#9a958c',
        ['#7f7a72', '#b8b2a6', '#6e6a63', '#c9c3b6', '#8c877e'],
        1600,
        62,
        2,
        6,
      ),
    );
    stone.repeat.set(2, 1);
    const mortar = tex(
      speckleCanvas(256, '#b3aea4', ['#a29d93', '#c2bdb2', '#9a958b'], 900, 63, 1, 3),
    );
    const mats = [
      lambert('#ffffff', { map: soil }),
      lambert('#3d4a44'),
      lambert('#ffffff', { map: stone }),
      lambert('#ffffff', { map: mortar }),
      lambert('#d4b487'),
    ];
    this.layerMats = mats;
    LAYER_H.forEach((h, i) => {
      let m: Mesh;
      if (i === 4) {
        // Four slabs with joints, as a group in one mesh-like holder.
        const slabs = new Group();
        const s = (W - 0.06) / 2;
        for (let a = 0; a < 2; a++)
          for (let b = 0; b < 2; b++)
            slabs.add(
              mesh(
                box(s - 0.04, h, s - 0.04, 0.025),
                mats[4],
                -W / 4 + a * (W / 2),
                0,
                -W / 4 + b * (W / 2),
              ),
            );
        m = new Mesh();
        m.add(slabs);
      } else if (i === 1) {
        m = mesh(new BoxGeometry(W + 0.12, h, W + 0.12), mats[1], 0, 0, 0);
      } else m = mesh(box(W, h, W, i === 0 ? 0.08 : 0.03), mats[i], 0, 0, 0);
      g.add(m);
      this.layerMeshes.push(m);
    });
    // A tuft of lawn on the ground layer's back edge, so it reads as garden.
    const tuft = new InstancedMesh(bladeGeometry(3), lambert('#5f9a3a', { side: DoubleSide }), 160);
    const r = rng(64);
    for (let i = 0; i < 160; i++) {
      this.dummy.position.set(-W / 2 + r() * W, LAYER_H[0] / 2, -W / 2 + r() * 0.35);
      this.dummy.rotation.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5);
      this.dummy.scale.set(0.06, 0.2 + r() * 0.15, 1);
      this.dummy.updateMatrix();
      tuft.setMatrixAt(i, this.dummy.matrix);
    }
    this.layerMeshes[0].add(tuft);
    g.visible = false;
  }

  // ---------------------------------------------------------------- state
  replay(feature: FeatureId) {
    // Rebuild a feature from scratch: used when its colour or style changes.
    if (this.goal.features[feature] > 0) this.look.features[feature] = 0;
  }

  // Applies this.look and this.choices to every object.
  apply() {
    const L = this.look;
    const P = L.parts;
    const f = L.features;
    const ch = this.choices;
    const sweep = -6.6 + L.tidy * 13.2;
    const u = this.uniforms;
    u.uSweep.value = sweep;
    u.uMow.value = P.lawn;
    u.uBorder.value = P.borders;
    const sweepAt = (x: number) => smooth(sweep + 0.35, sweep - 0.35, x);
    this.plot.scale.setScalar(L.size);
    this.shadowBlob.scale.setScalar(L.size);

    this.applySeason();

    // Hedge: straggly growth shrinks back into the clipped box.
    const th = sweepAt(-4.5) * P.hedge;
    this.hedgeWild.forEach((b, i) => {
      this.dummy.position.set(b.p[0], b.p[1] - th * 0.2, b.p[2]);
      this.dummy.rotation.set(i, i * 2, 0);
      this.dummy.scale.setScalar(Math.max(tiny, b.s * (1 - th)));
      this.dummy.updateMatrix();
      this.hedgeBlobs.setMatrixAt(i, this.dummy.matrix);
    });
    this.hedgeBlobs.instanceMatrix.needsUpdate = true;

    // Fence: the leaning panel straightens up; new fencing replaces it.
    this.leanPanel.rotation.x = -0.3 * (1 - easeOut(sweepAt(4.9) * P.fence));
    this.oldFence.scale.y = Math.max(tiny, 1 - clamp01(f.fencing * 3));
    this.oldFence.visible = f.fencing < 0.34;

    // Weeds go as the mower passes, if weeding is on the list.
    const m = new Matrix4();
    for (const w of this.weeds) {
      w.items.forEach((item, i) => {
        const s = Math.max(tiny, 1 - sweepAt(item.x) * P.weeds);
        m.copy(item.m);
        const e = m.elements;
        // Scale about the item's own base.
        for (const k of [0, 1, 2, 4, 5, 6, 8, 9, 10, 13]) e[k] *= s;
        w.mesh.setMatrixAt(i, m);
      });
      w.mesh.instanceMatrix.needsUpdate = true;
    }

    // Fallen leaves, raked up by the leaf job.
    this.fallenItems.forEach((l, i) => {
      const s = Math.max(tiny, (1 - sweepAt(l.x) * P.leaves) * l.s);
      const covered =
        (f.patio > 0.2 && inRect(l.x, l.z, LAYOUT.patio)) ||
        (f.lawn > 0.2 && inRect(l.x, l.z, LAYOUT.lawn));
      this.dummy.position.set(l.x, 0.03, l.z);
      this.dummy.rotation.set(0, l.r, 0);
      this.dummy.scale.setScalar(covered ? tiny : s);
      this.dummy.updateMatrix();
      this.fallen.setMatrixAt(i, this.dummy.matrix);
    });
    this.fallen.instanceMatrix.needsUpdate = true;

    // Old patio: mossy and sunken, cleaned by weeding, and replaced by a new
    // patio when one is chosen.
    const col = new Color();
    const clean = new Color(C.oldSlab),
      moss = new Color(C.moss);
    const gone = clamp01(f.patio * 4);
    this.oldSlabItems.forEach((s, i) => {
      const t = sweepAt(s.x) * P.weeds;
      const level = sweepAt(s.x) * P.borders;
      this.dummy.position.set(s.x, 0.04 - s.sink * (1 - level) - gone * 0.1, s.z);
      this.dummy.rotation.set(s.tilt * (1 - level), 0, s.tilt * 0.6 * (1 - level));
      this.dummy.scale.set(s.w, 0.08 * (1 - gone) + tiny, s.d);
      this.dummy.updateMatrix();
      this.oldSlabs.setMatrixAt(i, this.dummy.matrix);
      this.oldSlabs.setColorAt(i, col.copy(clean).lerp(moss, (0.35 + (i % 3) * 0.2) * (1 - t)));
    });
    this.oldSlabs.instanceMatrix.needsUpdate = true;
    this.oldSlabs.instanceColor!.needsUpdate = true;
    this.oldSlabs.visible = gone < 1;

    // New patio: slabs drop in one by one with a little bounce.
    const n = this.patioItems.length;
    const delay = 0.55 / n;
    const tone = new Color(PATIO[ch.patio]);
    this.patioItems.forEach((s, i) => {
      const k = clamp01((f.patio * (1 + delay * n) - i * delay) * 2.2);
      this.dummy.position.set(s.x, s.h / 2 + 0.05 + (1 - drop(k)) * 2.6, s.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(s.w, s.h, s.d).multiplyScalar(k > 0 ? 1 : tiny);
      this.dummy.updateMatrix();
      this.patioSlabs.setMatrixAt(i, this.dummy.matrix);
      if (this.colours.patio !== ch.patio)
        this.patioSlabs.setColorAt(
          i,
          col.copy(tone).offsetHSL(0, (s.tint - 0.5) * 0.06, (s.tint - 0.5) * 0.07),
        );
    });
    this.colours.patio = ch.patio;
    this.patioSlabs.instanceMatrix.needsUpdate = true;
    this.patioSlabs.instanceColor!.needsUpdate = true;
    this.patioSlabs.visible = this.mortar.visible = f.patio > 0;

    // Decking: boards slide in from the lawn side, back to front.
    const [dx0, , dx1] = LAYOUT.deck;
    const dn = this.deckItems.length;
    const dTone = new Color(DECK[ch.deck]);
    this.deckItems.forEach((b, i) => {
      const t = easeOut(clamp01(f.decking * 2.2 - (i / dn) * 1.2));
      this.dummy.position.set((dx0 + dx1) / 2 - (1 - t) * 3.2, 0.23 + (1 - t) * 0.5, b.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(t > 0 ? b.w : tiny, 1, 1);
      this.dummy.updateMatrix();
      this.deckBoards.setMatrixAt(i, this.dummy.matrix);
      if (this.colours.deck !== ch.deck)
        this.deckBoards.setColorAt(i, col.copy(dTone).offsetHSL(0, 0, (b.tint - 0.5) * 0.08));
    });
    this.colours.deck = ch.deck;
    this.deckBoards.instanceMatrix.needsUpdate = true;
    this.deckBoards.instanceColor!.needsUpdate = true;
    this.deckBoards.visible = this.deckFrame.visible = f.decking > 0;
    this.deckFrame.position.y = -0.3 * (1 - clamp01(f.decking * 5));

    // Fencing: new panels rise out of the ground, one after another.
    for (const style of Object.keys(this.newFences) as FenceStyle[]) {
      const on = style === ch.fence && f.fencing > 0;
      this.newFences[style].visible = on;
      if (!on) continue;
      const panels = this.newPanels[style];
      panels.forEach((p, i) => {
        p.scale.y = Math.max(tiny, easeBack(clamp01(f.fencing * 1.8 - (i / panels.length) * 0.8)));
      });
    }

    // Turf: strips unroll from the patio end towards the border.
    const [, lz0, , lz1] = LAYOUT.lawn;
    const len = lz1 - lz0;
    this.turf.forEach((t, i) => {
      const p = easeOut(clamp01(f.lawn * 1.6 - (i / this.turf.length) * 0.6));
      const laid = p * len;
      t.strip.visible = f.lawn > 0;
      t.strip.scale.z = Math.max(tiny, laid);
      t.strip.position.z = lz0 + laid / 2;
      const radius = 0.32 * Math.sqrt(1 - p) + tiny;
      t.roll.scale.set(1, radius, radius);
      t.roll.position.set(t.x, radius, lz0 + laid);
      t.roll.rotation.x = laid / Math.max(radius, 0.05);
      t.roll.visible = f.lawn > 0 && p < 0.999;
    });
    u.uTurf.value =
      f.lawn >= 1 ? 10 : f.lawn > 0 ? lz0 + easeOut(clamp01(f.lawn * 1.6 - 0.6)) * len : -10;

    // Stepping stones pop in along the path.
    PATH.forEach(([x, z], i) => {
      const t = clamp01(f.path * 1.6 - (i / PATH.length) * 0.6);
      const k = easeBack(t);
      this.dummy.position.set(x, 0.035 + (1 - easeOut(t)) * 0.6, z);
      this.dummy.rotation.set(0, i * 1.3, 0);
      this.dummy.scale.set(0.33 * k + tiny, 0.07, 0.29 * k + tiny);
      this.dummy.updateMatrix();
      this.stones.setMatrixAt(i, this.dummy.matrix);
    });
    this.stones.instanceMatrix.needsUpdate = true;
    this.stones.visible = f.path > 0;

    // Raised beds rise up out of the lawn.
    this.beds.forEach((b, i) => {
      const t = easeBack(clamp01(f.raised * 1.5 - i * 0.5));
      b.visible = f.raised > 0;
      b.position.y = -(b.userData.h + 0.05) * (1 - t);
    });

    // Lawn blades step aside for stones and beds.
    const key = `${f.path > 0}${f.raised > 0}`;
    if (key !== this.coverKey) {
      this.coverKey = key;
      const arr = this.cover.array as Float32Array;
      for (let i = 0; i < this.grass.count; i++) {
        this.grass.getMatrixAt(i, m);
        const x = m.elements[12],
          z = m.elements[14];
        arr[i] =
          (f.path > 0 &&
            PATH.some(([px, pz]) => Math.hypot((x - px) / 0.36, (z - pz) / 0.32) < 1)) ||
          (f.raised > 0 && LAYOUT.raised.some((r) => inRect(x, z, r, 0.02)))
            ? 1
            : 0;
      }
      this.cover.needsUpdate = true;
    }

    this.plants.update(f.planting, ch.mood);
    const keep = 1 - clamp01(f.planting * 3);
    this.shrubItems.forEach((b, i) => {
      this.dummy.position.set(b.x, b.s * 0.7 * keep, b.z);
      this.dummy.rotation.set(0, i, 0);
      this.dummy.scale.set(b.s * 1.15, b.s * 0.95, b.s).multiplyScalar(Math.max(tiny, keep));
      this.dummy.updateMatrix();
      this.shrubs.setMatrixAt(i, this.dummy.matrix);
    });
    this.shrubs.instanceMatrix.needsUpdate = true;

    // The mower rides the stripe while the hero sweep is part way across,
    // up one stripe and down the next.
    const [lx0, , lx1] = LAYOUT.lawn;
    const mowing = L.tidy > 0.01 && L.tidy < 0.99 && sweep > lx0 && sweep < lx1 && P.lawn > 0.5;
    this.mower.visible = mowing;
    if (mowing) {
      const phase = (Math.PI * (sweep - lx0)) / 1.05;
      this.mower.position.set(
        sweep - 0.15,
        0,
        lz0 + 0.4 + (len - 0.8) * (0.5 - 0.5 * Math.cos(phase)),
      );
      this.mower.rotation.y = Math.sin(phase) >= 0 ? 0 : Math.PI;
    }

    // The service ring.
    const spot = SPOTS[ch.spot];
    this.ring.visible = !!spot && L.highlight > 0.01;
    if (spot) {
      const pad = 0.18;
      this.ring.position.set((spot[0] + spot[2]) / 2, 0.06, (spot[1] + spot[3]) / 2);
      this.ring.scale.set(spot[2] - spot[0] + pad * 2, spot[3] - spot[1] + pad * 2, 1);
      this.ringMat.opacity = L.highlight * (0.75 + 0.25 * Math.sin(this.clock * 4));
    }

    // Layers: pulled apart, with the active one lit.
    let y = 0;
    const total = LAYER_H.reduce((a, b) => a + b, 0) + LAYER_GAP * 4 * L.explode;
    this.layerMeshes.forEach((mesh, i) => {
      mesh.position.y = y + LAYER_H[i] / 2 - total / 2;
      y += LAYER_H[i] + LAYER_GAP * L.explode;
      const mat = this.layerMats[i];
      const active = ch.activeLayer === 4 - i ? 1 : 0;
      mat.emissive.set(C.foxglove).multiplyScalar(active * 0.22 * L.explode);
    });
  }

  private applySeason() {
    const s = this.choices.season;
    const S = SEASONS[s];
    if (s !== this.seasonNow) {
      this.seasonNow = s;
      this.uniforms.uTip.value.set(S.tip);
      this.uniforms.uFrost.value = S.frost;
      this.sun.color.set(S.sun);
      this.sun.intensity = S.sunI;
      this.hemi.color.set(S.sky);
      this.hemi.groundColor.set(S.ground);
      for (let i = 0; i < 9; i++) this.treeLeaves.setColorAt(i, new Color(S.tree[i % 3]));
      this.treeLeaves.instanceColor!.needsUpdate = true;
      this.apples.visible = S.apples;
      this.falling.visible = s === 'autumn';
    }
    if (s === 'autumn') {
      // Ten leaves on a loop, drifting down from the canopy.
      const r = rng(81);
      for (let i = 0; i < 10; i++) {
        const t = (this.clock * 0.12 + i / 10) % 1;
        const a = r() * 6.28;
        this.dummy.position.set(
          -4.3 + Math.cos(a) * 0.9 + Math.sin(t * 9 + i) * 0.3,
          2.6 * (1 - t) + 0.05,
          4.3 + Math.sin(a) * 0.9 - t * 1.2,
        );
        this.dummy.rotation.set(t * 8 + i, t * 5, t * 6);
        this.dummy.scale.setScalar(t > 0.97 ? tiny : 0.1);
        this.dummy.updateMatrix();
        this.falling.setMatrixAt(i, this.dummy.matrix);
      }
      this.falling.instanceMatrix.needsUpdate = true;
    }
  }

  // Eases look → goal; returns true while anything is still moving.
  private ease(dt: number) {
    let moving = false;
    const towards = (cur: number, goal: number, speed: number) => {
      const d = goal - cur;
      if (Math.abs(d) < 0.0005) return goal;
      moving = true;
      return cur + Math.sign(d) * Math.min(Math.abs(d), speed * dt);
    };
    const L = this.look,
      G = this.goal;
    // The sweep crosses the plot in about 1.4 s; builds take about 1.3 s.
    L.tidy = towards(L.tidy, G.tidy, 0.72);
    for (const p of PARTS) L.parts[p] = towards(L.parts[p], G.parts[p], 1.5);
    for (const f of FEATURES)
      L.features[f] = towards(
        L.features[f],
        G.features[f],
        G.features[f] > L.features[f] ? 0.8 : 1.6,
      );
    const k = 1 - Math.exp(-dt * 6);
    for (const key of ['size', 'explode', 'highlight'] as const) {
      const d = G[key] - L[key];
      if (Math.abs(d) > 0.0008) moving = true;
      L[key] += d * (key === 'explode' ? 1 - Math.exp(-dt * 14) : k);
    }
    return moving;
  }

  // Screen placement eased towards the controller's goal.
  update(dt: number, goal: Placement, rate = 8) {
    this.clock += dt;
    let moving = this.ease(dt);
    const k = 1 - Math.exp(-dt * rate);
    const pose = this.pose;
    for (const key of Object.keys(pose) as (keyof Placement)[]) {
      const d = goal[key] - pose[key];
      if (Math.abs(d) > (key === 'scale' ? 0.02 : key === 'x' || key === 'y' ? 0.3 : 0.0005))
        moving = true;
      pose[key] += d * (key === 'visible' ? Math.min(1, k * 0.7) : k);
    }
    // Swap between the plot and the layer model with a quick pop.
    const pk = 1 - Math.exp(-dt * 9);
    for (const which of ['plot', 'layers'] as const) {
      const target = this.choices.show === which ? 1 : 0;
      const d = target - this.pop[which];
      if (Math.abs(d) > 0.002) moving = true;
      this.pop[which] += d * pk;
    }
    const popScale = (v: number) => Math.max(tiny, easeOut(clamp01(v * 1.4 - 0.4)));
    this.plotHolder.scale.setScalar(popScale(this.pop.plot));
    this.plotHolder.visible = this.pop.plot > 0.3;
    this.layersHolder.scale.setScalar(popScale(this.pop.layers));
    this.layersHolder.visible = this.pop.layers > 0.3;
    this.plotHolder.position.y = Math.sin(this.clock * 0.9) * 0.08;

    this.world.position.set(pose.x, pose.y, 0);
    this.world.scale.setScalar(Math.max(1, pose.scale));
    this.world.rotation.set(pose.tilt, pose.spin, 0);
    this.world.visible = pose.visible > 0.02;
    this.renderer.domElement.style.opacity = String(Math.min(1, pose.visible));
    // Keep the shadow camera wrapped round the plot at this size.
    if (Math.abs(pose.scale - this.shadowScale) / Math.max(1, this.shadowScale) > 0.03) {
      this.shadowScale = pose.scale;
      const c = this.sun.shadow.camera;
      const r = 8.4 * this.shadowScale * Math.max(1, this.goal.size);
      Object.assign(c, {
        left: -r,
        right: r,
        top: r,
        bottom: -r,
        near: 1,
        far: 60 * this.shadowScale,
      });
      c.updateProjectionMatrix();
      this.sun.shadow.radius = 3;
    }
    const dir = new Vector3(-0.55, 0.78, 0.42).normalize().multiplyScalar(26 * pose.scale);
    this.sun.position.copy(this.world.position).add(dir);
    this.sun.target.position.copy(this.world.position);
    this.apply();
    return moving;
  }

  resize(w: number, h: number, dpr: number) {
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    // One world unit is one CSS pixel at z = 0.
    cam.position.set(0, 0, h / 2 / Math.tan((cam.fov * Math.PI) / 360));
    cam.near = cam.position.z * 0.25;
    cam.far = cam.position.z * 2.2;
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  }

  // Bounds of what is shown, in plot units, at the largest size it will grow to.
  bounds(show: Show, size = 1): Bounds {
    if (show === 'layers') {
      const total = LAYER_H.reduce((a, b) => a + b, 0) + LAYER_GAP * 4;
      const h = CORNER / 2 + 0.1;
      return { x0: -h, x1: h, y0: -total / 2, y1: total / 2, z0: -h, z1: h };
    }
    const s = size;
    return { x0: -5.3 * s, x1: 5.3 * s, y0: -1.5 * s, y1: 4.5 * s, z0: -5.5 * s, z1: 5.3 * s };
  }
  // Screen placement that fits bounds inside a w×h box, centred on 0,0.
  fit(b: Bounds, w: number, h: number, tilt: number, spin: number, share: number) {
    const cs = Math.cos(spin),
      sn = Math.sin(spin),
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    // Perspective makes the near corners bigger, so refine the scale a few
    // times with the real camera distance (in CSS px).
    const D = this.camera.position.z || 1e6;
    let scale = 1,
      x0 = 0,
      x1 = 0,
      y0 = 0,
      y1 = 0;
    for (let pass = 0; pass < 4; pass++) {
      x0 = y0 = Infinity;
      x1 = y1 = -Infinity;
      for (const x of [b.x0, b.x1])
        for (const z of [b.z0, b.z1])
          for (const y of [b.y0, b.y1]) {
            const rx = x * cs + z * sn;
            const rz = -x * sn + z * cs;
            const sy = y * ct - rz * st;
            const depth = (y * st + rz * ct) * scale;
            const near = pass ? D / Math.max(D * 0.2, D - depth) : 1;
            x0 = Math.min(x0, rx * near);
            x1 = Math.max(x1, rx * near);
            y0 = Math.min(y0, sy * near);
            y1 = Math.max(y1, sy * near);
          }
      scale = Math.min(h / (y1 - y0), w / (x1 - x0)) * share;
    }
    return { scale, x: (-scale * (x0 + x1)) / 2, y: (-scale * (y0 + y1)) / 2 };
  }

  // Screen points (CSS px) on the right-hand edge of each layer, top to
  // bottom, for the labels' leader lines.
  layerPoints() {
    const out: { x: number; y: number }[] = [];
    this.world.updateMatrixWorld();
    const v = new Vector3();
    const h = CORNER / 2 + 0.05;
    for (let i = 4; i >= 0; i--) {
      const y = this.layerMeshes[i].position.y;
      let best = { x: -Infinity, y: 0 };
      for (const [x, z] of [
        [h, h],
        [h, -h],
        [-h, h],
        [-h, -h],
      ]) {
        v.set(x, y, z).applyMatrix4(this.layersHolder.matrixWorld).project(this.camera);
        const sx = ((v.x + 1) / 2) * this.width;
        if (sx > best.x) best = { x: sx, y: ((1 - v.y) / 2) * this.height };
      }
      out.push(best);
    }
    return out;
  }

  // True while something wants frames by itself (wind, autumn, the ring).
  restless() {
    return this.choices.season === 'autumn' || this.look.highlight > 0.05;
  }

  render() {
    this.uniforms.uTime.value = this.clock;
    this.renderer.render(this.scene, this.camera);
  }
  async prepare() {
    await this.renderer.compileAsync(this.scene, this.camera);
    await breathe();
    this.render();
  }
  dispose() {
    this.scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      const mat = m.material as Material | Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    for (const d of this.disposables) d.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

// Many small parts of one material become a single mesh: one draw call.
const place = new Object3D();
function part(geometry: BufferGeometry, x: number, y: number, z: number, rz = 0) {
  place.position.set(x, y, z);
  place.rotation.set(0, 0, rz);
  place.updateMatrix();
  return geometry.applyMatrix4(place.matrix);
}
function merged(parts: BufferGeometry[], material: Material) {
  // Rounded boxes come unindexed and plain ones indexed; merge them alike.
  const flat = parts.map((g) => (g.index ? g.toNonIndexed() : g));
  const geometry = mergeGeometries(flat)!;
  for (const g of new Set([...parts, ...flat])) g.dispose();
  const m = new Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// One fence panel centred on x = 0, standing on y = 0, facing ±z.
function fencePanel(style: FenceStyle, len: number, mat: Material, wonk: number) {
  const parts: BufferGeometry[] = [];
  const w = len - 0.15;
  if (style === 'slatted') {
    for (let i = 0; i < 11; i++)
      parts.push(part(new BoxGeometry(w, 0.13, 0.05), 0, 0.12 + i * 0.165, 0));
    return merged(parts, mat);
  }
  const boards = Math.round(w / 0.15);
  const bw = w / boards;
  const tall = style === 'trellis' ? 1.45 : 1.85;
  const r = rng(Math.round(len * 100));
  for (let i = 0; i < boards; i++)
    parts.push(
      part(
        new BoxGeometry(bw - 0.014, tall, 0.04),
        -w / 2 + (i + 0.5) * bw,
        tall / 2 + 0.02,
        0,
        wonk ? (r() - 0.5) * wonk : 0,
      ),
    );
  parts.push(part(box(w, 0.08, 0.08, 0.015), 0, 0.35, -0.05));
  parts.push(part(box(w, 0.08, 0.08, 0.015), 0, tall - 0.3, -0.05));
  parts.push(part(box(w + 0.02, 0.05, 0.12, 0.015), 0, tall + 0.04, 0));
  if (style === 'trellis') {
    const top = 1.5,
      th = 0.4;
    const n = Math.round(w / 0.22);
    for (let i = -1; i <= n; i++) {
      for (const dir of [1, -1]) {
        const x = -w / 2 + i * (w / n) + w / n / 2;
        if (Math.abs(x) > w / 2 - 0.12) continue;
        parts.push(
          part(new BoxGeometry(0.03, th * 1.45, 0.025), x, top + th / 2, 0, (dir * Math.PI) / 4),
        );
      }
    }
    parts.push(part(box(w + 0.02, 0.05, 0.08, 0.015), 0, top + th + 0.03, 0));
  }
  return merged(parts, mat);
}

function brickTexture() {
  const [c, x] = canvas(512);
  const W = 128,
    H = 512 / 6;
  x.fillStyle = '#d9cdb8';
  x.fillRect(0, 0, 512, 512);
  const r = rng(91);
  for (let row = 0; row < 6; row++)
    for (let i = -1; i < 5; i++) {
      const bx = i * W + (row % 2 ? W / 2 : 0);
      x.fillStyle = ['#b4623f', '#a85738', '#bd6c48', '#9c4f33', '#b25d3b', '#c27250'][
        Math.floor(r() * 6)
      ];
      x.fillRect(bx + 5, row * H + 5, W - 10, H - 10);
      x.fillStyle = 'rgba(60,25,10,0.12)';
      x.fillRect(bx + 5, row * H + H - 14, W - 10, 9);
    }
  return texture(c, true);
}
function leafTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#36663a';
  x.fillRect(0, 0, 256, 256);
  const r = rng(13);
  for (let i = 0; i < 1600; i++) {
    x.fillStyle = ['#2b5530', '#4a7d40', '#3d7038', '#5a8e46', '#23472a'][Math.floor(r() * 5)];
    x.beginPath();
    x.ellipse(r() * 256, r() * 256, 2 + r() * 4, 1 + r() * 2.5, r() * 3, 0, Math.PI * 2);
    x.fill();
  }
  return texture(c);
}

// Ground textures map plot x/z (-5.25..5.25) onto a 1024 canvas, z = -5.25 at the top.
const S = 1024 / 10.5;
const px = (v: number) => (v + 5.25) * S;
function rect(x: CanvasRenderingContext2D, r: readonly number[], pad = 0) {
  x.fillRect(
    px(r[0] - pad),
    px(r[1] - pad),
    (r[2] - r[0] + pad * 2) * S,
    (r[3] - r[1] + pad * 2) * S,
  );
}
function speckle(
  x: CanvasRenderingContext2D,
  colours: string[],
  n: number,
  seed: number,
  r0 = 1,
  r1 = 3,
  area?: readonly number[],
) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    x.fillStyle = colours[Math.floor(r() * colours.length)];
    const cx = area ? px(area[0]) + r() * (area[2] - area[0]) * S : r() * 1024;
    const cy = area ? px(area[1]) + r() * (area[3] - area[1]) * S : r() * 1024;
    x.beginPath();
    x.arc(cx, cy, r0 + r() * (r1 - r0), 0, Math.PI * 2);
    x.fill();
  }
}
// Soft contact shadow along the wall, the fence and the hedge.
function edgeShade(x: CanvasRenderingContext2D) {
  const g = x.createLinearGradient(0, px(-5.0), 0, px(-4.2));
  g.addColorStop(0, 'rgba(25,30,15,0.45)');
  g.addColorStop(1, 'rgba(25,30,15,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, px(-4.2));
  const h = x.createLinearGradient(px(5.0), 0, px(4.3), 0);
  h.addColorStop(0, 'rgba(25,30,15,0.38)');
  h.addColorStop(1, 'rgba(25,30,15,0)');
  x.fillStyle = h;
  x.fillRect(px(4.3), 0, 1024 - px(4.3), 1024);
  const k = x.createLinearGradient(px(-4.05), 0, px(-3.5), 0);
  k.addColorStop(0, 'rgba(25,30,15,0.35)');
  k.addColorStop(1, 'rgba(25,30,15,0)');
  x.fillStyle = k;
  x.fillRect(px(-4.05), px(-1.5), 0.55 * S, 5.1 * S);
}
function paintWild(x: CanvasRenderingContext2D) {
  x.fillStyle = '#4a6a2a';
  x.fillRect(0, 0, 1024, 1024);
  speckle(x, ['#3f5e24', '#5b7a31', '#6b7a35', '#566e2c'], 900, 1, 8, 26);
  speckle(x, ['#8c8a45', '#7d6c3d', '#6b5a35'], 140, 2, 10, 28);
  speckle(x, ['#5a3d2a', '#4a3322'], 60, 3, 6, 16);
  x.fillStyle = '#8f8676';
  rect(x, LAYOUT.oldPatio, 0.05);
  speckle(x, ['#6d7d38', '#5f6f30'], 160, 4, 3, 10, LAYOUT.oldPatio);
  edgeShade(x);
}
function paintTidy(x: CanvasRenderingContext2D) {
  // Borders and beds: dark crumbly soil.
  x.fillStyle = C.soil;
  x.fillRect(0, 0, 1024, 1024);
  speckle(x, ['#4a3222', '#6b4a33', '#3e2a1d', '#77563b'], 2600, 5, 1, 3);
  // Gravel where the patio goes, bark where the deck goes, until they arrive.
  x.fillStyle = '#b9ad98';
  rect(x, LAYOUT.patio);
  speckle(x, ['#a69a85', '#cfc4b0', '#9a8f7c', '#d8cfbe'], 1800, 6, 1, 2.5, LAYOUT.patio);
  x.fillStyle = '#6a4a32';
  rect(x, LAYOUT.deck);
  speckle(x, ['#7d5a3c', '#5a3d2a', '#8a6545'], 900, 7, 2, 5, LAYOUT.deck);
  // Lawn: mown stripes with a crisp, cut edge.
  const [x0, z0, x1, z1] = LAYOUT.lawn;
  const stripe = 1.05;
  for (let i = 0; ; i++) {
    const a = -5 + i * stripe;
    if (a > x1) break;
    const l = Math.max(a, x0),
      r = Math.min(a + stripe, x1);
    if (r <= l) continue;
    x.fillStyle = i % 2 ? '#7cb24b' : '#55882f';
    x.fillRect(px(l), px(z0), (r - l) * S, (z1 - z0) * S);
  }
  speckle(x, ['rgba(40,70,25,0.25)', 'rgba(150,190,90,0.2)'], 1400, 8, 1, 2.5, LAYOUT.lawn);
  x.strokeStyle = 'rgba(40,28,18,0.8)';
  x.lineWidth = 3;
  x.strokeRect(px(x0), px(z0), (x1 - x0) * S, (z1 - z0) * S);
  edgeShade(x);
}

// --------------------------------------------------------------- planting
type PlantKind = 'lavender' | 'rose' | 'spire' | 'daisy' | 'grass' | 'ball' | 'hosta' | 'fern';
const MOODS: Record<Mood, { kinds: PlantKind[]; flowers: string[]; spires: string[] }> = {
  cottage: {
    kinds: ['lavender', 'rose', 'spire', 'daisy', 'lavender', 'grass', 'rose', 'spire'],
    flowers: ['#e86f9a', '#f4f0e6', '#c9418a', '#f7b6c8'],
    spires: ['#9a7cc9', '#d65c9a', '#8d6fc0'],
  },
  cool: {
    kinds: ['ball', 'fern', 'hosta', 'grass', 'ball', 'daisy', 'fern', 'hosta'],
    flowers: ['#f4f1e8', '#dfe8d8'],
    spires: ['#cfe0c8'],
  },
  bright: {
    kinds: ['daisy', 'spire', 'rose', 'grass', 'daisy', 'spire', 'rose', 'lavender'],
    flowers: ['#f2a93b', '#e5482d', '#f7d23e', '#e8357a'],
    spires: ['#3d6fd1', '#e5482d', '#5a4fd0'],
  },
};
class PlantSet {
  private dummy = new Object3D();
  private slots: { x: number; z: number; s: number; r: number }[] = [];
  private meshes: InstancedMesh[];
  private mound: InstancedMesh;
  private heads: InstancedMesh;
  private spikes: InstancedMesh;
  private blades: InstancedMesh;
  private parts: { mesh: InstancedMesh; slot: number; m: Matrix4; colour: string }[] = [];
  private mood: Mood | '' = '';
  private last = -1;
  constructor(parent: Group) {
    const r = rng(61);
    const [bx0, bz0, bx1, bz1] = LAYOUT.border;
    for (let i = 0; i < 20; i++)
      this.slots.push({
        x: bx0 + 0.25 + (i / 19) * (bx1 - bx0 - 0.5) + (r() - 0.5) * 0.12,
        z: i % 2 ? bz0 + 0.22 : bz1 - 0.28,
        s: 1.25 + r() * 0.35,
        r: r(),
      });
    const [kx0, kz0, kx1, kz1] = LAYOUT.backBed;
    for (let i = 0; i < 4; i++)
      this.slots.push({
        x: kx0 + 0.3 + (i / 3) * (kx1 - kx0 - 0.6),
        z: (kz0 + kz1) / 2 + (i % 2 ? 0.2 : -0.15),
        s: 1.2 + r() * 0.3,
        r: r(),
      });
    const mat = () => new MeshLambertMaterial({ color: '#ffffff', flatShading: true });
    this.mound = new InstancedMesh(new IcosahedronGeometry(1, 1), mat(), 260);
    this.heads = new InstancedMesh(new IcosahedronGeometry(1, 0), mat(), 900);
    this.spikes = new InstancedMesh(new ConeGeometry(1, 1, 6).translate(0, 0.5, 0), mat(), 600);
    this.blades = new InstancedMesh(
      bladeGeometry(3),
      new MeshLambertMaterial({ color: '#ffffff', side: DoubleSide }),
      400,
    );
    this.meshes = [this.mound, this.heads, this.spikes, this.blades];
    for (const m of this.meshes) {
      m.castShadow = m.receiveShadow = true;
      m.count = 0;
      m.frustumCulled = false;
      parent.add(m);
    }
  }
  private build(mood: Mood) {
    const M = MOODS[mood];
    const r = rng(71);
    this.parts = [];
    const d = this.dummy;
    const add = (mesh: InstancedMesh, slot: number, colour: string) => {
      d.updateMatrix();
      this.parts.push({ mesh, slot, m: d.matrix.clone(), colour });
    };
    this.slots.forEach((_, si) => {
      const kind = M.kinds[si % M.kinds.length];
      const flower = M.flowers[si % M.flowers.length];
      const spire = M.spires[si % M.spires.length];
      d.rotation.set(0, 0, 0);
      if (kind === 'lavender') {
        d.position.set(0, 0.14, 0);
        d.scale.set(0.3, 0.2, 0.3);
        add(this.mound, si, '#7d9a78');
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2 + r() * 0.3,
            rr = 0.06 + r() * 0.12;
          d.position.set(Math.cos(a) * rr, 0.18, Math.sin(a) * rr);
          d.rotation.set(Math.sin(a) * rr * 2.6, 0, -Math.cos(a) * rr * 2.6);
          d.scale.set(0.022, 0.36 + r() * 0.14, 0.022);
          add(this.spikes, si, spire);
        }
      } else if (kind === 'rose') {
        d.position.set(0, 0.3, 0);
        d.scale.set(0.34, 0.32, 0.34);
        add(this.mound, si, '#3f6f35');
        for (let k = 0; k < 7; k++) {
          const a = r() * Math.PI * 2,
            e = r() * 1.1;
          d.position.set(
            Math.cos(a) * Math.cos(e) * 0.33,
            0.3 + Math.sin(e) * 0.31,
            Math.sin(a) * Math.cos(e) * 0.33,
          );
          d.rotation.set(r(), r(), r());
          d.scale.setScalar(0.075);
          add(this.heads, si, flower);
        }
      } else if (kind === 'spire') {
        d.position.set(0, 0.12, 0);
        d.scale.set(0.24, 0.16, 0.24);
        add(this.mound, si, '#4f7d3a');
        // Foxglove-ish spires: a stem with bells stacked up it.
        for (let k = 0; k < 3; k++) {
          const sx = (r() - 0.5) * 0.22,
            sz = (r() - 0.5) * 0.22,
            tall = 0.7 + r() * 0.35;
          d.rotation.set(0, 0, 0);
          d.position.set(sx, 0.1, sz);
          d.scale.set(0.018, tall, 0.018);
          add(this.spikes, si, '#4f7d3a');
          for (let b = 0; b < 7; b++) {
            const y = 0.35 + (b / 7) * (tall - 0.25);
            const bell = 0.075 * (1 - b / 9);
            d.position.set(sx + Math.cos(b * 2.4) * 0.03, y, sz + Math.sin(b * 2.4) * 0.03);
            d.rotation.set(b, b * 2, 0);
            d.scale.set(bell, bell * 1.25, bell);
            add(this.heads, si, spire);
          }
        }
      } else if (kind === 'daisy') {
        d.position.set(0, 0.12, 0);
        d.scale.set(0.32, 0.17, 0.32);
        add(this.mound, si, '#5b8a3c');
        for (let k = 0; k < 10; k++) {
          d.position.set((r() - 0.5) * 0.5, 0.26 + r() * 0.08, (r() - 0.5) * 0.5);
          d.rotation.set(r(), r(), r());
          d.scale.set(0.06, 0.03, 0.06);
          add(this.heads, si, flower);
        }
      } else if (kind === 'grass') {
        for (let k = 0; k < 16; k++) {
          d.position.set((r() - 0.5) * 0.1, 0, (r() - 0.5) * 0.1);
          d.rotation.set(0, r() * Math.PI * 2, 0);
          d.rotateX(0.25 + r() * 0.45);
          d.scale.set(0.06, 0.6 + r() * 0.35, 1);
          add(this.blades, si, mood === 'cool' ? '#8fae8a' : '#c9b46a');
        }
      } else if (kind === 'ball') {
        d.position.set(0, 0.3, 0);
        d.scale.setScalar(0.32);
        add(this.mound, si, '#2e5a2e');
      } else if (kind === 'hosta') {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          d.position.set(Math.cos(a) * 0.15, 0.12, Math.sin(a) * 0.15);
          d.rotation.set(0, -a, 0.5);
          d.scale.set(0.22, 0.06, 0.12);
          add(this.mound, si, k % 2 ? '#6f9a8a' : '#87ab8f');
        }
      } else {
        for (let k = 0; k < 10; k++) {
          d.position.set(0, 0, 0);
          d.rotation.set(0, (k / 10) * Math.PI * 2, 0);
          d.rotateX(0.7 + r() * 0.3);
          d.scale.set(0.16, 0.5 + r() * 0.15, 1);
          add(this.blades, si, '#4f8a3f');
        }
      }
    });
    const counts = new Map<InstancedMesh, number>();
    const col = new Color();
    for (const p of this.parts) {
      const i = counts.get(p.mesh) ?? 0;
      counts.set(p.mesh, i + 1);
      p.mesh.setColorAt(i, col.set(p.colour));
    }
    for (const m of this.meshes) {
      m.count = counts.get(m) ?? 0;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  update(progress: number, mood: Mood) {
    if (mood !== this.mood) {
      this.mood = mood;
      this.build(mood);
      this.last = -1;
    }
    for (const mesh of this.meshes) mesh.visible = progress > 0;
    if (progress === this.last) return;
    this.last = progress;
    const counts = new Map<InstancedMesh, number>();
    const slotM = new Matrix4();
    const m = new Matrix4();
    const n = this.slots.length;
    for (const p of this.parts) {
      const slot = this.slots[p.slot];
      const s = Math.max(tiny, easeBack(clamp01(progress * 1.7 - (p.slot / n) * 0.7)) * slot.s);
      slotM.makeRotationY(slot.r * 6.28).setPosition(slot.x, 0, slot.z);
      slotM.multiply(m.makeScale(s, s, s));
      const i = counts.get(p.mesh) ?? 0;
      counts.set(p.mesh, i + 1);
      p.mesh.setMatrixAt(i, m.multiplyMatrices(slotM, p.m));
    }
    for (const mesh of this.meshes) mesh.instanceMatrix.needsUpdate = true;
  }
}
