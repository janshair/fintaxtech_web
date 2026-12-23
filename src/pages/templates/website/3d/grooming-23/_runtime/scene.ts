// One dog on one grooming table. Everything is modelled in code; nothing is
// downloaded except the lighting: Studio Small 09 HDRI by Sergej Majboroda,
// Poly Haven, CC0, shrunk to a 1 KB map (light.webp).
import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CustomBlending,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  EquirectangularReflectionMapping,
  FloatType,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LatheGeometry,
  LinearFilter,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  RedFormat,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  reviveDog,
  SHADOW_SIZE,
  SHADOW_SPAN,
  type DogData,
  type DogMesh,
  type Size,
  type V3,
} from './dog';
import {
  createFur,
  moveUniforms,
  MOVE_GLSL,
  COLOURS,
  type CoatType,
  type ColourId,
  type Volumes,
} from './fur';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, k: number, dt: number) => mix(a, b, 1 - Math.exp(-k * dt));
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

// Where each part of the groom sits on the 0 to 1 timeline.
export const STAGES = {
  bath: [0.03, 0.25],
  rinse: [0.25, 0.38],
  dry: [0.38, 0.56],
  trim: [0.56, 0.84],
  finish: [0.84, 1],
} as const;

type Light = { texture: DataTexture; sh: Vector3[] };
// Unpack the 8-bit map ((x / 24) ^ 1/3) and project it for the coat's soft light.
async function loadLight(url: string): Promise<Light> {
  const image = await createImageBitmap(await (await fetch(url)).blob(), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  const { width: w, height: h } = image;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(image, 0, 0);
  const px = g.getImageData(0, 0, w, h).data;
  const data = new Float32Array(w * h * 4);
  const sh = Array.from({ length: 9 }, () => new Vector3());
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4,
        o = ((h - 1 - y) * w + x) * 4;
      const rgb = [0, 1, 2].map((k) => 24 * (px[i + k] / 255) ** 3);
      data.set([...rgb, 1], o);
      const lat = Math.PI * (0.5 - (y + 0.5) / h),
        lon = 2 * Math.PI * ((x + 0.5) / w - 0.5);
      const d = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
      const area = ((2 * Math.PI) / w) * (Math.PI / h) * Math.cos(lat);
      const basis = [
        0.282095,
        0.488603 * d[1],
        0.488603 * d[2],
        0.488603 * d[0],
        1.092548 * d[0] * d[1],
        1.092548 * d[1] * d[2],
        0.315392 * (3 * d[2] * d[2] - 1),
        1.092548 * d[0] * d[2],
        0.546274 * (d[0] * d[0] - d[1] * d[1]),
      ];
      for (let k = 0; k < 9; k++)
        sh[k].add(new Vector3(...(rgb as V3)).multiplyScalar(basis[k] * area));
    }
  const texture = new DataTexture(data, w, h, RGBAFormat, FloatType);
  texture.mapping = EquirectangularReflectionMapping;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return { texture, sh };
}

// Who shapes the dog: a worker on the page, plain functions in the stills.
export type Workshop = {
  dog(size: Size, cell: number): Promise<DogData>;
  noise(): Promise<Volumes>;
};
export type Wear = 'bandana' | 'bow' | 'none';
export type Focus = 'paws' | 'ears' | '';
// What the groomer is doing right now. The page moves these; the scene draws them.
export type Drive = {
  g: number; // the whole groom, 0 scruffy to 1 finished
  tidy: number; // 1: the trim only touches face, feet and bottom
  shed: number;
  nails: number;
  shake: number;
  worn: number; // 1: the bandana or bow is on, whatever `g` says
  spritz: number;
  tool: 'clipper' | 'comb'; // what the trim is done with
};
export const REST: Drive = {
  g: 0,
  tidy: 0,
  shed: 0,
  nails: 0,
  shake: 0,
  worn: 0,
  spritz: 0,
  tool: 'clipper',
};
export type SceneOptions = {
  workshop: Workshop;
  base: string;
  mobile: boolean;
  bandana: string;
  mat: string;
  displayFont: string;
  size?: Size;
};

export async function createDogScene(canvas: HTMLCanvasElement, options: SceneOptions) {
  const { mobile } = options;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.5, 40);
  const bin: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (bin.push(x), x);

  const [light, noise] = await Promise.all([
    loadLight(options.base + 'light.webp'),
    options.workshop.noise(),
  ]);
  const pmrem = new PMREMGenerator(renderer);
  const env = keep(pmrem.fromEquirectangular(light.texture));
  scene.environment = env.texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();
  light.texture.dispose();
  // One balanced studio level, whatever the map's own exposure.
  const level = 1.05 / ((light.sh[0].x + light.sh[0].y + light.sh[0].z) / 3 / 0.886227);
  light.sh.forEach((v) => v.multiplyScalar(level * 0.78));
  const key = new DirectionalLight('#fff3e2', 1.7);
  key.position.set(-0.55, 0.75, 0.62).multiplyScalar(8);
  scene.add(key);

  const world = new Group(); // the table turns, and the dog with it
  const dogRoot = new Group();
  const headRig = new Group();
  world.add(dogRoot);
  dogRoot.add(headRig);
  scene.add(world);

  const move = moveUniforms();
  const fur = createFur(move, light.sh, mobile ? 2 : 4, noise);
  let shells = mobile ? 10 : 18;

  const solid = (color: string, roughness: number, extra: Record<string, unknown> = {}) =>
    keep(new MeshPhysicalMaterial({ color, roughness, ...extra }));

  // ------------------------------------------------------------------ table
  const TOP = 1.6;
  const matColour = new Color(options.mat);
  {
    const edge: Vector2[] = [];
    const r = 0.055;
    edge.push(new Vector2(0, -0.17), new Vector2(TOP - 0.1, -0.17));
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI;
      edge.push(new Vector2(TOP - 0.05 + Math.cos(a) * r, -0.115 + Math.sin(a) * r));
    }
    edge.push(new Vector2(TOP - 0.07, -0.06));
    const board = new Mesh(keep(new LatheGeometry(edge, 128)), solid('#e8d2ae', 0.5));
    // The rubber mat, ribbed in rings with a soft lip.
    const rib: Vector2[] = [new Vector2(TOP - 0.06, -0.062)];
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      rib.push(new Vector2(TOP - 0.09 + Math.cos(a) * 0.03, -0.035 + Math.sin(a) * 0.035));
    }
    for (let R = TOP - 0.14; R > 0.1; R -= 0.062)
      rib.push(
        new Vector2(R, 0),
        new Vector2(R - 0.012, -0.012),
        new Vector2(R - 0.024, -0.012),
        new Vector2(R - 0.036, 0),
      );
    rib.push(new Vector2(0, 0));
    const mat = new Mesh(keep(new LatheGeometry(rib, 128)), solid('#ffffff', 0.78));
    (mat.material as MeshPhysicalMaterial).color.copy(matColour);
    const steel = solid('#d9dcdb', 0.28, { metalness: 0.9 });
    const collar = new Mesh(keep(new CylinderGeometry(0.42, 0.5, 0.1, 64)), steel);
    collar.position.y = -0.22;
    const post = new Mesh(keep(new CylinderGeometry(0.17, 0.17, 0.4, 48)), steel);
    post.position.y = -0.42;
    // A heavy round foot, so the table stands on the page by itself.
    const foot: Vector2[] = [
      new Vector2(0, -0.56),
      new Vector2(0.2, -0.56),
      new Vector2(0.3, -0.6),
    ];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI / 2 - (i / 8) * Math.PI;
      foot.push(new Vector2(0.86 + Math.cos(a) * 0.045, -0.675 + Math.sin(a) * 0.045));
    }
    foot.push(new Vector2(0, -0.72));
    const base = new Mesh(keep(new LatheGeometry(foot.reverse(), 96)), solid('#e8d2ae', 0.5));
    world.add(board, mat, collar, post, base);
  }
  const shadowMap = keep(
    new DataTexture(new Uint8Array(SHADOW_SIZE ** 2), SHADOW_SIZE, SHADOW_SIZE, RedFormat),
  );
  shadowMap.magFilter = shadowMap.minFilter = LinearFilter;
  const shadow = new Mesh(
    keep(new CircleGeometry(TOP - 0.1, 96)),
    keep(
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        uniforms: { map: { value: shadowMap }, wet: { value: 0 }, scale: { value: 1 } },
        vertexShader: `varying vec2 q; uniform float scale; void main(){ q = vec2(position.x, -position.y)/(${SHADOW_SPAN.toFixed(2)}*scale)+.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `varying vec2 q; uniform sampler2D map; void main(){ float d = texture2D(map,q).r; gl_FragColor = vec4(.1,.13,.11, d*d*.35 + d*.42); }`,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.004;
  shadow.renderOrder = 1;
  world.add(shadow);

  // Guard hairs: one narrow blade, planted a few thousand times.
  const HAIRS = mobile ? 3000 : 9000;
  const blade = keep(new InstancedBufferGeometry());
  {
    const pos: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= 6; i++) {
      pos.push(-1, i / 6, 0, 1, i / 6, 0);
      if (i < 6) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    blade.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    blade.setIndex(idx);
    blade.instanceCount = HAIRS;
  }
  const hairs = new Mesh(blade, fur.hairs);
  hairs.frustumCulled = false;
  hairs.renderOrder = 4;
  dogRoot.add(hairs);
  function plant(cover: Float32Array) {
    const made: Record<string, InstancedBufferAttribute> = {};
    const rnd = seeded(5),
      n = dog.position.length / 3;
    const sets: [string, number, Float32Array][] = [
      ['iRoot', 3, dog.position],
      ['iNormal', 3, dog.normal],
      ['iFlow', 3, dog.flow],
      ['iBent', 3, dog.bent],
      ['iBone', 3, dog.bone],
      ['iInfo', 4, dog.info],
      ['iCover', 1, cover],
    ];
    const pick = new Uint32Array(HAIRS),
      off = new Float32Array(HAIRS * 3),
      seed = new Float32Array(HAIRS * 4);
    const LOCK = 6;
    for (let i = 0; i < HAIRS;) {
      const v = Math.floor(rnd() * n);
      if (dog.info[v * 4] < 0.34) continue;
      // Nothing across the eyes.
      const [x, y, z] = dog.position.subarray(v * 3, v * 3 + 3);
      if (
        dog.marks.eyes.some(({ at }) => Math.hypot(x - at[0], (y - at[1]) * 0.75, z - at[2]) < 0.24)
      )
        continue;
      const nv = new Vector3().fromArray(dog.normal, v * 3);
      const lock = [rnd(), rnd(), rnd(), rnd()];
      for (let j = 0; j < LOCK && i < HAIRS; j++, i++) {
        pick[i] = v;
        const o = new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.1);
        o.addScaledVector(nv, -o.dot(nv) - 0.012).toArray(off, i * 3);
        seed.set(
          [
            clamp(lock[0] + (rnd() - 0.5) * 0.3),
            lock[1] + (rnd() - 0.5) * 0.06,
            lock[2] + (rnd() - 0.5) * 0.12,
            lock[3],
          ],
          i * 4,
        );
      }
    }
    made.iOff = new InstancedBufferAttribute(off, 3);
    for (const [name, k, from] of sets) {
      const to = new Float32Array(HAIRS * k);
      pick.forEach((v, i) => to.set(from.subarray(v * k, v * k + k), i * k));
      made[name] = new InstancedBufferAttribute(to, k);
    }
    made.iSeed = new InstancedBufferAttribute(seed, 4);
    return made;
  }

  // -------------------------------------------------------------- the face
  const gloss = solid('#140d0b', 0.12, { clearcoat: 1, clearcoatRoughness: 0.04 });
  const glint = keep(new MeshBasicMaterial({ color: '#ffffff' }));
  const noseSkin = solid('#231a1a', 0.34, { clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const tongueSkin = solid('#e2747c', 0.42, { clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const ball = keep(new SphereGeometry(1, 40, 28));
  const eyes: { group: Group; glints: Mesh[] }[] = [];
  for (let i = 0; i < 2; i++) {
    const group = new Group();
    const eye = new Mesh(ball, gloss);
    eye.scale.set(0.098, 0.106, 0.07);
    const spark = new Mesh(ball, glint);
    spark.scale.setScalar(0.021);
    spark.position.set(-0.03, 0.042, 0.055);
    const small = new Mesh(ball, glint);
    small.scale.setScalar(0.009);
    small.position.set(0.033, -0.03, 0.06);
    group.add(eye, spark, small);
    headRig.add(group);
    eyes.push({ group, glints: [spark, small] });
  }
  const nose = new Mesh(ball, noseSkin);
  nose.scale.set(0.125, 0.09, 0.085);
  const tongue = new Mesh(ball, tongueSkin);
  const smile = new Mesh(new BufferGeometry(), noseSkin);
  headRig.add(nose, tongue, smile);
  const horn = solid('#3a2c28', 0.35, { clearcoat: 0.4 });
  const claws = Array.from({ length: 8 }, () => {
    const m = new Mesh(ball, horn);
    dogRoot.add(m);
    return m;
  });

  // --------------------------------------------------------------- bandana
  const cloth = keep(
    new MeshPhysicalMaterial({
      side: DoubleSide,
      roughness: 1,
      specularIntensity: 0.25,
      sheen: 0.5,
      sheenRoughness: 0.5,
    }),
  );
  const print = document.createElement('canvas');
  print.width = 1024;
  print.height = 640;
  const printMap = keep(new CanvasTexture(print));
  printMap.colorSpace = SRGBColorSpace;
  printMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  cloth.map = printMap;
  const plain = keep(
    new MeshPhysicalMaterial({
      roughness: 1,
      specularIntensity: 0.25,
      sheen: 0.5,
      side: DoubleSide,
    }),
  );
  const bandana = new Group();
  const bib = new Mesh(new BufferGeometry(), cloth);
  const band = new Mesh(new BufferGeometry(), plain);
  const knot = new Group();
  for (const [x, y, z, sx, sy, sz, r] of [
    [0, 0, 0, 0.09, 0.075, 0.075, 0],
    [0.13, -0.05, -0.02, 0.13, 0.05, 0.03, -0.5],
    [-0.13, -0.05, -0.02, 0.13, 0.05, 0.03, 0.5],
  ]) {
    const m = new Mesh(ball, plain);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.z = r;
    knot.add(m);
  }
  bandana.add(bib, band, knot);
  dogRoot.add(bandana);

  // The bow: two ribbon loops, two notched tails and a knot.
  const bow = new Group();
  {
    const strip = (path: (t: number) => V3, wide: (t: number) => number, notch = 0) => {
      const pos: number[] = [],
        idx: number[] = [],
        N = 30,
        M = 6;
      for (let i = 0; i <= N; i++)
        for (let j = 0; j <= M; j++) {
          const v = (j / M) * 2 - 1,
            t = Math.min(1, i / N) * (1 - notch * (1 - Math.abs(v)) * (i / N));
          const [x, y, z] = path(t);
          pos.push(x, y + 0.012 * (1 - v * v), z + v * wide(t));
          if (i < N && j < M) {
            const a = i * (M + 1) + j;
            idx.push(a, a + 1, a + M + 1, a + 1, a + M + 2, a + M + 1);
          }
        }
      const g = keep(new BufferGeometry());
      g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return new Mesh(g, plain);
    };
    for (const side of [-1, 1]) {
      bow.add(
        strip(
          (t) => {
            const a = t * Math.PI * 2;
            const out = (1 - Math.cos(a)) / 2;
            return [
              side * (0.02 + out * 0.27),
              Math.sin(a) * 0.095 * (0.35 + out * 0.8) + out * 0.045,
              0,
            ];
          },
          (t) => 0.035 + 0.055 * Math.sin(t * Math.PI),
        ),
        strip(
          (t) => [side * (0.02 + t * 0.2), 0.01 - t * 0.05 - t * t * 0.09, 0.03 + t * 0.09],
          (t) => 0.026 + 0.035 * t,
          0.3,
        ),
      );
    }
    const tie = new Mesh(ball, plain);
    tie.scale.set(0.05, 0.048, 0.055);
    bow.add(tie);
  }
  headRig.add(bow);
  let words = '',
    bandanaColour = options.bandana;
  function drawBandana() {
    const g = print.getContext('2d')!,
      W = print.width,
      H = print.height;
    plain.color.set(bandanaColour);
    cloth.color.set('#ffffff');
    g.fillStyle = bandanaColour;
    g.fillRect(0, 0, W, H);
    // A faint weave, so it reads as cotton.
    for (let i = 0; i < W; i += 5) {
      g.fillStyle = i % 10 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)';
      g.fillRect(i, 0, 2, H);
      g.fillRect(0, i, W, 2);
    }
    // A stitched hem, sewn just inside the edge.
    g.strokeStyle = 'rgba(255,246,228,.75)';
    g.lineWidth = 5;
    g.setLineDash([17, 12]);
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const u = i / 40,
        s = Math.abs(u * 2 - 1);
      const x = W / 2 + (u - 0.5) * W * 0.9,
        y = (1 - s) * (1 + 0.1 * s) * H * 0.9;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#fffaf0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // The cloth narrows to a point, so lower lines get less room.
    const list = words.trim().split(/\s+/).filter(Boolean);
    let best: { size: number; lines: string[] } = { size: 0, lines: [words] };
    for (let n = 1; n <= Math.min(3, list.length); n++) {
      const tryLines = (cuts: number[]) => {
        const lines: string[] = [];
        let from = 0;
        for (const c of [...cuts, list.length]) {
          lines.push(list.slice(from, c).join(' '));
          from = c;
        }
        g.font = `800 100px ${options.displayFont}`;
        let size = 178;
        for (let pass = 0; pass < 6; pass++)
          lines.forEach((line, i) => {
            const y = 104 + size * (0.5 + i * 0.94);
            const room = W * 0.48 * clamp(1.08 - y / 620, 0.12, 1);
            size = Math.min(size, (room / g.measureText(line).width) * 100);
          });
        if (size > best.size) best = { size, lines };
      };
      if (n === 1) tryLines([]);
      else if (n === 2) for (let a = 1; a < list.length; a++) tryLines([a]);
      else
        for (let a = 1; a < list.length - 1; a++)
          for (let b = a + 1; b < list.length; b++) tryLines([a, b]);
    }
    g.font = `800 ${best.size}px ${options.displayFont}`;
    best.lines.forEach((line, i) => g.fillText(line, W / 2, 104 + best.size * (0.5 + i * 0.94)));
    printMap.needsUpdate = true;
  }

  // --------------------------------------------------------------- bubbles
  const MAX = mobile ? 200 : 400;
  const bubbleGeometry = keep(new InstancedBufferGeometry());
  {
    const s = new SphereGeometry(1, mobile ? 14 : 20, mobile ? 10 : 14);
    bubbleGeometry.index = s.index;
    bubbleGeometry.setAttribute('position', s.attributes.position);
    bubbleGeometry.instanceCount = MAX;
  }
  const bubbleMaterial = keep(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      uniforms: { ...move, uGrow: { value: 0 }, uSlide: { value: 0 }, uFar: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec3 aAt; attribute vec3 aOut; attribute vec3 aBone; attribute vec4 aSeed; attribute vec4 aLand;
        uniform float uGrow, uSlide; varying vec3 vN; varying vec3 vV; varying float vSeed; varying float vFade; varying vec3 vP;
        ${MOVE_GLSL}
        void main(){
          float born = smoothstep(aSeed.y*.75, aSeed.y*.75+.25, uGrow);
          float gone = clamp((uSlide*1.5 - aSeed.z*.5), 0., 1.);
          float r = aSeed.x * born * (1. + .06*sin(uClock*2.3 + aSeed.w*30.)) * (1. - smoothstep(.72, 1., gone));
          float s = gone*gone;
          vec3 at = aAt + aOut*r*.72;
          // Slide out past the coat, then down to the mat.
          vec3 p = mix(at, aLand.xyz + vec3(0., r, 0.), vec3(smoothstep(0.,.55,gone)*.85, s, smoothstep(0.,.55,gone)*.85));
          vec3 wob = 1. + .05*sin(position.yzx*4. + uClock*3. + aSeed.w*40.);
          p = move(p, aAt, aBone*(1.-gone), 1.);
          vec4 mv = modelViewMatrix*vec4(p + position*r*wob, 1.);
          vN = normalize(normalMatrix*position); vV = normalize(-mv.xyz); vSeed = aSeed.w; vP = position;
          vFade = born;
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vN; varying vec3 vV; varying float vSeed; varying float vFade; varying vec3 vP; uniform float uClock;
        void main(){
          vec3 n = normalize(vN); float f = 1. - max(0., dot(n, normalize(vV)));
          // Thin-film colour: a soap skin that thickens towards the bottom.
          float film = 2.4 + vSeed*1.6 + n.y*-1.1 + f*2.2 + .5*sin(vP.x*3.+vP.y*4.+uClock*.8+vSeed*20.);
          vec3 tint = .5 + .5*cos(6.283*(film*vec3(.78,.92,1.12) + vec3(0.,.18,.42)));
          tint = mix(vec3(.96,.98,1.), tint, .5);
          float rim = smoothstep(.35,1.,f);
          vec3 h = normalize(vec3(-.5,.7,.62));
          float spot = smoothstep(.965,.985, dot(n,h)) + .55*smoothstep(.975,.99, dot(n, normalize(vec3(.5,-.62,.5))));
          vec3 c = mix(vec3(1.), tint, .95);
          float a = clamp((.1 + rim*.72 + spot*.9)*vFade, 0., .95);
          c = mix(c, vec3(1.), min(1.,spot));
          gl_FragColor = vec4(min(c,vec3(1.))*a, a);
        }`,
    }),
  );
  const bubbles = new Mesh(bubbleGeometry, bubbleMaterial);
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 5;
  dogRoot.add(bubbles);

  // -------------------------------------------- clipper, offcuts, burrs, leaf
  const clipper = new Group();
  {
    const shellPaint = solid('#5b2340', 0.38, { clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const steel = solid('#e3e6e5', 0.22, { metalness: 0.95 });
    const grip = new Mesh(keep(new RoundedBoxGeometry(0.2, 0.62, 0.17, 6, 0.08)), shellPaint);
    grip.position.y = 0.44;
    const neckPiece = new Mesh(
      keep(new RoundedBoxGeometry(0.22, 0.14, 0.13, 4, 0.045)),
      solid('#f3e7d2', 0.5),
    );
    neckPiece.position.y = 0.12;
    const blade = new Mesh(keep(new RoundedBoxGeometry(0.25, 0.09, 0.05, 3, 0.015)), steel);
    blade.position.set(0, 0.03, 0.02);
    clipper.add(grip, neckPiece, blade);
    const tooth = keep(new RoundedBoxGeometry(0.013, 0.06, 0.03, 1, 0.005));
    for (let i = 0; i < 11; i++) {
      const t = new Mesh(tooth, steel);
      t.position.set((i - 5) * 0.022, -0.025, 0.02);
      clipper.add(t);
    }
    const button = new Mesh(ball, solid('#f3e7d2', 0.5));
    button.scale.set(0.035, 0.055, 0.02);
    button.position.set(0, 0.55, 0.085);
    clipper.add(button);
  }
  dogRoot.add(clipper);
  // A comb for de-shedding and for pulling out a wiry coat.
  const comb = new Group();
  {
    const paint = solid('#5b2340', 0.38, { clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const steel = solid('#e3e6e5', 0.22, { metalness: 0.95 });
    const handle = new Mesh(keep(new RoundedBoxGeometry(0.11, 0.5, 0.075, 5, 0.036)), paint);
    handle.position.y = 0.36;
    const head = new Mesh(keep(new RoundedBoxGeometry(0.42, 0.08, 0.06, 4, 0.025)), steel);
    head.position.y = 0.09;
    comb.add(handle, head);
    const pin = keep(new CylinderGeometry(0.0075, 0.004, 0.12, 8));
    for (let i = 0; i < 15; i++) {
      const t = new Mesh(pin, steel);
      t.position.set((i - 7) * 0.027, 0.0, 0);
      comb.add(t);
    }
  }
  dogRoot.add(comb);
  // Nail clippers: two sprung handles and a small steel bite.
  const nipper = new Group();
  const jaws: Group[] = [];
  {
    const paint = solid('#5b2340', 0.38, { clearcoat: 0.6, clearcoatRoughness: 0.25 });
    const steel = solid('#e3e6e5', 0.22, { metalness: 0.95 });
    for (const side of [-1, 1]) {
      const half = new Group();
      const arm = new CatmullRomCurve3([
        new Vector3(0, 0, 0),
        new Vector3(side * 0.05, 0.1, 0),
        new Vector3(side * 0.11, 0.28, 0),
        new Vector3(side * 0.09, 0.5, 0),
      ]);
      half.add(new Mesh(keep(new TubeGeometry(arm, 24, 0.028, 10)), paint));
      const end = new Mesh(ball, paint);
      end.scale.setScalar(0.028);
      end.position.set(side * 0.09, 0.5, 0);
      const beak = new CatmullRomCurve3([
        new Vector3(0, 0.02, 0),
        new Vector3(-side * 0.055, -0.05, 0),
        new Vector3(-side * 0.012, -0.13, 0),
      ]);
      half.add(end, new Mesh(keep(new TubeGeometry(beak, 16, 0.017, 8)), steel));
      nipper.add(half);
      jaws.push(half);
    }
    const rivet = new Mesh(ball, steel);
    rivet.scale.set(0.035, 0.035, 0.03);
    nipper.add(rivet);
  }
  dogRoot.add(nipper);
  const SNIPS = mobile ? 46 : 84;
  const snipMaterial = keep(new MeshStandardMaterial({ roughness: 1, side: DoubleSide }));
  const tuft = keep(new BufferGeometry());
  {
    // Seven tapered hairs, fanned from one end.
    const pos: number[] = [],
      idx: number[] = [];
    for (let k = 0; k < 7; k++) {
      const a = (k - 3) * 0.13,
        long = 0.15 + ((k * 5) % 7) * 0.012;
      for (let i = 0; i <= 5; i++) {
        const t = i / 5,
          w = 0.0065 * (1 - t * 0.9),
          bend = t * t * 0.06,
          x = Math.sin(a) * t * long + bend,
          y = Math.cos(a) * t * long,
          z = (k % 2 ? 0.012 : -0.008) * t + bend * 0.5;
        pos.push(x - w, y, z, x + w, y, z);
        if (i) {
          const o = pos.length / 3 - 4;
          idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
        }
      }
    }
    tuft.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    tuft.setIndex(idx);
    tuft.computeVertexNormals();
  }
  const snips = new InstancedMesh(tuft, snipMaterial, SNIPS);
  snips.instanceMatrix.setUsage(DynamicDrawUsage);
  snips.frustumCulled = false;
  dogRoot.add(snips);
  type Snip = {
    t: number;
    from: Vector3;
    out: Vector3;
    spin: number;
    size: number;
    land: number;
    tidy: boolean;
  };
  let snipList: Snip[] = [];

  const leafShape = new Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.1, 0.05, 0.12, 0.19, 0, 0.32);
  leafShape.bezierCurveTo(-0.12, 0.19, -0.1, 0.05, 0, 0);
  const leafGeometry = keep(new ShapeGeometry(leafShape, 14));
  {
    const p = leafGeometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.35 * p.getX(i) ** 2 * 8 + Math.sin(p.getY(i) * 9) * 0.02);
    leafGeometry.computeVertexNormals();
  }
  const leaves: { mesh: Mesh; at: Vector3; q: Quaternion; bone: number }[] = [];
  for (const colour of ['#8a9a3f', '#b5652c']) {
    const mesh = new Mesh(leafGeometry, solid(colour, 0.7, { side: DoubleSide }));
    mesh.scale.setScalar(1);
    dogRoot.add(mesh);
    leaves.push({ mesh, at: new Vector3(), q: new Quaternion(), bone: 0 });
  }

  // Burrs, for a coat that has been through a hedge backwards.
  const burrGeometry = keep(
    mergeGeometries([
      new SphereGeometry(0.034, 12, 8),
      ...Array.from({ length: 30 }, (_, i) => {
        const y = 1 - (2 * (i + 0.5)) / 30,
          a = i * 2.39996,
          d = new Vector3(
            Math.cos(a) * Math.sqrt(1 - y * y),
            y,
            Math.sin(a) * Math.sqrt(1 - y * y),
          );
        return new CylinderGeometry(0.0015, 0.005, 0.03, 5)
          .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d))
          .translate(d.x * 0.044, d.y * 0.044, d.z * 0.044);
      }),
    ]),
  );
  const husk = solid('#6d5a2c', 0.9);
  const burrs = Array.from({ length: mobile ? 6 : 9 }, () => {
    const mesh = new Mesh(burrGeometry, husk);
    dogRoot.add(mesh);
    return { mesh, at: new Vector3(), bone: 0 };
  });

  // The cologne: a puff of little four-point stars.
  const STARS = 34;
  const starGeometry = keep(new InstancedBufferGeometry());
  starGeometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  );
  starGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  starGeometry.instanceCount = STARS;
  {
    const rnd = seeded(12),
      seed = new Float32Array(STARS * 4);
    for (let i = 0; i < STARS * 4; i++) seed[i] = rnd();
    starGeometry.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4));
  }
  const starMaterial = keep(
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: { value: 0 }, uY: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed; uniform float uT, uY; varying vec2 q; varying float vOn; varying float vTone;
        void main(){
          float a = aSeed.x*6.283, y = mix(.35, 1.75, aSeed.y)*uY;
          float t = clamp((uT - aSeed.z*.55)/.45, 0., 1.);
          vec3 p = vec3(cos(a)*(.72+aSeed.w*.35), y + t*.16, sin(a)*(.85+aSeed.w*.4));
          float s = (.045 + .06*aSeed.w) * sin(t*3.1416);
          vec4 mv = modelViewMatrix*vec4(p,1.);
          float c = cos(t*1.2), n = sin(t*1.2);
          mv.xy += mat2(c,n,-n,c)*position.xy*s; mv.z += .35;
          q = position.xy; vOn = t; vTone = aSeed.x*3.;
          gl_Position = projectionMatrix*mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 q; varying float vOn; varying float vTone;
        void main(){
          float d = pow(abs(q.x),.5) + pow(abs(q.y),.5);
          float a = 1. - smoothstep(.86, 1., d);
          vec3 c = vTone < 1. ? vec3(1.,.985,.94) : vTone < 2. ? vec3(.95,.70,.24) : vec3(.36,.70,.58);
          gl_FragColor = vec4(c, a);
        }`,
    }),
  );
  const stars = new Mesh(starGeometry, starMaterial);
  stars.frustumCulled = false;
  stars.renderOrder = 6;
  dogRoot.add(stars);

  // ------------------------------------------------------------- build a dog
  let dog!: DogMesh;
  let coat: Mesh | undefined;
  let size: Size = 'medium',
    type: CoatType = 'double',
    knots = 1,
    wear: Wear = 'bandana';
  const point = (p: V3) => new Vector3(...p);

  // Lay cloth on the chest: walk down the skin from a ring round the neck.
  function drape() {
    const m = dog.marks;
    const C = new Vector3(0, mix(m.bodyY, m.neck[1], 0.62), mix(m.front, m.neck[2], 0.35));
    const axis = new Vector3(
      0,
      m.head[1] - m.bodyY,
      (m.head[2] - m.front) * 1.5 + 0.12,
    ).normalize();
    const ahead = new Vector3(0, -axis.z, axis.y).normalize();
    const right = new Vector3(1, 0, 0);
    const GAP = 0.045;
    const ringAt = (a: number, gap: number) => {
      const dir = ahead.clone().multiplyScalar(Math.cos(a)).addScaledVector(right, Math.sin(a));
      const p = C.clone();
      for (let i = 0; i < 40; i++) {
        const d = dog.sdf(p.x, p.y, p.z) - gap;
        if (d > -0.002) break;
        p.addScaledVector(dir, Math.max(0.01, -d * 0.7));
      }
      return p;
    };
    const U = 48,
      Vn = 20,
      wide = 1.75,
      // Never long enough to touch the table on a short dog.
      drop = Math.min(0.86 * m.bodyR * 2, (C.y - 0.3) * 0.92);
    const grid: Vector3[] = [];
    for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1;
      const p = ringAt(u * wide, GAP + 0.02);
      const long = drop * (1 - Math.abs(u)) * (1 + 0.1 * Math.abs(u)) + 0.012;
      for (let j = 0; j <= Vn; j++) {
        grid.push(p.clone());
        const n = point(dog.slope(p.x, p.y, p.z));
        const down = new Vector3(-p.x * 0.55, -1, 0);
        down.addScaledVector(n, -down.dot(n) * 0.82).normalize();
        p.addScaledVector(down, long / Vn);
        const gap = GAP + 0.02 + 0.05 * (j / Vn) * (1 - Math.abs(u));
        const d = dog.sdf(p.x, p.y, p.z);
        if (d < gap) p.addScaledVector(n, gap - d);
        else p.z -= Math.min(0.012, d - gap);
      }
    }
    const at = (i: number, j: number) => grid[i * (Vn + 1) + j];
    for (let pass = 0; pass < 5; pass++)
      for (let i = 1; i < U; i++)
        for (let j = 1; j <= Vn; j++) {
          const p = at(i, j),
            q = at(i - 1, j)
              .clone()
              .add(at(i + 1, j))
              .multiplyScalar(0.5);
          p.lerp(q, 0.35);
          const d = dog.sdf(p.x, p.y, p.z);
          if (d < GAP) p.addScaledVector(point(dog.slope(p.x, p.y, p.z)), GAP - d);
        }
    // Soft folds fall away from the knot.
    const pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (let i = 0; i <= U; i++)
      for (let j = 0; j <= Vn; j++) {
        const u = i / U,
          v = j / Vn,
          s = Math.abs(u * 2 - 1);
        const p = at(i, j),
          n = point(dog.slope(p.x, p.y, p.z));
        const fold =
          Math.sin(s * 19 + v * 1.5) * 0.014 * smooth(0.4, 0.85, s) + Math.sin(v * 7 - 1) * 0.006;
        p.addScaledVector(n, Math.max(0, fold + 0.01));
        pos.push(p.x, p.y, p.z);
        uv.push(u, 1 - v * (1 - s) * (1 + 0.1 * s));
        if (i < U && j < Vn) {
          const a = i * (Vn + 1) + j;
          idx.push(a, a + 1, a + Vn + 1, a + 1, a + Vn + 2, a + Vn + 1);
        }
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const ring = Array.from({ length: 40 }, (_, i) => ringAt((i / 40) * Math.PI * 2, GAP + 0.02));
    const roll = rolled(new CatmullRomCurve3(ring, true));
    const tie = ringAt(Math.PI, GAP + 0.07);
    const front = ringAt(0, GAP + 0.02);
    // Press the coat flat wherever cloth sits on it.
    const solidPoints = [...grid, ...ring];
    const count = dog.position.length / 3,
      cover = new Float32Array(count),
      // Loose hairs need more room, or they hang across the cloth.
      clear = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const x = dog.position[i * 3],
        y = dog.position[i * 3 + 1],
        z = dog.position[i * 3 + 2];
      if (y < m.bodyY - 0.6 || Math.abs(z - C.z) > 1) continue;
      let near = 9;
      for (const p of solidPoints)
        near = Math.min(near, (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2);
      cover[i] = 1 - smooth(0.12, 0.27, Math.sqrt(near));
      clear[i] = 1 - smooth(0.3, 0.46, Math.sqrt(near));
      // The beard is tucked up, so it never trails over the name.
      const tuck =
        (1 - smooth(m.nose[1] - 0.24, m.nose[1] - 0.08, y)) *
        smooth(C.z, C.z + 0.2, z) *
        smooth(front.y - 0.12, front.y, y);
      cover[i] = Math.max(cover[i], tuck * 0.8);
      clear[i] = Math.max(clear[i], tuck);
    }
    return { cover, clear, cloth: g, roll, tie, tip: at(U / 2, Vn).clone(), front };
  }

  // A roll of twisted cloth, not a hose: ridges wind round it and it sags a little.
  function rolled(path: CatmullRomCurve3) {
    const along = 180,
      around = 18,
      g = new TubeGeometry(path, along, 0.047, around, true),
      p = g.attributes.position,
      c = new Vector3(),
      q = new Vector3();
    for (let i = 0; i <= along; i++) {
      path.getPointAt((i % along) / along, c);
      for (let j = 0; j <= around; j++) {
        const k = i * (around + 1) + j,
          a = (j / around) * Math.PI * 2,
          t = (i / along) * Math.PI * 2;
        const ridge =
          Math.sin(a * 2 + t * 9) * 0.15 +
          Math.sin(a * 3 - t * 5 + 1) * 0.1 +
          Math.sin(t * 7) * 0.07;
        q.fromBufferAttribute(p, k)
          .sub(c)
          .multiplyScalar(1 + ridge)
          .add(c);
        p.setXYZ(k, q.x, q.y, q.z);
      }
    }
    g.computeVertexNormals();
    return g;
  }

  function seat() {
    const m = dog.marks;
    const rnd = seeded(91);
    const count = dog.position.length / 3;
    const at = new Float32Array(MAX * 3),
      out = new Float32Array(MAX * 3),
      bone = new Float32Array(MAX * 3),
      seed = new Float32Array(MAX * 4),
      land = new Float32Array(MAX * 4);
    const length = fur.length[0];
    for (let i = 0; i < MAX;) {
      const v = Math.floor(rnd() * count),
        o = v * 3;
      const x = dog.position[o],
        y = dog.position[o + 1],
        z = dog.position[o + 2];
      if (rnd() > smooth(0.12, m.bodyY + 0.25, y) || rnd() > 0.5 + dog.normal[o + 1] * 0.5 + 0.12)
        continue;
      if (
        Math.hypot(
          Math.abs(x) - Math.abs(m.eyes[1].at[0]),
          y - m.eyes[1].at[1],
          z - m.eyes[1].at[2],
        ) < 0.27
      )
        continue;
      if (Math.hypot(x, y - m.nose[1], z - m.nose[2]) < 0.27) continue;
      const lift = dog.info[v * 4] * length * 0.55;
      const n = [dog.normal[o], dog.normal[o + 1], dog.normal[o + 2]];
      const p = [x + n[0] * lift, y + n[1] * lift, z + n[2] * lift];
      const r = 0.018 + Math.pow(rnd(), 3) * 0.105;
      if (
        dog.sdf(p[0] + n[0] * r * 0.72, p[1] + n[1] * r * 0.72, p[2] + n[2] * r * 0.72) <
        r * 0.66
      )
        continue;
      at.set(p, i * 3);
      out.set(n, i * 3);
      bone.set([dog.bone[o], dog.bone[o + 1], dog.bone[o + 2]], i * 3);
      seed.set([r, rnd(), rnd(), rnd()], i * 4);
      const a = Math.atan2(p[2], p[0] || 0.01);
      const far = Math.max(m.bodyR + 0.3, Math.hypot(p[0], p[2]) + 0.22);
      land.set([Math.cos(a) * far, 0, Math.sin(a) * far, 0], i * 4);
      i++;
    }
    bubbleGeometry.setAttribute('aAt', new InstancedBufferAttribute(at, 3));
    bubbleGeometry.setAttribute('aOut', new InstancedBufferAttribute(out, 3));
    bubbleGeometry.setAttribute('aBone', new InstancedBufferAttribute(bone, 3));
    bubbleGeometry.setAttribute('aSeed', new InstancedBufferAttribute(seed, 4));
    bubbleGeometry.setAttribute('aLand', new InstancedBufferAttribute(land, 4));

    snipList = [];
    while (snipList.length < SNIPS) {
      const v = Math.floor(rnd() * count),
        o = v * 3;
      if (dog.position[o + 1] < 0.35 || dog.info[v * 4] < 0.5) continue;
      const from = new Vector3(dog.position[o], dog.position[o + 1], dog.position[o + 2]);
      const n = new Vector3(dog.normal[o], dog.normal[o + 1], dog.normal[o + 2]);
      from.addScaledVector(n, length * 0.8);
      snipList.push({
        t: along(from.z),
        from,
        out: n,
        spin: rnd() * 6,
        size: 0.7 + rnd() * 0.9,
        land: rnd(),
        tidy:
          from.y < 0.4 ||
          from.distanceTo(fur.uniforms.uFaceAt.value) < 0.7 ||
          from.distanceTo(fur.uniforms.uRearAt.value) < 0.6,
      });
    }
    // One leaf behind the ear, one stuck on the back.
    const spots: [V3, V3, number, number][] = [
      [[0.2, m.head[1] + 0.2, m.head[2] + 0.12], [0.3, 0.9, 0.62], 2.5, 1],
      [[0.1, m.bodyY, m.back + 0.3], [0.55, 1, 0], 2.1, 0],
    ];
    spots.forEach(([from, dir, turn, onHead], i) => {
      const d = new Vector3(...dir).normalize(),
        p = new Vector3(...from).addScaledVector(d, 1.3);
      for (let k = 0; k < 50; k++) p.addScaledVector(d, -Math.max(0, dog.sdf(p.x, p.y, p.z)) * 0.8);
      p.addScaledVector(d, length * 0.5);
      leaves[i].at.copy(p);
      leaves[i].bone = onHead;
      leaves[i].q
        .setFromUnitVectors(new Vector3(0, 0, 1), d)
        .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), turn));
    });
    scatterBurrs();
  }
  function scatterBurrs() {
    const rnd = seeded(33),
      count = dog.position.length / 3;
    burrs.forEach((b) => {
      let o = 0;
      do o = Math.floor(rnd() * count) * 3;
      while (
        dog.position[o + 1] < dog.marks.bodyY * 0.75 ||
        dog.info[(o / 3) * 4] < 0.75 ||
        dog.normal[o + 2] < 0.05 ||
        Math.hypot(
          dog.position[o],
          dog.position[o + 1] - dog.marks.nose[1],
          dog.position[o + 2] - dog.marks.nose[2],
        ) < 0.5
      );
      b.at.set(dog.position[o], dog.position[o + 1], dog.position[o + 2]);
      b.at.addScaledVector(
        new Vector3(dog.normal[o], dog.normal[o + 1], dog.normal[o + 2]),
        fur.length[0] * 0.4 * dog.info[(o / 3) * 4],
      );
      b.bone = dog.bone[o];
    });
  }
  const along = (z: number) =>
    (z - fur.uniforms.uSpan.value.x) / (fur.uniforms.uSpan.value.y - fur.uniforms.uSpan.value.x);

  // One finished dog per size, kept so going back to it costs nothing.
  type Kennel = {
    dog: DogMesh;
    coat: InstancedBufferGeometry;
    hairs: Record<string, InstancedBufferAttribute>;
    wear: ReturnType<typeof drape>;
    smile: BufferGeometry;
    lip: Vector3;
    span: [number, number];
  };
  const kennel = new Map<Size, Kennel>();
  const waiting = new Map<Size, Promise<Kennel>>();
  const pause = () => new Promise((done) => setTimeout(done));
  function whelp(which: Size) {
    let job = waiting.get(which);
    if (!job) {
      job = (async () => {
        const made = reviveDog(await options.workshop.dog(which, mobile ? 0.068 : 0.056));
        const before = dog;
        // The helpers read the current dog, so swap it in for one step at a time.
        const as = <T>(work: () => T) => {
          const now = dog;
          dog = made;
          const out = work();
          dog = now ?? before;
          return out;
        };
        await pause();
        const wear = as(drape);
        await pause();
        const hairsFor = as(() => plant(wear.clear));
        await pause();
        const g = new InstancedBufferGeometry();
        g.setAttribute('position', new BufferAttribute(made.position, 3));
        g.setAttribute('normal', new BufferAttribute(made.normal, 3));
        g.setAttribute('aFlow', new BufferAttribute(made.flow, 3));
        g.setAttribute('aBent', new BufferAttribute(made.bent, 3));
        g.setAttribute('aBone', new BufferAttribute(made.bone, 3));
        g.setAttribute('aInfo', new BufferAttribute(made.info, 4));
        g.setAttribute('aCover', new BufferAttribute(wear.cover, 1));
        g.setIndex(new BufferAttribute(made.index, 1));
        let lo = 9,
          hi = -9;
        for (let i = 2; i < made.position.length; i += 3) {
          lo = Math.min(lo, made.position[i]);
          hi = Math.max(hi, made.position[i]);
        }
        // A small smile under the nose, with the tongue just showing.
        const line = made.marks.smile.map((p) =>
          point(p).addScaledVector(point(made.slope(...p)), 0.006),
        );
        const k: Kennel = {
          dog: made,
          coat: g,
          hairs: hairsFor,
          wear,
          smile: new TubeGeometry(new CatmullRomCurve3(line), 60, 0.0095, 8),
          lip: line[10],
          span: [lo, hi],
        };
        kennel.set(which, k);
        return k;
      })();
      waiting.set(which, job);
    }
    return job;
  }
  let claw: Vector3[] = [];
  function place(k: Kennel) {
    dog = k.dog;
    const m = dog.marks;
    fur.uniforms.uSpan.value.set(...k.span);
    k.coat.instanceCount = shells;
    if (!coat) {
      coat = new Mesh(k.coat, fur.material);
      coat.frustumCulled = false;
      coat.renderOrder = 3;
      dogRoot.add(coat);
    } else coat.geometry = k.coat;
    for (const name in k.hairs) blade.setAttribute(name, k.hairs[name]);
    bib.geometry = k.wear.cloth;
    band.geometry = k.wear.roll;
    knot.position.copy(k.wear.tie);
    knot.rotation.x = -0.5;
    shadowMap.image.data!.set(dog.shadow);
    shadowMap.needsUpdate = true;
    (shadow.material as ShaderMaterial).uniforms.scale.value = dog.scale;
    dogRoot.scale.setScalar(dog.scale);
    move.uHeadAt.value.set(...m.neck);
    move.uEarAt.value.set(...m.ear);
    move.uTailAt.value.set(...m.tail);
    move.uBodyY.value = m.bodyY;
    fur.uniforms.uFaceAt.value.set(0, m.nose[1] + 0.02, m.nose[2] - 0.02);
    fur.uniforms.uRearAt.value.set(0, m.bodyY + 0.02, m.back - m.bodyR * 0.85);
    starMaterial.uniforms.uY.value = m.top / 1.9;
    const z = new Vector3(0, 0, 1);
    eyes.forEach(({ group }, i) => {
      const e = m.eyes[i],
        out = point(e.out);
      out.x *= 0.75;
      out.y *= 0.4;
      out.normalize();
      group.position.set(...e.at).addScaledVector(out, 0.002);
      group.quaternion.setFromUnitVectors(z, out);
    });
    nose.position.set(m.nose[0], m.nose[1] + 0.02, m.nose[2] + 0.012);
    smile.geometry = k.smile;
    tongue.position.set(0.012, k.lip.y - 0.062, k.lip.z - 0.02);
    tongue.scale.set(0.066, 0.082, 0.04);
    tongue.rotation.set(0.35, 0, 0.08);
    claw = m.claws.map(point);
    // The bow sits on top of the head, a little to one side.
    const up = new Vector3(0.5, 1, 0.42).normalize(),
      p = point(m.head).addScaledVector(up, 1.4);
    for (let i = 0; i < 50; i++) p.addScaledVector(up, -Math.max(0, dog.sdf(p.x, p.y, p.z)) * 0.8);
    bowAt.copy(p);
    bowUp.copy(up);
    seat();
  }
  const bowAt = new Vector3(),
    bowUp = new Vector3();

  // ---------------------------------------------------------------- motion
  const pose = { yaw: -0.5, pitch: 0.12, distance: 8, target: new Vector3(0, 1.03, 0) };
  const goal = { yaw: -0.5, pitch: 0.12, distance: 8, target: new Vector3(0, 1.03, 0) };
  const mood = { tilt: 0, tiltGoal: 0, look: 0.26, wag: 1, ear: 0, earAt: 2, blink: 3 };
  const drive: Drive = { ...REST };
  let clock = 0,
    // One coat or size becoming another: shrink, change, grow.
    turning = 1,
    change: (() => void) | undefined,
    dyeing = 0,
    focusOn = 0,
    focusWant = 0;
  const headMatrix = new Matrix4(),
    m3 = new Matrix3();
  const scratch = new Object3D();

  // The whole groom is a pure function of one number, so scroll can scrub it.
  function applyGroom() {
    const { g, tidy, shed, nails } = drive;
    const u = fur.uniforms;
    // A bath and a brush take the knots out, whatever comes after.
    const brushed = smooth(STAGES.rinse[0], STAGES.dry[1], g);
    const dip = turning < 1 ? 1 - 0.86 * Math.sin(Math.PI * turning) : 1;
    fur.brush(brushed, shed, dip);
    u.uTidy.value = tidy;
    u.uFeet.value = smooth(0, 0.04, nails) * (1 - smooth(0.96, 1, nails));
    const s = STAGES;
    const foam =
      smooth(s.bath[0], s.bath[1] - 0.03, g) * (1 - smooth(s.rinse[0], s.rinse[1] - 0.03, g));
    const wet =
      smooth(s.bath[0], s.bath[0] + 0.08, g) * (1 - smooth(s.dry[0] + 0.02, s.dry[1] - 0.04, g));
    u.uFoam.value = foam;
    u.uWet.value = wet;
    const blowing =
      smooth(s.dry[0], s.dry[0] + 0.04, g) * (1 - smooth(s.dry[1] - 0.03, s.dry[1] + 0.02, g));
    u.uWind.value = blowing;
    u.uWarm.value = blowing;
    u.uFluff.value = smooth(s.dry[0] + 0.05, s.dry[1], g) * (1 - smooth(0.9, 1, g));
    u.uTrim.value = mix(-0.08, 1.08, clamp((g - s.trim[0]) / (s.trim[1] - s.trim[0])));
    bubbleMaterial.uniforms.uGrow.value = smooth(s.bath[0], s.bath[1], g);
    bubbleMaterial.uniforms.uSlide.value = clamp((g - s.rinse[0]) / (s.rinse[1] - s.rinse[0]));
    bubbles.visible = g > s.bath[0] && g < s.rinse[1];
    const shaking = smooth(0.85, 0.87, g) * (1 - smooth(0.9, 0.935, g));
    move.uShake.value = Math.max(shaking, drive.shake) * 0.19;
    const on = Math.max(smooth(0.935, 0.985, g), drive.worn);
    const cloth = wear === 'bandana' ? on : 0;
    u.uCover.value = cloth;
    bandana.visible = cloth > 0.01;
    const pop = on < 1 ? on + Math.sin(on * Math.PI) * 0.16 : 1;
    const n = dog.marks.neck;
    bandana.scale.setScalar(Math.max(0.01, pop));
    bandana.position.set(0, n[1] * (1 - pop) * 0.95, n[2] * (1 - pop));
    bow.visible = wear === 'bow' && on > 0.01;
    if (bow.visible) {
      const cutHere = clamp((g - s.trim[0]) / (s.trim[1] - s.trim[0])) * (1 - tidy);
      bow.position
        .copy(bowAt)
        .addScaledVector(bowUp, 0.045 + 0.72 * mix(u.uLength.value.x, u.uLength.value.y, cutHere));
      bow.quaternion.setFromUnitVectors(
        new Vector3(0, 1, 0),
        new Vector3(0.3, 0.75, 0.85).normalize(),
      );
      bow.scale.setScalar(Math.max(0.01, pop) * 1.4);
    }
    claw.forEach((p, i) => {
      const done = smooth(i / 8, (i + 1) / 8, nails);
      claws[i].scale.set(0.024, 0.021, mix(0.062, 0.036, done));
      claws[i].position.set(p.x, p.y, p.z + u.uLength.value.y * 0.12 + mix(0.03, 0.012, done));
    });
    stars.visible = drive.spritz > 0 && drive.spritz < 1;
    starMaterial.uniforms.uT.value = drive.spritz;

    // Three sweeping strokes while the tool works from tail to nose.
    const t = clamp((g - s.trim[0]) / (s.trim[1] - s.trim[0]));
    const trimming = t > 0 && t < 1,
      shedding = shed > 0 && shed < 1;
    clipper.visible = trimming && drive.tool === 'clipper';
    comb.visible = shedding || (trimming && drive.tool === 'comb');
    const tool = comb.visible ? comb : clipper;
    if (trimming || shedding) {
      const work = shedding ? shed : t;
      const [z0, z1] = u.uSpan.value.toArray();
      const m = dog.marks;
      const p = new Vector3(),
        up = new Vector3();
      if (tidy) {
        // Bottom, then a foot, then the face.
        const stops: [V3, V3][] = [
          [
            [0.12, m.bodyY + 0.1, m.back - 0.1],
            [0.45, 0.35, -1],
          ],
          [
            [m.paws[2][0], 0.24, m.paws[2][2]],
            [0.9, 0.45, 0.5],
          ],
          [
            [0.34, m.nose[1] - 0.16, m.nose[2] - 0.42],
            [1, -0.25, 0.02],
          ],
        ];
        const at = clamp(work * 3 - 0.5, 0, 2),
          i = Math.min(1, Math.floor(at)),
          f = smooth(0.25, 0.75, at - i);
        const from = point(stops[i][0]).lerp(point(stops[i + 1][0]), f);
        const dir = point(stops[i][1])
          .lerp(point(stops[i + 1][1]), f)
          .normalize();
        p.copy(from).addScaledVector(dir, 1.2);
        for (let k = 0; k < 40; k++)
          p.addScaledVector(dir, -Math.max(0, dog.sdf(p.x, p.y, p.z) - 0.1) * 0.8);
        // Lift away between stops, and nibble at each one.
        p.addScaledVector(dir, 0.3 * Math.sin(f * Math.PI) + 0.025 * Math.sin(work * 80));
        up.copy(dir)
          .add(new Vector3(0, mix(0.45, -0.5, smooth(1.3, 1.9, at)), 0))
          .normalize();
      } else {
        const z = shedding ? mix(z0 + 0.3, m.front, (work * 3) % 1) : mix(z0, z1, u.uTrim.value);
        const a = shedding
          ? 0.35 + 0.42 * Math.floor(work * 3)
          : 0.72 + 0.4 * Math.sin(t * Math.PI * 7);
        const onHead = z > m.front + 0.15;
        const inside = clamp(z, m.back - 0.2, m.nose[2] - 0.35);
        const dir = new Vector3(Math.sin(a), Math.cos(a), 0);
        // Long fluff on the head needs more room than the cut coat behind it.
        const gap = shedding
          ? u.uLength.value.x * 0.7
          : mix(
              u.uLength.value.y * 0.75,
              u.uLength.value.x * 0.62,
              smooth(m.front, m.front + 0.35, z),
            );
        p.set(0, onHead ? m.head[1] : m.bodyY, inside).addScaledVector(dir, 1.5);
        for (let k = 0; k < 40; k++)
          p.addScaledVector(dir, -Math.max(0, dog.sdf(p.x, p.y, p.z) - gap) * 0.8);
        p.z = Math.min(z, p.z + 0.2) - 0.03;
        if (tool === comb) p.addScaledVector(dir, 0.07);
        up.copy(dir)
          .add(new Vector3(0.05, 0.12, -0.75))
          .normalize();
      }
      tool.position.copy(p);
      tool.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), up);
      if (tool === clipper) tool.position.x += Math.sin(clock * 90) * 0.003;
      tool.scale.setScalar(
        (tool === comb ? 1.6 : 1.35) * smooth(0, 0.05, work) * (1 - smooth(0.95, 1, work)) + 0.001,
      );
    }
    nipper.visible = nails > 0 && nails < 1;
    if (nipper.visible) {
      const at = Math.min(7.99, nails * 8),
        i = Math.floor(at),
        bite = Math.sin((at - i) * Math.PI);
      const hop = i < 7 ? smooth(0.7, 1, at - i) : 0;
      nipper.position.copy(claws[i].position).lerp(claws[Math.min(7, i + 1)].position, hop);
      nipper.position.y += 0.06 + 0.1 * Math.sin(hop * Math.PI);
      nipper.position.z += 0.13;
      nipper.rotation.set(0.75, 0, -0.75);
      jaws.forEach((j, k) => (j.rotation.z = (k ? -1 : 1) * (0.2 - 0.2 * bite)));
      nipper.scale.setScalar(0.8 * smooth(0, 0.05, nails) * (1 - smooth(0.96, 1, nails)) + 0.001);
    }
    snips.visible = shedding || (g > s.trim[0] && g < 0.93);
    if (snips.visible) {
      snipList.forEach((q, i) => {
        // A tidy-up drops hair only where it cuts.
        const here = !tidy || q.tidy;
        const age = shedding
          ? (shed * 1.25 - q.land * 0.8) * 2.6
          : here
            ? (u.uTrim.value - q.t) * 3.1
            : 0;
        const fall = Math.max(0, age);
        const y = Math.max(0.03, q.from.y + fall * 0.35 - fall * fall * 2.4);
        const drift = Math.min(fall, 0.95);
        const r = Math.hypot(q.from.x, q.from.z) || 1;
        scratch.position.set(
          q.from.x + (q.out.x * 0.35 + (q.from.x / r) * 0.35) * drift,
          y,
          q.from.z + (q.out.z * 0.25 + (q.from.z / r) * 0.25) * drift,
        );
        scratch.rotation.set(
          q.spin + drift * 5,
          q.spin * 2 + drift * 3,
          y > 0.031 ? drift * 4 : 1.5,
        );
        scratch.scale.setScalar(
          age <= 0
            ? 0.0001
            : q.size *
                (1 - (shedding ? smooth(0.86, 0.99, shed) : smooth(0.87, 0.92, g))) *
                (1 - smooth(0, 0.08, nails)),
        );
        scratch.updateMatrix();
        snips.setMatrixAt(i, scratch.matrix);
      });
      snips.instanceMatrix.needsUpdate = true;
    }
    leaves.forEach((leaf, i) => {
      const f = clamp((g - 0.05 - i * 0.05) / 0.09);
      leaf.mesh.visible = f < 1 && knots > 0 && turning >= 1;
      const p = leaf.at.clone();
      if (leaf.bone) p.applyMatrix4(headMatrix);
      p.x += f * 0.7;
      p.y = Math.max(0.05, p.y - f * f * 2.6);
      leaf.mesh.position.copy(p);
      leaf.mesh.quaternion.copy(leaf.q);
      if (f > 0) leaf.mesh.rotateZ(f * 5);
      leaf.mesh.scale.setScalar(1 * (1 - smooth(0.75, 1, f)) + 0.0001);
    });
    burrs.forEach((b, i) => {
      const f = clamp((g - 0.06 - i * 0.012) / 0.09);
      b.mesh.visible = knots > 1 && f < 1 && turning >= 1;
      if (!b.mesh.visible) return;
      const p = b.at.clone();
      p.lerp(b.at.clone().applyMatrix4(headMatrix), b.bone);
      p.x += f * 0.5 * Math.sign(p.x);
      p.y = Math.max(0.05, p.y - f * f * 2.4);
      b.mesh.position.copy(p);
      b.mesh.scale.setScalar(1.15 * (1 - smooth(0.75, 1, f)) + 0.0001);
    });
  }

  function animate(dt: number) {
    clock += dt;
    move.uClock.value = clock;
    move.uBreath.value = 0.016 * Math.sin(clock * 2.1) + 0.006;
    move.uTail.value = Math.sin(clock * (4 + mood.wag * 5)) * (0.14 + mood.wag * 0.32);
    if (clock > mood.earAt) {
      mood.ear = 1;
      mood.earAt = clock + 2.6 + ((clock * 7.7) % 3);
    }
    mood.ear = Math.max(0, mood.ear - dt * 2.4);
    const flick = Math.sin(mood.ear * Math.PI * 3) * mood.ear * 0.22;
    const wind = fur.uniforms.uWind.value;
    move.uEar.value.set(
      0.04 + flick + wind * (0.42 + Math.sin(clock * 21) * 0.12),
      0.04 + wind * (0.2 + Math.sin(clock * 24) * 0.1),
    );
    mood.tilt = damp(mood.tilt, mood.tiltGoal, 7, dt);
    const lean = mood.tilt + Math.sin(clock * 0.7) * 0.025;
    const q = new Quaternion()
      .setFromAxisAngle(new Vector3(0, 1, 0), mood.look + Math.sin(clock * 0.45) * 0.05)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), lean))
      .multiply(
        new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.sin(clock * 0.9) * 0.018),
      );
    const n = dog.marks.neck;
    headMatrix
      .makeTranslation(n[0], n[1], n[2])
      .multiply(new Matrix4().makeRotationFromQuaternion(q))
      .multiply(new Matrix4().makeTranslation(-n[0], -n[1], -n[2]));
    move.uHead.value.copy(m3.setFromMatrix4(headMatrix));
    // The face and cloth ride the same shake the coat gets in the shader.
    const swing = (z: number) =>
      new Matrix4()
        .makeTranslation(0, dog.marks.bodyY, 0)
        .multiply(new Matrix4().makeRotationZ(move.uShake.value * Math.sin(clock * 36 - z * 2.4)))
        .multiply(new Matrix4().makeTranslation(0, -dog.marks.bodyY, 0));
    headRig.matrixAutoUpdate = false;
    headRig.matrix.copy(swing(dog.marks.nose[2] - 0.15)).multiply(headMatrix);
    if (clock > mood.blink) mood.blink = clock + 2.4 + ((clock * 3.3) % 2.6);
    // Eyes squeeze shut: a quick blink, or all the way through the shake.
    const left = mood.blink - clock;
    const shut = Math.max(
      left < 0.2 ? Math.sin((left / 0.2) * Math.PI) : 0,
      smooth(0.01, 0.06, move.uShake.value),
    );
    eyes.forEach(({ group, glints }) => {
      group.scale.set(1 + shut * 0.08, 1 - shut * 0.9, 1);
      glints.forEach((m) => (m.visible = shut < 0.55));
    });
  }

  function rig() {
    world.rotation.y = pose.yaw + api.spin;
    const c = Math.cos(pose.pitch) * pose.distance;
    camera.position.set(
      pose.target.x,
      pose.target.y + Math.sin(pose.pitch) * pose.distance,
      pose.target.z + c,
    );
    camera.lookAt(pose.target);
  }

  // Grow into the new coat, or simply be it.
  function become(next: () => void, now?: boolean) {
    if (now) {
      change?.();
      change = undefined;
      turning = 1;
      return next();
    }
    if (turning < 0.5 && change) {
      const first = change;
      change = () => (first(), next());
    } else {
      change = next;
      turning = 0;
    }
  }
  let wanted: Size | '' = '';
  const spots: Record<string, () => V3> = {
    side: () => [dog.marks.bodyR * 1.05, dog.marks.bodyY + 0.12, -0.05],
    back: () => [0, dog.marks.bodyY + dog.marks.bodyR + 0.1, dog.marks.back + 0.25],
    chest: () => [-dog.marks.bodyR * 0.75, dog.marks.bodyY - 0.05, dog.marks.front + 0.2],
    paw: () => dog.marks.claws[5],
    paw2: () => dog.marks.claws[1],
    ear: () => [dog.marks.ear[0] + 0.2, dog.marks.ear[1] - 0.3, dog.marks.ear[2] + 0.2],
    ear2: () => [-dog.marks.ear[0] - 0.24, dog.marks.ear[1] - 0.42, dog.marks.ear[2] + 0.1],
    tie: () => kennel.get(size)!.wear.front.toArray() as V3,
  };
  const api = {
    renderer,
    spin: 0, // how far the visitor has turned the table
    // Compile every shader and upload every mesh once, before it is seen.
    async prepare() {
      api.update(1 / 60);
      const hidden: Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) hidden.push(o);
        o.visible = true;
      });
      await renderer.compileAsync(scene, camera);
      hidden.forEach((o) => (o.visible = false));
      renderer.render(scene, camera);
    },
    drive,
    camera,
    pose,
    goal,
    mood,
    resize(width: number, height: number, ratio: number) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    // Place the model over an HTML box; the canvas itself covers the viewport.
    frameTo(
      box: { left: number; top: number; width: number; height: number },
      width: number,
      height: number,
    ) {
      const square = Math.min(box.width, box.height);
      camera.aspect = 1;
      const x = box.left + box.width / 2 - square / 2,
        y = box.top + box.height / 2 - square / 2;
      camera.setViewOffset(square, square, -x, -y, width, height);
      camera.updateProjectionMatrix();
    },
    async setSize(next: Size, now = false) {
      if (next === wanted) return;
      wanted = next;
      const k = await whelp(next);
      if (wanted !== next) return;
      become(() => {
        size = next;
        place(k);
      }, now || !coat);
    },
    // Shape the other sizes while nothing else is going on.
    async warm() {
      for (const s of ['small', 'medium', 'large'] as const) await whelp(s);
    },
    setCoat(next: CoatType, tangled: number, now = false) {
      if (next === type && tangled === knots) return;
      const worst = tangled > 1 !== knots > 1 || next !== type;
      type = next;
      const swap = () => {
        knots = tangled;
        fur.setCoat(next, tangled);
        if (dog && worst) seat();
      };
      become(swap, now);
    },
    setColour(next: ColourId, now = false) {
      fur.setColour(next);
      if (now) fur.dye(1);
      dyeing = now ? 0 : 1;
      const c = COLOURS[next];
      snipMaterial.color.set(c.main);
    },
    morph(next: () => void) {
      become(next);
    },
    setWear(next: Wear) {
      wear = next;
    },
    setFocus(on: Focus) {
      focusWant = on ? 1 : 0;
      if (on === 'paws')
        fur.uniforms.uFocus.value.set(dog.marks.paws[2][0], 0.14, dog.marks.paws[2][2]);
      if (on === 'ears')
        fur.uniforms.uFocus.value.set(
          dog.marks.ear[0] + 0.14,
          dog.marks.ear[1] - 0.28,
          dog.marks.ear[2],
        );
    },
    // Where a part of the dog is on screen, 0 to 1 each way.
    spot(name: string) {
      const at = spots[name](),
        p = new Vector3(...at);
      if (name.startsWith('ear')) p.applyMatrix4(headMatrix);
      p.applyMatrix4(dogRoot.matrixWorld).project(camera);
      return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
    },
    setWords(text: string) {
      words = text;
      drawBandana();
    },
    setBandana(hex: string) {
      bandanaColour = hex;
      drawBandana();
    },
    setShells(n: number) {
      shells = n;
      fur.uniforms.uShells.value = n;
      kennel.forEach((k) => (k.coat.instanceCount = n));
    },
    get shells() {
      return shells;
    },
    update(dt: number, speed = 7) {
      pose.yaw = damp(pose.yaw, goal.yaw, speed, dt);
      pose.pitch = damp(pose.pitch, goal.pitch, speed, dt);
      pose.distance = damp(pose.distance, goal.distance, speed, dt);
      pose.target.lerp(goal.target, 1 - Math.exp(-speed * dt));
      if (turning < 1) {
        turning = Math.min(1, turning + dt / 0.55);
        if (turning >= 0.5 && change) {
          change();
          change = undefined;
        }
      }
      if (dyeing > 0) {
        fur.dye(1 - Math.exp(-8 * dt));
        dyeing -= dt;
      }
      focusOn = damp(focusOn, focusWant, 6, dt);
      fur.uniforms.uFocusAmount.value = focusOn < 0.01 ? 0 : focusOn;
      animate(dt);
      dogRoot.scale.setScalar(dog.scale);
      dogRoot.scale.y *= 1 - 0.1 * Math.sin(Math.PI * turning);
      applyGroom();
      rig();
    },
    render() {
      renderer.render(scene, camera);
    },
    info: () => ({
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
      vertices: dog.position.length / 3,
    }),
    dispose() {
      fur.dispose();
      kennel.forEach((k) => {
        k.coat.dispose();
        k.wear.cloth.dispose();
        k.wear.roll.dispose();
        k.smile.dispose();
      });
      snips.dispose();
      bin.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
  fur.setCoat(type, knots);
  api.setColour('oat', true);
  await api.setSize(options.size ?? 'medium', true);
  api.setShells(shells);
  drawBandana();
  return api;
}
export type DogScene = Awaited<ReturnType<typeof createDogScene>>;
