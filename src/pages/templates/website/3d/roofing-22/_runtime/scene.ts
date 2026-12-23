// Tingle & Batten: one cut-away section of roof, built in code from real parts.
//
// Surfaces use CC0 scans, cut down by _checks/textures.mjs:
//   Poly Haven  grey_roof_tiles_02, roof_09, red_brick_03, kloofendal_overcast_puresky
//   ambientCG   Metal044B, Wood095, Fabric030
//
// Units are metres. x runs along the eaves, y is up and +z faces the visitor.
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type InstancedBufferGeometry,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  gutterGeometry,
  leadSheet,
  pantileCurve,
  pantileGeometry,
  profile,
  rand,
  ridgeGeometry,
  slateGeometry,
} from './parts';
import {
  createApron,
  createCross,
  createGust,
  createLeaves,
  createMoss,
  createOverflow,
  FAULTS,
  type Fault,
  type MossSpot,
} from './faults';
import { createDrips, createRain, roofShape, type Drip } from './rain';
import {
  cut as opening,
  loadPair,
  loadSky,
  surface,
  weather,
  type Pair,
  type SurfaceName,
} from './surface';

export type { Fault };

export type RoofKind = 'slate' | 'tile' | 'flat';
export type Weather = 'sun' | 'rain' | 'wind';
// Where a visitor can say the problem is.
export type Area = 'ridge' | 'slope' | 'valley' | 'chimney' | 'gutter' | 'flat' | 'ceiling';
export type Hit = {
  area: Area;
  p: [number, number, number];
  n: [number, number, number];
  still?: number[]; // the same tap as a share of a still picture
};

const PITCH = (38 * Math.PI) / 180;
const EAVES = new Vector3(0, 0.72, 0.62); // top of the rafters at the fascia
const L = 1.56; // rafter length on slope
const RIDGE = new Vector3(0, EAVES.y + L * Math.sin(PITCH), EAVES.z - L * Math.cos(PITCH));
const CHIMNEY = { x: 0.6, z: -0.17, w: 0.36 };
const topAt = (z: number) => EAVES.y + (EAVES.z - z) * Math.tan(PITCH);
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const outBack = (t: number) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

type Part = { object: Object3D; lift: number; name: string; on?: number };
type Slip = { mesh: InstancedMesh; index: number; home: Matrix4; away: Matrix4 };
// A point on the pitched roof: x along the eaves, s up the slope, lifted h.
const onSlope = (x: number, s: number, h = 0): [number, number, number] => [
  x,
  EAVES.y + s * Math.sin(PITCH) + h * Math.cos(PITCH),
  EAVES.z - s * Math.cos(PITCH) + h * Math.sin(PITCH),
];
const SLOPE_N: [number, number, number] = [0, Math.cos(PITCH), Math.sin(PITCH)];
// Where each fault's marker sits, and where the list of areas puts the cross.
export const FAULT_AT: Record<Fault, (kind: RoofKind) => [number, number, number]> = {
  slip: (k) => (k === 'tile' ? onSlope(-0.7, 0.79, 0.07) : onSlope(-0.5, 0.88, 0.05)),
  gutter: (k) => [-0.74, k === 'flat' ? 0.9 : 0.72, 0.72],
  flashing: () => onSlope(0.58, 0.68, 0.09),
  moss: (k) => (k === 'flat' ? [-0.62, 1, 0.2] : onSlope(-0.52, 0.4, 0.06)),
};
export const AREA_AT: Record<Area, (kind: RoofKind) => Hit> = {
  ridge: () => ({ area: 'ridge', p: [-0.2, RIDGE.y + 0.055, RIDGE.z + 0.085], n: [0, 0.6, 0.8] }),
  slope: (k) => ({
    area: 'slope',
    p: onSlope(-0.24, 0.66, k === 'tile' ? 0.1 : 0.065),
    n: SLOPE_N,
  }),
  // There is no valley on a single slope, so the cross goes on the open edge.
  valley: (k) => ({
    area: 'valley',
    p: onSlope(-0.87, 0.95, k === 'tile' ? 0.1 : 0.065),
    n: SLOPE_N,
  }),
  chimney: () => ({ area: 'chimney', p: [0.6, 1.62, 0.018], n: [0, 0, 1] }),
  gutter: (k) => ({
    area: 'gutter',
    p: [-0.25, k === 'flat' ? 0.865 : 0.685, 0.79],
    n: [0, 0.3, 0.95],
  }),
  flat: () => ({ area: 'flat', p: [-0.1, 0.985, 0.05], n: [0, 1, 0.03] }),
  ceiling: (k) =>
    k === 'flat'
      ? { area: 'ceiling', p: [-1.012, 0.77, 0.12], n: [-1, 0, 0] }
      : { area: 'ceiling', p: [-1.012, 1.17, -0.06], n: [-1, 0, 0] },
};

export async function createRoofScene(
  canvas: HTMLCanvasElement,
  { base, mobile }: { base: string; mobile: boolean },
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // The sun never moves, so shadows are only redrawn when a part does.
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.5, 30);

  const sky = await loadSky(base + 'tex/');
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(sky).texture;
  scene.environmentRotation.y = 2.75;
  sky.dispose();
  pmrem.dispose();

  const sun = new DirectionalLight('#fff3df', 3);
  sun.position.set(-2.6, 4.2, 2.6);
  sun.target.position.set(0, 0.7, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -1.7,
    right: 1.7,
    top: 1.7,
    bottom: -1.7,
    near: 1,
    far: 9,
  });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.006;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  const pairs = new Map<SurfaceName, Pair>();
  const anisotropy = Math.min(mobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  async function pair(name: SurfaceName) {
    if (!pairs.has(name))
      pairs.set(name, await loadPair(base + (mobile ? 'tex/s/' : 'tex/'), name, anisotropy));
    return pairs.get(name)!;
  }

  // Everything that never changes lives in `frame`; `roof` is rebuilt per type.
  const frame = new Group();
  let roof = new Group();
  scene.add(frame, roof);
  let parts: Part[] = [];
  let slip: Slip | undefined;
  let kind: RoofKind = 'slate';

  const add = (
    group: Object3D,
    geometry: BufferGeometry,
    material: Material,
    x = 0,
    y = 0,
    z = 0,
  ) => {
    const m = new Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // Box whose texture runs in metres, grain along the longest side.
  const box = (w: number, h: number, d: number, seed = 0, grain = true) => {
    const g = new BoxGeometry(w, h, d);
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv: number[] = [];
    const upright = grain && h > w && h > d,
      deep = d > w && d > h;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const [a, b] =
        Math.abs(n.getX(i)) > 0.5
          ? [z, y]
          : Math.abs(n.getY(i)) > 0.5
            ? deep
              ? [z, x]
              : [x, z]
            : [x, y];
      const swap = upright && Math.abs(n.getY(i)) < 0.5;
      uv.push((swap ? b : a) + seed, (swap ? a : b) + seed * 1.7);
    }
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    return g;
  };

  // Materials shared by all roof types.
  const [brickPair, leadPair, woodPair] = await Promise.all([
    pair('brick'),
    pair('lead'),
    pair('wood'),
  ]);
  const brick = surface(brickPair, { scale: 1.08, relief: 1.5, wet: 0.35, colour: '#e9d9cf' });
  const timber = surface(woodPair, {
    scale: 0.7,
    relief: 2,
    colour: '#c3b2a2',
    roughness: 1.4,
    shade: 0.8,
  });
  const batten = surface(woodPair, {
    scale: 0.5,
    relief: 1.6,
    colour: '#a9a184',
    roughness: 1.4,
    wet: 0.3,
    cut: true,
  });
  const painted = surface(leadPair, {
    scale: 0.9,
    relief: 0.4,
    colour: '#fbfaf4',
    roughness: 0.8,
    wet: 0.35,
  });
  const lead = surface(leadPair, {
    scale: 0.45,
    relief: 1.2,
    colour: '#7b7f81',
    metalness: 0.5,
    roughness: 1.25,
    wet: 0.6,
    flow: 'slope',
    channel: 0.07,
    double: true,
  });
  const iron = surface(leadPair, {
    scale: 0.3,
    relief: 1.4,
    colour: '#23292c',
    metalness: 0.1,
    roughness: 0.95,
    wet: 0.9,
    double: true,
  });
  const stone = surface(leadPair, {
    scale: 0.8,
    relief: 2.2,
    colour: '#989c97',
    roughness: 1.6,
    wet: 0.9,
    flow: 'flat',
    wall: [0.44, 0.7],
    shade: 0.8,
  });
  const zinc = surface(leadPair, {
    scale: 0.2,
    relief: 1,
    colour: '#c3cacc',
    metalness: 0.85,
    roughness: 0.75,
    double: true,
    wet: 0.4,
  });

  // Plinth, name sign and contact shadow.
  const slab = add(
    frame,
    new RoundedBoxGeometry(2.26, 0.17, 1.78, 3, 0.012),
    stone,
    0,
    -0.085,
    0.09,
  );
  {
    const p = slab.geometry.attributes.position,
      uv: number[] = [];
    for (let i = 0; i < p.count; i++) uv.push(p.getX(i) + p.getY(i) * 0.3, p.getZ(i) + p.getY(i));
    slab.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  }
  const shade = document.createElement('canvas');
  shade.width = shade.height = 256;
  {
    const c = shade.getContext('2d')!;
    c.filter = 'blur(17px)';
    c.fillStyle = 'rgba(16,24,28,.85)';
    c.fillRect(52, 58, 152, 140);
  }
  const ground = new Mesh(
    new PlaneGeometry(4.3, 3.4),
    new MeshBasicMaterial({
      map: new CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.172, 0.12);
  ground.renderOrder = -1;
  frame.add(ground);
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1536;
  signCanvas.height = 174;
  const signTexture = new CanvasTexture(signCanvas);
  signTexture.colorSpace = SRGBColorSpace;
  signTexture.anisotropy = anisotropy;
  const sign = add(
    frame,
    new RoundedBoxGeometry(1.15, 0.13, 0.012, 2, 0.005),
    new MeshStandardMaterial({ color: '#f3f1e8', roughness: 0.35 }),
    0,
    -0.085,
    0.986,
  );
  const face = new Mesh(
    new PlaneGeometry(1.12, 0.127),
    new MeshStandardMaterial({ map: signTexture, roughness: 0.35 }),
  );
  face.position.z = 0.0065;
  sign.add(face);

  // Front wall: brick outside, a filled cavity and block inside, cut at both ends.
  const wallTop = 0.66;
  add(frame, box(2, wallTop, 0.1), brick, 0, wallTop / 2, 0.39);
  const wool = surface(leadPair, {
    scale: 0.05,
    relief: 3,
    colour: '#cbb36a',
    roughness: 1.6,
    shade: 0.7,
  });
  add(frame, box(1.996, wallTop - 0.03, 0.05), wool, 0, wallTop / 2 - 0.015, 0.315);
  const block = surface(leadPair, {
    scale: 0.12,
    relief: 2.6,
    colour: '#a3a5a1',
    roughness: 1.6,
    shade: 0.7,
  });

  // Water in the gutter, the stream from the shoe and its landing.
  const flowing = { value: 1 }; // what still gets down the pipe
  const waterMaterial = (alpha: number, down: boolean) =>
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { ...weather, uAlpha: { value: alpha }, uFlow: down ? flowing : { value: 1 } },
      vertexShader: `varying vec2 vQ; varying vec3 vN; varying vec3 vE;
        void main(){ vQ = uv; vec4 w = modelMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix) * normal); vE = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uAlpha, uRain, uFlow; varying vec2 vQ; varying vec3 vN; varying vec3 vE;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec2 p = ${down ? 'vec2(vQ.y * 9., vQ.x * 7. - uTime * 7.)' : 'vec2(vQ.x * 34. + uTime * 7., vQ.y * 7.)'};
          float a = n(p), b = n(p * 2.3 + 3.), wave = a * .65 + b * .35;
          float fres = pow(1. - abs(dot(normalize(vN), normalize(vE))), 2.);
          float glint = smoothstep(.56, .72, wave);
          vec3 c = mix(vec3(.13, .18, .2), vec3(.78, .86, .89), clamp(.18 + fres * .55 + glint * .6, 0., 1.));
          float edge = ${down ? 'smoothstep(0., .12, vQ.x) * (.55 + .45 * wave)' : '1.'};
          gl_FragColor = vec4(c, uAlpha * uRain * edge * uFlow);
        }`,
    });
  const gutterZ = 0.708;
  const drain = new Group();
  frame.add(drain);
  const GX = -0.8;
  const pipePath = (top: number) =>
    new CatmullRomCurve3(
      [
        [GX, top, gutterZ],
        [GX, top - 0.035, gutterZ],
        [GX, top - 0.06, gutterZ - 0.018],
        [GX, top - 0.15, 0.51],
        [GX, top - 0.175, 0.488],
        [GX, top - 0.21, 0.485],
        [GX, 0.12, 0.485],
        [GX, 0.075, 0.497],
        [GX, 0.045, 0.55],
      ].map((p) => new Vector3(...(p as [number, number, number]))),
      false,
      'centripetal',
    );
  let gutterTop = 0;
  let gutterWater!: Mesh;
  const gutterRun = new Group();
  drain.add(gutterRun);
  function buildDrain(top: number) {
    if (gutterTop === top) return;
    gutterTop = top;
    gutterRun.traverse((o) => (o as Mesh).geometry?.dispose());
    gutterRun.clear();
    add(gutterRun, gutterGeometry(2.1, 0.058, 0.004), iron, 0, top, gutterZ);
    for (const x of [-0.98, -0.5, 0, 0.5, 0.98]) {
      const clip = gutterGeometry(0.022, 0.0625, 0.004);
      add(gutterRun, clip, iron, x, top - 0.0005, gutterZ);
      add(gutterRun, box(0.022, 0.07, 0.006), iron, x, top - 0.012, 0.647);
    }
    const outlet = add(
      gutterRun,
      new CylinderGeometry(0.043, 0.037, 0.05, 28, 1, true),
      iron,
      GX,
      top - 0.07,
      gutterZ,
    );
    outlet.castShadow = true;
    const path = pipePath(top - 0.06);
    add(gutterRun, new TubeGeometry(path, 90, 0.031, 20), iron);
    for (const [y, z] of [
      [top - 0.29, 0.485],
      [0.15, 0.485],
    ] as const) {
      add(gutterRun, new CylinderGeometry(0.037, 0.037, 0.028, 24), iron, GX, y, z);
      add(gutterRun, box(0.105, 0.02, 0.006), iron, GX, y, 0.444);
    }
    gutterWater = new Mesh(new PlaneGeometry(2.08, 0.1), waterMaterial(0.92, false));
    gutterWater.rotation.x = -Math.PI / 2;
    gutterWater.position.set(0, top - 0.03, gutterZ);
    gutterWater.renderOrder = 2;
    gutterRun.add(gutterWater);
    const arc = new CatmullRomCurve3(
      Array.from({ length: 9 }, (_, i) => {
        const t = i / 8;
        return new Vector3(GX, 0.04 - 0.036 * t * t, 0.535 + t * 0.085);
      }),
    );
    const jet = new Mesh(new TubeGeometry(arc, 20, 0.021, 12), waterMaterial(0.8, true));
    jet.renderOrder = 3;
    gutterRun.add(jet);
    // A sheet of water spreading over the plinth from the shoe.
    const pool = new Mesh(new PlaneGeometry(0.34, 0.36, 1, 1), poolMaterial);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(GX, 0.0025, 0.75);
    pool.renderOrder = 2;
    gutterRun.add(pool);
  }
  const poolMaterial = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...weather, uFlow: flowing },
    vertexShader: `varying vec2 vQ; void main(){ vQ = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime, uRain, uFlow; varying vec2 vQ;
      void main(){
        vec2 p = vQ - vec2(0., .72); float r = length(p * vec2(1.25, .62)), a = atan(p.x, -p.y);
        float reach = .8 + .08 * sin(a * 7. + 1.) + .05 * sin(a * 13. + uTime * 2.);
        float ripple = sin(r * 31. - uTime * 15. + sin(a * 5. + uTime * 3.) * 1.6 + sin(p.x * 17. + uTime * 5.)) * exp(-r * 2.6) * .55;
        vec3 c = mix(vec3(.24, .3, .32), vec3(.9, .96, .98), clamp(.4 + ripple * .75, 0., 1.));
        gl_FragColor = vec4(c, uFlow * uRain * .42 * smoothstep(reach, reach - .28, r));
      }`,
  });

  const rain = createRain(mobile ? 600 : 1500);
  scene.add(rain.streaks, rain.splashes);
  const spray = createDrips(
    Array.from(
      { length: 34 },
      () =>
        ({
          from: [GX, 0.012, 0.63],
          to: -0.002,
          every: 0.28,
          size: 0.0055,
          throw: [0.42, 0.75],
        }) as Drip,
    ),
  );
  scene.add(spray.mesh);

  // ---- Pitched roofs -------------------------------------------------------
  const toWorld = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -(Math.PI / 2 - PITCH));
  function slope(group: Object3D) {
    const g = new Group();
    g.position.copy(EAVES);
    g.quaternion.copy(toWorld);
    group.add(g);
    return g;
  }
  function backSlope(group: Object3D) {
    const holder = new Group();
    holder.position.set(0, 0, 2 * RIDGE.z);
    holder.rotation.y = Math.PI;
    // Mirror the front slope about the ridge line.
    holder.position.set(0, 0, 2 * RIDGE.z);
    group.add(holder);
    return slope(holder);
  }
  type Course = { x: number; y: number; w: number; tilt: number };
  function lay(
    group: Object3D,
    geometries: BufferGeometry[],
    material: Material,
    list: Course[],
    z: number,
    tint: (r: () => number) => Color,
    seed: number,
  ) {
    const r = rand(seed);
    const buckets: { m: Matrix4; c: Color; cell: [number, number]; at: Course }[][] =
      geometries.map(() => []);
    const meshes: InstancedMesh[] = [];
    let last = -1;
    list.forEach((t) => {
      let cell = Math.floor(r() * 12);
      if (cell === last) cell = (cell + 5) % 12;
      last = cell;
      const m = new Matrix4().compose(
        new Vector3(t.x + (r() - 0.5) * 0.003, t.y + (r() - 0.5) * 0.007, z + r() * 0.0022),
        new Quaternion()
          .setFromAxisAngle(new Vector3(1, 0, 0), t.tilt + (r() - 0.5) * 0.006)
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (r() - 0.5) * 0.013))
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (r() - 0.5) * 0.012)),
        new Vector3(t.w, 1, 1),
      );
      buckets[Math.floor(r() * geometries.length)].push({
        m,
        c: tint(r),
        cell: [cell % 3, Math.floor(cell / 3)],
        at: t,
      });
    });
    buckets.forEach((bucket, i) => {
      if (!bucket.length) return;
      const g = geometries[i];
      g.setAttribute(
        'aCell',
        new InstancedBufferAttribute(new Float32Array(bucket.flatMap((b) => b.cell)), 2),
      );
      const mesh = new InstancedMesh(g, material, bucket.length);
      bucket.forEach((b, j) => {
        mesh.setMatrixAt(j, b.m);
        mesh.setColorAt(j, b.c);
      });
      mesh.userData.at = bucket.map((b) => b.at);
      mesh.userData.home = bucket.map((b) => b.m);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      group.add(mesh);
      meshes.push(mesh);
    });
    return meshes;
  }
  const inChimney = (x: number, w: number, y0: number, y1: number) => {
    const from = (EAVES.z - (CHIMNEY.z + CHIMNEY.w / 2)) / Math.cos(PITCH),
      to = (EAVES.z - (CHIMNEY.z - CHIMNEY.w / 2)) / Math.cos(PITCH);
    return (
      x - w / 2 > CHIMNEY.x - CHIMNEY.w / 2 &&
      x + w / 2 < CHIMNEY.x + CHIMNEY.w / 2 &&
      y0 > from &&
      y1 < to
    );
  };

  let apron: ReturnType<typeof createApron> | undefined;
  let moss: ReturnType<typeof createMoss> | undefined;
  let roofWindow: Group | undefined;

  async function buildPitched(type: 'slate' | 'tile') {
    const cover = new Group(),
      battens = new Group(),
      membrane = new Group(),
      rafters = new Group(),
      insulation = new Group(),
      flashing = new Group(),
      trim = new Group();
    const [facePair, clothPair] = await Promise.all([
      pair(type === 'slate' ? 'slate' : 'clay'),
      pair('membrane'),
    ]);
    const face = surface(facePair, {
      sheet: true,
      relief: type === 'slate' ? 1.5 : 1.1,
      roughness: type === 'slate' ? 1.05 : 1.25,
      wet: 1,
      cut: true,
      flow: 'slope',
      channel: type === 'slate' ? 0.062 : 0.2,
    });
    const white = new Color();
    const slateTint = (r: () => number) => {
      const v = 0.5 + r() * 0.3;
      return white
        .clone()
        .setRGB(v * (0.92 + r() * 0.08), v * (0.97 + r() * 0.03), v * (1 + r() * 0.05));
    };
    const clayTint = (r: () => number) => {
      const v = 0.7 + r() * 0.3,
        burnt = r() < 0.16 ? 0.66 : 1;
      return white
        .clone()
        .setRGB(v * 1.06 * burnt, v * (0.8 + r() * 0.12) * burnt, v * (0.7 + r() * 0.14) * burnt);
    };
    const isSlate = type === 'slate';
    const gauge = isSlate ? L / 8 : L / 6,
      t = isSlate ? 0.0085 : 0.013,
      width = isSlate ? 0.25 : 0.2;
    const length = isSlate ? 0.41 : 0.34;
    const height = 0.03 + (isSlate ? 2.15 * t : t + 0.021);
    const tilt = -Math.atan(t / gauge);
    const geometry = (l = length) =>
      isSlate
        ? [1, 2, 3, 4].map((s) => slateGeometry(width - 0.005, l, t, gauge, s * 91))
        : [pantileGeometry(width, l, t, gauge)];
    const courses = (rows: number) => {
      const list: Course[] = [];
      for (let row = 0; row < rows; row++) {
        const y = -0.045 + row * gauge;
        const shift = isSlate && row % 2 ? 0.5 : 0;
        const across = Math.round(2 / width);
        for (let i = 0; i < across + (shift ? 1 : 0); i++) {
          let x = -1 + (i + 0.5 - shift) * width,
            w = 1;
          if (shift && i === 0) [x, w] = [-1 + width / 4, 0.5];
          if (shift && i === across) [x, w] = [1 - width / 4, 0.5];
          if (!inChimney(x, width * w, y, y + gauge)) list.push({ x, y, w, tilt });
        }
      }
      return list;
    };
    // Courses near the ridge are cut short, so nothing pokes out the far side.
    const tint = isSlate ? slateTint : clayTint;
    const all = courses(isSlate ? 8 : 6);
    const cut = (y: number) => y + length > L + 0.01;
    const front = lay(
      slope(cover),
      geometry(),
      face,
      all.filter((c) => !cut(c.y)),
      height,
      tint,
      7,
    );
    const highest = [...new Set(all.map((c) => c.y).filter(cut))];
    highest.forEach((y, i) =>
      lay(
        slope(cover),
        geometry(L + 0.005 - y),
        face,
        all.filter((c) => c.y === y),
        height,
        tint,
        60 + i,
      ),
    );
    // Under-eaves course: closes the gaps at the gutter on a slate roof.
    if (isSlate)
      lay(
        slope(cover),
        [slateGeometry(width - 0.005, 0.24, t, gauge, 12)],
        face,
        Array.from({ length: 9 }, (_, i) => ({
          x: -1 + (i === 0 ? 0.0625 : i === 8 ? 1.9375 : i * 0.25),
          y: -0.044,
          w: i % 8 ? 1 : 0.5,
          tilt,
        })),
        height - t,
        slateTint,
        19,
      );
    // A short return of the far slope, so the ridge has something to sit on.
    const far = backSlope(cover);
    const farY = highest.at(-1)!;
    lay(
      far,
      geometry(L + 0.005 - farY),
      face,
      courses(1).map((c) => ({ ...c, y: farY })),
      height,
      tint,
      23,
    );
    // Ridge tiles on a mortar bed.
    const radius = isSlate ? 0.105 : 0.112;
    const ridge = ridgeGeometry(0.4, radius, 2.5, 0.014);
    const ridgeList: Course[] = Array.from({ length: 5 }, (_, i) => ({
      x: -0.8 + i * 0.403,
      y: 0,
      w: 1,
      tilt: 0,
    }));
    const cap = new Group();
    const seat = isSlate ? -0.028 : 0.0;
    cap.position.set(0, RIDGE.y + seat, RIDGE.z);
    cover.add(cap);
    const ridgeFace = surface(facePair, {
      sheet: true,
      relief: 0.9,
      roughness: 1.1,
      wet: 1,
      colour: isSlate ? '#b9bdc4' : '#c9a08c',
    });
    for (const m of lay(cap, [ridge], ridgeFace, ridgeList, 0, isSlate ? slateTint : clayTint, 31))
      m.userData.cap = true;
    const mortar = surface(leadPair, {
      scale: 0.1,
      relief: 2.4,
      colour: '#8f8b82',
      roughness: 1.7,
      wet: 0.5,
    });
    const bed = add(
      cover,
      new CylinderGeometry(radius - 0.017, radius - 0.017, 2.014, 30, 1, false, 0, Math.PI * 2),
      mortar,
      0,
      RIDGE.y + seat - 0.002,
      RIDGE.z,
    );
    bed.rotation.z = Math.PI / 2;

    // Battens, one per course, with the odd one that is not quite straight.
    const bs = slope(battens);
    const rb = rand(5);
    for (let row = 0; row <= (isSlate ? 8 : 6); row++) {
      const y = Math.min(L - 0.03, row === 0 ? 0.03 : -0.045 + (row - 1) * gauge + length - 0.022);
      const b = add(bs, box(2, 0.05, 0.025, row * 0.37), batten, 0, y, 0.0175);
      b.rotation.z = (rb() - 0.5) * 0.004;
    }
    // Breathable membrane, sagging a little between the rafters so any water
    // that gets this far has a channel to run down.
    const cloth = surface(clothPair, {
      scale: 0.35,
      relief: 0.6,
      colour: '#aebcc4',
      roughness: 1.2,
      double: true,
      wet: 0.4,
      cut: true,
    });
    const sheet = new PlaneGeometry(2, L + 0.05, 80, 12);
    const sp = sheet.attributes.position,
      suv: number[] = [];
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i),
        phase = ((x + 1) / 0.5) % 1;
      sp.setZ(
        i,
        0.003 -
          0.009 * Math.pow(Math.sin(Math.PI * phase), 2) +
          Math.sin(x * 23 + sp.getY(i) * 7) * 0.0008,
      );
      suv.push(x, sp.getY(i));
    }
    sheet.setAttribute('uv', new Float32BufferAttribute(suv, 2));
    sheet.computeVertexNormals();
    const ms = slope(membrane);
    add(ms, sheet, cloth, 0, L / 2 - 0.02, 0);
    // Printed lap line, as on the real rolls.
    const lap = new MeshStandardMaterial({ color: '#5d7682', roughness: 0.9 });
    for (const y of [0.52, 1.1])
      add(ms, box(2, 0.006, 0.0006), lap, 0, y, 0.0046).castShadow = false;

    // Rafters with a plumb cut at the ridge and the fascia, and a bird's mouth.
    const cos = Math.cos(PITCH),
      sin = Math.sin(PITCH),
      deep = 0.125 / cos;
    const zTop = RIDGE.z,
      zFoot = EAVES.z;
    const seatZ = 0.29;
    const under = (z: number) => topAt(z) - deep;
    const plateTop = under(seatZ) + 0.035;
    const rafterShape: [number, number][] = [
      [zFoot, topAt(zFoot)],
      [zTop + 0.015, topAt(zTop + 0.015)],
      [zTop + 0.015, under(zTop + 0.015)],
      [seatZ - (plateTop - under(seatZ)) / Math.tan(PITCH), plateTop],
      [seatZ, plateTop],
      [seatZ, under(seatZ)],
      [zFoot, Math.max(under(zFoot), EAVES.y - 0.13)],
    ];
    const xs = [-0.975, -0.4875, 0, 0.4875, 0.975];
    xs.forEach((x, i) => {
      add(rafters, profile(rafterShape, 0.047, [-cos, sin]), timber, x, 0, 0);
      // The far slope's rafter stub.
      const stub = profile(
        [
          [zTop - 0.015, topAt(zTop)],
          [zTop - 0.26, topAt(zTop) - 0.245 * Math.tan(PITCH)],
          [zTop - 0.26, topAt(zTop) - 0.245 * Math.tan(PITCH) - deep],
          [zTop - 0.015, topAt(zTop) - deep],
        ],
        0.047,
        [cos, sin],
      );
      add(rafters, stub, timber, x, 0, 0);
      add(
        rafters,
        box(0.047, 0.1, 0.9, i * 0.21),
        timber,
        x + (i === 4 ? -0.049 : 0.049),
        plateTop + 0.05,
        -0.16,
      );
      add(
        rafters,
        box(0.047, RIDGE.y - 0.17, 0.09, i * 0.5),
        timber,
        x,
        (RIDGE.y - 0.17) / 2,
        zTop + 0.0,
      );
    });
    add(rafters, box(2, 0.19, 0.03, 0.3), timber, 0, RIDGE.y - 0.1, zTop);
    add(rafters, box(2, 0.047, 0.1, 0.8), timber, 0, 0.0235, zTop);
    add(rafters, box(2, 0.05, 0.1, 0.6), timber, 0, plateTop - 0.025, 0.24);
    add(rafters, box(1.998, plateTop - 0.05, 0.1), block, 0, (plateTop - 0.05) / 2, 0.24);

    // Rigid insulation between the rafters: pale foam with a dull foil face.
    const foam = surface(leadPair, {
      scale: 0.16,
      relief: 1.6,
      colour: '#e2c98a',
      roughness: 1.5,
      shade: 0.85,
      cut: true,
    });
    const foil = surface(leadPair, {
      scale: 0.5,
      relief: 0.7,
      colour: '#c9cfd0',
      metalness: 0.7,
      roughness: 0.9,
      shade: 0.85,
      cut: true,
    });
    const is = slope(insulation);
    for (let i = 0; i < 4; i++) {
      const x = (xs[i] + xs[i + 1]) / 2;
      add(is, box(0.434, 1.26, 0.08, i * 0.3), foam, x, 0.88, -0.062);
      add(is, box(0.434, 1.26, 0.0015), foil, x, 0.88, -0.021);
      add(is, box(0.434, 1.26, 0.0015), foil, x, 0.88, -0.103);
    }

    // Chimney stub, crown and pot.
    const stack = new Group();
    const { x: cx, z: cz, w: cw } = CHIMNEY;
    const chimneyFoot = topAt(cz + cw / 2) - 0.16;
    const top = 1.86;
    const shift = (g: BufferGeometry, u: number, v: number) => {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + u, uv.getY(i) + v);
      return g;
    };
    add(
      stack,
      shift(box(cw, top - chimneyFoot, cw, 0, false), 0.1, 0.02),
      brick,
      cx,
      (top + chimneyFoot) / 2,
      cz,
    );
    add(stack, shift(box(cw + 0.05, 0.075, cw + 0.05), 0.02, 0), brick, cx, top + 0.0375, cz);
    const crown = add(
      stack,
      new CylinderGeometry(0.15, 0.275, 0.045, 4, 1),
      mortar,
      cx,
      top + 0.097,
      cz,
    );
    crown.rotation.y = Math.PI / 4;
    const potClay = surface(leadPair, {
      scale: 0.25,
      relief: 1.5,
      colour: '#b0694a',
      roughness: 1.4,
      wet: 0.7,
      double: true,
    });
    const pot = [
      [0.098, 0],
      [0.09, 0.02],
      [0.082, 0.03],
      [0.078, 0.16],
      [0.09, 0.168],
      [0.092, 0.2],
      [0.082, 0.205],
      [0.07, 0.2],
      [0.066, 0.1],
    ].map(([a, b]) => new Vector2(a, b));
    add(stack, new LatheGeometry(pot, 40), potClay, cx, top + 0.105, cz);

    // Lead: front apron, stepped cover flashing each side.
    const zf = cz + cw / 2;
    // Lead is dressed down over the tiles, so on pantiles it follows the rolls.
    const follow = (x: number) => (isSlate ? 0 : pantileCurve(((((x + 1) / width) % 1) + 1) % 1));
    const off = (height + (isSlate ? 0.014 : 0.036)) / cos;
    const yf = topAt(zf) + off;
    apron = createApron({
      x0: cx - cw / 2 - 0.12,
      x1: cx + cw / 2 + 0.12,
      bend: [zf + 0.0045, yf + 0.012],
      pitch: PITCH,
      reach: 0.185,
      material: lead,
      follow,
    });
    flashing.add(apron.group);
    for (const s of [-1, 1]) {
      const x = cx + s * (cw / 2 + 0.0035);
      const steps = 4,
        run = (cw + 0.02) / steps,
        rise = run * Math.tan(PITCH);
      const shape = new Shape();
      const zs = zf + 0.01,
        y0 = yf - 0.008;
      shape.moveTo(-zs, y0);
      for (let i = 0; i < steps; i++) {
        const yStep = y0 + i * rise + 0.1;
        shape.lineTo(-(zs - i * run), yStep);
        shape.lineTo(-(zs - (i + 1) * run + 0.012), yStep + 0.004);
      }
      shape.lineTo(-(zs - steps * run), y0 + steps * rise);
      const g = new ShapeGeometry(shape);
      g.rotateY(Math.PI / 2);
      add(flashing, g, lead, x, 0, 0);
      // The part that turns out over the slates.
      const flat = new PlaneGeometry(0.125, (cw + 0.05) / cos, 14, 24);
      const fp = flat.attributes.position,
        fuv: number[] = [];
      for (let i = 0; i < fp.count; i++) {
        const u = fp.getX(i) * s;
        fp.setZ(
          i,
          (isSlate ? 0.017 : 0.023) +
            follow(cx + s * (cw / 2 + 0.06) + fp.getX(i)) +
            Math.sin(fp.getY(i) * 40) * 0.0012 +
            (u < -0.04 ? (-0.04 - u) * 0.35 : 0) -
            (u > 0.05 ? 0.002 : 0),
        );
        fuv.push(fp.getX(i), fp.getY(i));
      }
      flat.setAttribute('uv', new Float32BufferAttribute(fuv, 2));
      flat.computeVertexNormals();
      const fs = slope(flashing);
      add(fs, flat, lead, cx + s * (cw / 2 + 0.06), (EAVES.z - cz) / cos, height);
    }

    // Moss: thickest where each course overhangs the one below, low down.
    const rm = rand(911);
    const spots: MossSpot[] = [];
    const normal = new Vector3(...SLOPE_N);
    const clusters = Array.from({ length: 15 }, () => ({
      x: -0.93 + rm() * 1.25 * (0.35 + 0.65 * rm()),
      row: 1 + Math.floor(rm() * rm() * (isSlate ? 6 : 4)),
      size: 0.03 + rm() * 0.17,
    }));
    for (let i = 0; i < (mobile ? 130 : 230); i++) {
      const c = clusters[i % clusters.length];
      const x = Math.max(-0.985, c.x + (rm() + rm() - 1) * c.size);
      const lower = rm() * rm() * 0.05;
      const tail = -0.045 + c.row * gauge;
      const roll = isSlate ? 0 : pantileCurve(((((x + 1) / width) % 1) + 1) % 1);
      const [px, py, pz] = onSlope(
        x,
        tail - lower + 0.004,
        height + (lower * t) / gauge + roll + (isSlate ? 0.0005 : 0.002),
      );
      spots.push({ p: new Vector3(px, py, pz), n: normal, key: Math.max(0, 0.85 - c.row / 8) });
    }
    moss = createMoss(spots, 5);
    cover.add(moss.group);

    // A roof window between two rafters. Hidden until somebody asks for one;
    // the materials under it have a matching hole (see `cut` in surface.ts).
    const win = new Group();
    const ws = slope(win);
    const { x0, x1, s0, s1 } = opening;
    const rim = surface(leadPair, {
      scale: 0.5,
      relief: 0.35,
      colour: '#454d51',
      roughness: 0.75,
      metalness: 0.35,
      wet: 0.6,
    });
    const sash = surface(woodPair, { scale: 0.8, relief: 0.8, colour: '#e6d3b4', roughness: 1.1 });
    const mx = (x0 + x1) / 2,
      my = (s0 + s1) / 2,
      ww = x1 - x0,
      wh = s1 - s0,
      z0 = height + 0.03;
    const bar = (w: number, h: number, d: number, x: number, y: number, z: number, m = rim) =>
      add(ws, new RoundedBoxGeometry(w, h, d, 3, Math.min(0.008, d / 3)), m, x, y, z);
    for (const s of [-1, 1]) {
      bar(0.042, wh + 0.04, 0.06, mx + (s * (ww + 0.004)) / 2, my, z0);
      bar(0.02, wh, 0.15, mx + s * (ww / 2 - 0.028), my, z0 - 0.07, sash);
    }
    bar(ww + 0.04, 0.05, 0.066, mx, s1 + 0.002, z0 + 0.003);
    bar(ww + 0.04, 0.036, 0.054, mx, s0, z0 - 0.003);
    bar(ww - 0.05, 0.02, 0.15, mx, s1 - 0.028, z0 - 0.07, sash);
    bar(ww - 0.05, 0.02, 0.15, mx, s0 + 0.024, z0 - 0.07, sash);
    // Lead skirt, dressed over the course below.
    const skirt = new PlaneGeometry(ww + 0.17, 0.12, 40, 8);
    const kp = skirt.attributes.position;
    for (let i = 0; i < kp.count; i++)
      kp.setZ(
        i,
        (isSlate ? 0.016 : 0.028 + pantileCurve(((((mx + kp.getX(i) + 1) / width) % 1) + 1) % 1)) +
          Math.sin(kp.getX(i) * 60) * 0.0012,
      );
    skirt.computeVertexNormals();
    add(ws, skirt, lead, mx, s0 - 0.07, height);
    const pane = surface(undefined, {
      colour: '#28353b',
      roughness: 0.08,
      wet: 1,
      flow: 'slope',
      channel: 0.05,
    });
    pane.transparent = true;
    pane.opacity = 0.62;
    pane.envMapIntensity = 1.5;
    const glass = add(ws, new PlaneGeometry(ww - 0.03, wh - 0.03), pane, mx, my, z0 + 0.016);
    glass.castShadow = false;
    glass.renderOrder = 1;
    win.visible = false;
    cover.add(win);
    roofWindow = win;

    // Fascia and soffit.
    add(trim, box(2.02, 0.15, 0.02), painted, 0, EAVES.y - 0.064, EAVES.z + 0.011);
    add(trim, box(1.76, 0.012, 0.2), painted, 0, EAVES.y - 0.138, 0.53);

    buildDrain(EAVES.y - 0.03);
    roof.add(cover, battens, membrane, rafters, insulation, flashing, stack, trim);
    parts = [
      { object: cover, lift: 1.2, name: isSlate ? 'slates' : 'tiles' },
      { object: battens, lift: 0.9, name: 'battens' },
      { object: membrane, lift: 0.62, name: 'membrane' },
      { object: flashing, lift: 1.42, name: 'flashing' },
      { object: stack, lift: 1.2, name: 'chimney' },
      { object: rafters, lift: 0, name: 'rafters' },
      { object: insulation, lift: 0.24, name: 'insulation' },
      { object: trim, lift: 0, name: 'eaves' },
    ];

    // The slipped tile: found by position, near the open end of the roof.
    const want = isSlate ? [-0.5, -0.045 + 5 * gauge] : [-0.7, -0.045 + 3 * gauge];
    let best = Infinity;
    for (const mesh of front)
      (mesh.userData.at as Course[]).forEach((c, i) => {
        const d = Math.hypot(c.x - want[0], c.y - want[1]);
        if (d >= best) return;
        best = d;
        const home = new Matrix4();
        mesh.getMatrixAt(i, home);
        const p = new Vector3(),
          q = new Quaternion(),
          s = new Vector3();
        home.decompose(p, q, s);
        p.add(isSlate ? new Vector3(0.02, -0.112, 0.016) : new Vector3(0.002, -0.118, 0.027));
        q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.05));
        q.multiply(
          new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), isSlate ? -0.17 : -0.05),
        );
        slip = { mesh, index: i, home, away: new Matrix4().compose(p, q, s) };
      });
  }

  // ---- Flat roof -----------------------------------------------------------
  async function buildFlat() {
    const top = new Group(),
      board = new Group(),
      vapour = new Group(),
      deck = new Group(),
      joists = new Group(),
      trim = new Group();
    const FALL = 0.03;
    const inclined = (group: Object3D, y: number) => {
      const g = new Group();
      g.position.set(0, 0.964, 0);
      g.rotation.x = FALL;
      const inner = new Group();
      inner.position.y = y;
      g.add(inner);
      group.add(g);
      return inner;
    };
    const rubber = surface(leadPair, {
      scale: 1.3,
      relief: 1.2,
      colour: '#4a4f52',
      roughness: 1.25,
      wet: 1,
      flow: 'flat',
      wall: [-0.695, 1.5],
      shade: 0.8,
    });
    const edge = surface(leadPair, {
      scale: 0.7,
      relief: 0.5,
      colour: '#3c4347',
      roughness: 0.8,
      wet: 0.8,
    });
    const depth = 1.34,
      zMid = -0.03;
    const ts = inclined(top, 0);
    const skin = new PlaneGeometry(2.02, depth, 60, 40);
    skin.rotateX(-Math.PI / 2);
    const p = skin.attributes.position,
      uv: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      // Rubber laid by hand: long shallow ripples and a bonded lap.
      p.setY(i, Math.sin(x * 5 + z * 2) * 0.0011 + Math.sin(z * 9 + x) * 0.0008);
      uv.push(x, z);
    }
    skin.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    skin.computeVertexNormals();
    add(ts, skin, rubber, 0, 0.0008, zMid);
    add(ts, box(2.02, 0.004, depth), rubber, 0, -0.003, zMid);
    const seam = add(
      ts,
      new RoundedBoxGeometry(0.1, 0.004, depth, 2, 0.0018),
      rubber,
      0.34,
      0.002,
      zMid,
    );
    seam.castShadow = false;
    // Raised kerb trims at the sides, drip edge at the front.
    for (const s of [-1, 1]) {
      add(
        ts,
        new RoundedBoxGeometry(0.05, 0.045, depth + 0.02, 3, 0.012),
        edge,
        s * 1.005,
        0.014,
        zMid,
      );
      add(ts, box(0.006, 0.09, depth + 0.02), edge, s * 1.031, -0.034, zMid);
    }
    add(ts, new RoundedBoxGeometry(2.07, 0.012, 0.06, 2, 0.005), edge, 0, 0.003, 0.628);
    add(ts, box(2.07, 0.075, 0.006), edge, 0, -0.036, 0.658);
    // Upstand and lead cover flashing against the house wall.
    const up = new PlaneGeometry(2.0, 0.17, 30, 6);
    add(top, up, rubber, 0, 1.06, -0.683);
    const fillet = add(top, box(2.0, 0.05, 0.05), rubber, 0, 0.986, -0.69);
    fillet.rotation.x = Math.PI / 4;
    const cover = new Group();
    top.add(cover);
    for (let i = 0; i < 2; i++)
      add(
        cover,
        leadSheet(
          -1 + i * 0.95,
          0.05 + i * 0.95,
          [
            [-0.692, 1.175],
            [-0.676, 1.17],
            [-0.672, 1.1],
            [-0.671, 1.05],
          ],
          40 + i,
          0.0018,
        ),
        lead,
        0,
        0,
        i * 0.002,
      );

    const rm = rand(33);
    const lying: MossSpot[] = Array.from({ length: mobile ? 80 : 130 }, (_, i) => {
      const a = rm() * 6.28,
        d = Math.sqrt(rm()) * (i % 3 ? 0.13 : 0.24);
      const x = Math.max(-0.96, (i % 3 ? -0.7 : -0.52) + Math.cos(a) * d * 1.3),
        z = Math.min(0.58, (i % 3 ? 0.42 : 0.1) + Math.sin(a) * d);
      return {
        p: new Vector3(x, 0.9655 - z * FALL, z),
        n: new Vector3(0, 1, 0.03),
        key: 0.4 - z * 0.6,
      };
    });
    moss = createMoss(lying, 8);
    top.add(moss.group);

    const foam = surface(leadPair, { scale: 0.16, relief: 1.6, colour: '#e2c98a', roughness: 1.5 });
    const foil = surface(leadPair, {
      scale: 0.5,
      relief: 0.7,
      colour: '#c9cfd0',
      metalness: 0.7,
      roughness: 0.9,
    });
    const bs = inclined(board, 0);
    for (const [x, w] of [
      [-0.5, 0.996],
      [0.5, 0.996],
    ] as const) {
      add(bs, box(w, 0.09, 1.3, x), foam, x, -0.052, zMid);
      add(bs, box(w, 0.0016, 1.3), foil, x, -0.0062, zMid);
      add(bs, box(w, 0.0016, 1.3), foil, x, -0.0978, zMid);
    }
    const film = surface(leadPair, { scale: 0.9, relief: 1.6, colour: '#3f7f8c', roughness: 0.75 });
    add(inclined(vapour, 0), box(2.0, 0.0025, 1.3), film, 0, -0.1005, zMid);
    const ply = surface(woodPair, { scale: 1.2, relief: 1, colour: '#cfae84', roughness: 1.3 });
    const ds = inclined(deck, 0);
    for (const [x, w] of [
      [-0.61, 0.778],
      [0.39, 1.216],
    ] as const)
      add(ds, box(w, 0.018, 1.3, x * 3), ply, x, -0.111, zMid);
    const js = inclined(joists, 0);
    [-0.975, -0.585, -0.195, 0.195, 0.585, 0.975].forEach((x, i) =>
      add(js, box(0.047, 0.15, 1.3, i * 0.31), timber, x, -0.196, zMid),
    );
    add(js, box(2, 0.15, 0.03, 0.2), timber, 0, -0.196, 0.6);
    add(joists, box(1.998, 0.7, 0.1), block, 0, 0.35, 0.24);
    add(joists, box(2, 0.05, 0.1, 0.4), timber, 0, 0.723, 0.24);
    // The house wall the extension meets.
    const house = new Group();
    add(house, box(2.0, 1.5, 0.1), brick, 0, 0.75, -0.745);
    add(joists, box(2, 0.15, 0.04, 0.7), timber, 0, 0.8, -0.672);

    add(trim, box(2.02, 0.17, 0.02), painted, 0, 0.805, 0.635);
    add(trim, box(2.0, 0.012, 0.2), painted, 0, 0.725, 0.53);
    add(trim, box(2, 0.08, 0.1), brick, 0, 0.7, 0.39);
    buildDrain(0.87);
    roof.add(top, board, vapour, deck, joists, house, trim);
    parts = [
      { object: top, lift: 0.98, name: 'membrane' },
      { object: board, lift: 0.68, name: 'insulation' },
      { object: vapour, lift: 0.46, name: 'vapour' },
      { object: deck, lift: 0.24, name: 'deck' },
      { object: joists, lift: 0, name: 'joists' },
      { object: house, lift: 0, name: 'house' },
      { object: trim, lift: 0, name: 'eaves' },
    ];
  }

  // Leak drips and the bucket under them.
  const leak = createDrips([{ from: [-0.83, 1.2, -0.3], to: 0.13, every: 0.8, size: 0.016 }]);
  const plop = createDrips(
    Array.from(
      { length: 6 },
      () =>
        ({
          from: [-0.83, 0.13, -0.3],
          to: 0.11,
          every: 0.8,
          size: 0.005,
          throw: [0.2, 0.6],
        }) as Drip,
    ),
  );
  scene.add(leak.mesh, plop.mesh);
  const bucket = new Group();
  const wall = [
    [0.0, 0],
    [0.074, 0],
    [0.078, 0.006],
    [0.103, 0.18],
    [0.109, 0.184],
    [0.106, 0.19],
    [0.099, 0.182],
    [0.074, 0.01],
    [0, 0.008],
  ].map(([a, b]) => new Vector2(a, b));
  add(bucket, new LatheGeometry(wall, 48), zinc);
  for (const y of [0.06, 0.13]) {
    const band = add(
      bucket,
      new CylinderGeometry(0.0785 + y * 0.137, 0.0775 + y * 0.137, 0.006, 48, 1, true),
      zinc,
      0,
      y,
      0,
    );
    band.castShadow = false;
  }
  const fill = new Mesh(
    new CylinderGeometry(0.09, 0.09, 0.001, 40),
    new MeshStandardMaterial({ color: '#3d4a4d', roughness: 0.04, metalness: 0.1 }),
  );
  fill.position.y = 0.115;
  bucket.add(fill);
  bucket.position.set(-0.83, 0, -0.3);
  frame.add(bucket);
  // Water leaving the roof into the gutter.
  const rd = rand(77);
  const eaves = createDrips(
    Array.from({ length: mobile ? 26 : 54 }, () => {
      const x = -0.98 + rd() * 1.96;
      return { from: [x, 0.702, 0.664], to: 0.662, every: 0.16 + rd() * 0.4, size: 0.006 } as Drip;
    }),
  );
  scene.add(eaves.mesh);

  // A second leak, under the split lead: seen from the other open end.
  const seep = createDrips([
    { from: [0.86, 1.04, -0.02], to: 0.004, every: 0.95, size: 0.016 },
    ...Array.from(
      { length: 5 },
      () =>
        ({
          from: [0.86, 0.01, -0.02],
          to: 0,
          every: 0.95,
          size: 0.005,
          throw: [0.25, 0.6],
        }) as Drip,
    ),
  ]);
  scene.add(seep.mesh);
  // Blocked gutter: leaves round the outlet, and water over the front lip.
  const leaves = createLeaves(mobile ? 60 : 96, GX, gutterZ);
  const over = createOverflow(GX, gutterZ + 0.062);
  const ro = rand(303);
  const splash = createDrips(
    Array.from(
      { length: mobile ? 22 : 46 },
      () =>
        ({
          from: [GX - 0.12 + ro() * 0.66, 0.012, gutterZ + 0.09],
          to: 0,
          every: 0.24 + ro() * 0.2,
          size: 0.0055,
          throw: [0.3, 0.7],
        }) as Drip,
    ),
  );
  const gust = createGust(mobile ? 12 : 22);
  scene.add(leaves.mesh, over.mesh, splash.mesh, gust.mesh);
  const cross = createCross();
  scene.add(cross);

  // ---- State ---------------------------------------------------------------
  const view = { yaw: -0.66, pitch: 0.27, distance: 7.6, target: new Vector3(0, 0.86, 0.02) };
  const state = { weather: 'rain' as Weather, explode: 0, active: '' };
  const glow = new Color('#c9d64a');
  // Each fault runs from 1 (there) to 0 (mended). `goal` is where it is heading.
  const fault: Record<Fault, { at: number; goal: number }> = {
    slip: { at: 0, goal: 0 },
    gutter: { at: 0, goal: 0 },
    flashing: { at: 0, goal: 0 },
    moss: { at: 0, goal: 0 },
  };
  const mend: Record<Fault, number> = { slip: 0.95, gutter: 1.7, flashing: 1.5, moss: 1.9 };
  let rainGoal = 1,
    wetGoal = 1,
    shadowsDirty = true,
    crossAt = 1,
    crossSize = 1,
    settle = 0; // a new flat or pitched roof drops the last few centimetres
  const slipMatrix = new Matrix4();
  function placeSlip(amount: number, rattle = 0) {
    if (!slip) return;
    const a = [new Vector3(), new Quaternion(), new Vector3()] as const,
      b = [new Vector3(), new Quaternion(), new Vector3()] as const;
    slip.home.decompose(...a);
    slip.away.decompose(...b);
    // The head stays tucked under the course above all the way home.
    const p = a[0].clone().lerp(b[0], amount);
    const q = a[1].clone().slerp(b[1], amount);
    // Wind gets under a loose one and lifts its tail.
    if (rattle) q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -rattle));
    slip.mesh.setMatrixAt(slip.index, slipMatrix.compose(p, q, a[2]));
    slip.mesh.instanceMatrix.needsUpdate = true;
  }
  function placeFault(id: Fault) {
    const { at, goal } = fault[id];
    if (id === 'slip') placeSlip(goal ? at : 1 - outBack(1 - at));
    if (id === 'gutter') leaves.set(at, gutterTop);
    if (id === 'flashing') apron?.set(at);
    if (id === 'moss') moss?.set(at);
    shadowsDirty = true;
  }
  const placeAll = () => FAULTS.forEach(placeFault);

  // ---- Changing the roof ---------------------------------------------------
  type Tiles = InstancedMesh & { userData: { at: Course[]; home: Matrix4[]; cap?: boolean } };
  type Wave = { old: Object3D; from: Tiles[]; to: Tiles[]; t: number; done: () => void };
  let wave: Wave | undefined;
  const tilesOf = (group: Object3D) => {
    const list: Tiles[] = [];
    group.traverse((o) => {
      if ((o as InstancedMesh).isInstancedMesh && o.userData.home) list.push(o as Tiles);
    });
    return list;
  };
  // Materials every roof type shares stay; the rest go with their roof.
  const kept = new Set<Material>([
    brick,
    timber,
    batten,
    painted,
    lead,
    iron,
    stone,
    zinc,
    wool,
    block,
  ]);
  function discard(group: Object3D) {
    group.removeFromParent();
    group.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      if ((o as InstancedMesh).isInstancedMesh) (o as InstancedMesh).dispose();
      if (m.material && !kept.has(m.material as Material)) (m.material as Material).dispose();
    });
  }
  // Only the current roof's photographs stay in memory.
  function freeTextures() {
    const drop: SurfaceName[] =
      kind === 'slate' ? ['clay'] : kind === 'tile' ? ['slate'] : ['clay', 'slate', 'membrane'];
    for (const name of drop) {
      const p = pairs.get(name);
      if (!p) continue;
      p.map.dispose();
      p.detail.dispose();
      pairs.delete(name);
    }
  }
  const lifted = new Matrix4();
  function moveTile(mesh: Tiles, i: number, up: number, size: number) {
    const home = mesh.userData.home[i];
    lifted.copy(home);
    if (size < 1) lifted.scale(new Vector3(1, 1, 1).multiplyScalar(Math.max(1e-5, size)));
    lifted.elements[mesh.userData.cap ? 13 : 14] += up;
    mesh.setMatrixAt(i, lifted);
  }
  // Course by course from the ridge: the old one comes off, the new one drops
  // on. Every tile ends exactly on its own seat.
  function stepWave(dt: number) {
    if (!wave) return;
    wave.t = Math.min(1, wave.t + dt / 1.7);
    for (const [list, fresh] of [
      [wave.from, false],
      [wave.to, true],
    ] as const)
      for (const mesh of list) {
        mesh.userData.at.forEach((c, i) => {
          const row = mesh.userData.cap ? 0 : 1 - Math.min(1, Math.max(0, c.y / L));
          const start = row * 0.68 + (c.x + 1) * 0.03;
          if (fresh) {
            const e = Math.min(1, Math.max(0, (wave!.t - start - 0.06) / 0.18));
            moveTile(mesh, i, 0.16 * Math.pow(1 - e, 2), e > 0 ? Math.min(1, e * 4) : 0);
          } else {
            const e = Math.min(1, Math.max(0, (wave!.t - start) / 0.1));
            moveTile(mesh, i, 0.14 * e, 1 - e * e);
          }
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    shadowsDirty = true;
    if (wave.t < 1) return;
    const { old, to, done } = wave;
    wave = undefined;
    for (const mesh of to) mesh.userData.home.forEach((m, i) => mesh.setMatrixAt(i, m));
    discard(old);
    freeTextures();
    placeSlip(fault.slip.at);
    done();
  }
  let queue = Promise.resolve();
  let wantedKind: RoofKind | undefined;
  function setKind(next: RoofKind, animate = false) {
    wantedKind = next;
    queue = queue.then(async () => {
      // Quick changes of mind skip straight to the last choice.
      if (next !== wantedKind || (next === kind && parts.length)) return;
      await change(next, animate);
    });
    return queue;
  }
  async function change(next: RoofKind, animate: boolean) {
    const old = roof,
      was = kind,
      oldCover = parts[0]?.object;
    slip = undefined;
    apron = moss = roofWindow = undefined;
    kind = next;
    roof = new Group();
    if (next === 'flat') await buildFlat();
    else await buildPitched(next);
    roofShape.uFlat.value = next === 'flat' ? 1 : 0;
    eaves.shift.value.set(0, next === 'flat' ? 0.2 : 0, next === 'flat' ? 0.012 : 0);
    bucket.visible = next !== 'flat';
    over.mesh.scale.y = gutterTop + 0.004;
    over.mesh.position.y = (gutterTop + 0.004) / 2;
    if (roofWindow) (roofWindow as Group).visible = opening.on.value > 0.5;
    placeAll();
    const relay = animate && oldCover && was !== 'flat' && next !== 'flat';
    if (!relay) {
      discard(old);
      scene.add(roof);
      freeTextures();
      if (animate) settle = 1;
      return;
    }
    // Keep the old covering on until each of its courses has been replaced.
    oldCover.removeFromParent();
    const from = tilesOf(oldCover);
    oldCover.traverse((o) => {
      if (o !== oldCover && (o as Mesh).isMesh && !from.includes(o as Tiles)) o.visible = false;
    });
    discard(old);
    scene.add(roof, oldCover);
    const to = tilesOf(parts[0].object);
    for (const mesh of to) mesh.userData.at.forEach((_, i) => moveTile(mesh, i, 0, 0));
    await new Promise<void>((done) => (wave = { old: oldCover, from, to, t: 0, done }));
  }
  function setWeather(next: Weather, now = false) {
    state.weather = next;
    rainGoal = next === 'rain' ? 1 : next === 'wind' ? 0.3 : 0;
    wetGoal = next === 'sun' ? 0 : 1;
    if (now) {
      weather.uRain.value = rainGoal;
      weather.uWet.value = wetGoal;
    }
  }
  function light() {
    const r = weather.uRain.value;
    sun.intensity = 3.9 - 3 * r;
    sun.color.set('#ffe9c9').lerp(new Color('#dfe8ee'), r);
    scene.environmentIntensity = 0.95 + 0.25 * r;
    renderer.toneMappingExposure = 0.92 + 0.1 * r;
  }
  function update(dt: number) {
    weather.uTime.value += dt;
    const time = weather.uTime.value;
    weather.uRain.value = damp(weather.uRain.value, rainGoal, 2.4, dt);
    weather.uWet.value = damp(weather.uWet.value, wetGoal, wetGoal ? 2 : 0.7, dt);
    const apart = state.explode > 0.02;
    let busy = false;
    for (const id of FAULTS) {
      const f = fault[id];
      if (f.at === f.goal) continue;
      busy = true;
      // Things break quickly and are mended with care.
      const step = dt / (f.goal ? mend[id] * 0.7 : mend[id]);
      f.at = f.goal ? Math.min(1, f.at + step) : Math.max(0, f.at - step);
      placeFault(id);
    }
    if (wave) {
      stepWave(dt);
      busy = true;
    }
    if (settle > 0) {
      settle = Math.max(0, settle - dt / 0.7);
      busy = true;
    }
    const wind = state.weather === 'wind' ? 1 : 0;
    if (!wave && fault.slip.at === 1 && slip) {
      const g =
        roofShape.uWind.value > 0.3
          ? Math.max(0, Math.sin(time * 2.3) * Math.sin(time * 9) ** 2) * 0.09 * wind
          : 0;
      placeSlip(1, g);
    }
    const lift = Math.max(state.explode, 0.16 * settle * settle);
    for (const part of parts) {
      // The layer being talked about lifts a touch and catches the light.
      const on = damp(
        part.on ?? 0,
        part.name === state.active && state.explode > 0.5 ? 1 : 0,
        9,
        dt,
      );
      if (Math.abs(on - (part.on ?? 0)) > 0.0005) {
        part.on = on;
        busy = true;
        part.object.traverse((o) => {
          const m = (o as Mesh).material as MeshStandardMaterial | undefined;
          if (m?.emissive) m.emissive.copy(glow).multiplyScalar(0.035 * on);
        });
      }
      const y = part.lift * lift + (part.lift ? 0.035 * (part.on ?? 0) : 0);
      if (part.object.position.y !== y) {
        part.object.position.y = y;
        shadowsDirty = true;
      }
    }
    light();
    const r = weather.uRain.value;
    const raining = r > 0.02 && !apart;
    const heavy = raining && r > 0.5;
    const blocked = fault.gutter.at > 0.5;
    rain.streaks.visible = rain.splashes.visible = raining;
    flowing.value = damp(flowing.value, fault.gutter.at > 0.3 ? 0 : 1, 3, dt);
    eaves.on.value = heavy ? 1 : 0;
    spray.on.value = heavy && flowing.value > 0.4 ? 1 : 0;
    over.on.value = damp(over.on.value, heavy && blocked ? 1 : 0, 4, dt);
    over.mesh.visible = over.on.value > 0.01;
    splash.on.value = heavy && over.on.value > 0.5 ? 1 : 0;
    // Backed-up water sits level with the lip.
    gutterWater.position.y = damp(
      gutterWater.position.y,
      gutterTop - (blocked ? 0.007 : 0.03),
      3,
      dt,
    );
    const pitched = kind !== 'flat' && !wave;
    leak.on.value = plop.on.value = pitched && heavy && fault.slip.at > 0.3 ? 1 : 0;
    seep.on.value = pitched && heavy && fault.flashing.at > 0.6 ? 1 : 0;
    roofShape.uWind.value = damp(roofShape.uWind.value, wind ? 2.2 : 0.18, 2, dt);
    gust.set(time, damp(gust.mesh.userData.on ?? 0, wind && !apart ? 1 : 0, 2.5, dt));
    gust.mesh.userData.on = damp(gust.mesh.userData.on ?? 0, wind && !apart ? 1 : 0, 2.5, dt);
    if (crossAt < 1) {
      crossAt = Math.min(1, crossAt + dt / 0.28);
      cross.scale.setScalar(crossSize * (0.6 + 0.4 * outBack(crossAt)));
      busy = true;
    }
    const drying = Math.abs(weather.uWet.value - wetGoal) > 0.01 || Math.abs(r - rainGoal) > 0.01;
    return busy || raining || drying || (!!wind && !apart);
  }
  function aim() {
    const { yaw, pitch, distance, target } = view;
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(pitch) * distance,
      target.y + Math.sin(pitch) * distance,
      target.z + Math.cos(yaw) * Math.cos(pitch) * distance,
    );
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function render() {
    aim();
    if (shadowsDirty) renderer.shadowMap.needsUpdate = true;
    shadowsDirty = false;
    renderer.render(scene, camera);
  }
  let signText = '';
  function setName(name: string, line = '') {
    const c = signCanvas.getContext('2d')!;
    if (signText === name + '|' + line) return;
    signText = name + '|' + line;
    const { width: w, height: h } = signCanvas;
    c.fillStyle = '#f3f1e8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#20292d';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = line ? 84 : 111;
    do c.font = `${size}px "Dela Gothic One", sans-serif`;
    while (c.measureText(name).width > w * 0.94 && --size > 33);
    c.fillText(name, w / 2, line ? h * 0.36 : h * 0.53);
    if (line) {
      size = 52;
      do c.font = `600 ${size}px "Work Sans", sans-serif`;
      while (c.measureText(line).width > w * 0.94 && --size > 24);
      c.fillText(line, w / 2, h * 0.8);
    }
    signTexture.needsUpdate = true;
  }
  // What part of the roof is under a point on the canvas?
  const ray = new Raycaster();
  const partOf = (o: Object3D | null): string => {
    for (; o; o = o.parent) {
      const p = parts.find((q) => q.object === o);
      if (p) return p.name;
      if (o === gutterRun) return 'eaves';
    }
    return '';
  };
  function pick(x: number, y: number): Hit | null {
    aim();
    ray.setFromCamera(new Vector2(x, y), camera);
    const seen = (o: Object3D | null): boolean => !o || (o.visible && seen(o.parent));
    const hit = ray
      .intersectObjects([roof, frame], true)
      .find((h) => h.object !== ground && h.object !== gutterWater && seen(h.object) && h.face);
    if (!hit) return null;
    const part = partOf(hit.object);
    const n = hit.face!.normal.clone();
    if ((hit.object as InstancedMesh).isInstancedMesh && hit.instanceId !== undefined) {
      const m = new Matrix4();
      (hit.object as InstancedMesh).getMatrixAt(hit.instanceId, m);
      n.transformDirection(m);
    }
    n.transformDirection(hit.object.matrixWorld);
    if (n.dot(ray.ray.direction) > 0) n.negate();
    const p = hit.point;
    let area: Area | '' = '';
    const onRoof = p.y - topAt(p.z) > -0.02;
    if (kind === 'flat') {
      if (part === 'membrane' || part === 'house') area = 'flat';
      else if (part === 'eaves') area = 'gutter';
      else if (part) area = 'ceiling';
    } else if (part === 'chimney' || part === 'flashing') area = 'chimney';
    else if (part === 'eaves') area = 'gutter';
    else if (part === 'slates' || part === 'tiles') area = p.y > RIDGE.y - 0.1 ? 'ridge' : 'slope';
    else if (part) area = 'ceiling';
    if (!area) return null;
    // On the slope, lie the cross flat across the courses, not on one edge.
    const flatTop = area === 'slope' && onRoof;
    const up = flatTop ? new Vector3(...SLOPE_N) : n;
    if (flatTop) {
      const s = (p.y - EAVES.y) * Math.sin(PITCH) + (EAVES.z - p.z) * Math.cos(PITCH);
      p.set(...onSlope(p.x, s, kind === 'tile' ? 0.1 : 0.065));
    } else p.addScaledVector(up, 0.012);
    if (area === 'flat' && up.y > 0.7) up.set(0, 1, 0.03);
    return { area, p: [p.x, p.y, p.z], n: [up.x, up.y, up.z] };
  }
  function setCross(hit: Hit | null) {
    if (!hit) {
      cross.visible = false;
      return;
    }
    const n = new Vector3(...hit.n).normalize();
    cross.position.set(...hit.p);
    // Keep the top of the cross pointing up the roof.
    const side = new Vector3(0, 1, 0).cross(n);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize();
    cross.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(side, n.clone().cross(side), n));
    cross.visible = true;
    crossSize = hit.area === 'flat' ? 1.45 : 1;
    crossAt = 0;
  }
  return {
    view,
    state,
    setKind,
    kind: () => kind,
    setWeather,
    setName,
    // Bring a fault on, or mend it. `now` skips the animation.
    setFault(id: Fault, on: boolean, now = false) {
      const f = fault[id];
      f.goal = on ? 1 : 0;
      if (now) f.at = f.goal;
      if (now) placeFault(id);
    },
    fault: (id: Fault) => fault[id].at,
    setWindow(on: boolean) {
      if (opening.on.value > 0.5 === on) return;
      opening.on.value = on ? 1 : 0;
      if (roofWindow) roofWindow.visible = on;
      shadowsDirty = true;
    },
    pick,
    setCross,
    // World position of a part, for labels and markers. `z` tells the front
    // of the model from the back.
    point: (p: [number, number, number], name?: string) => {
      const v = new Vector3(...p);
      const part = name && parts.find((q) => q.name === name);
      if (part) v.y += part.object.position.y;
      return v.project(camera);
    },
    facing(p: [number, number, number], n: [number, number, number]) {
      return camera.position
        .clone()
        .sub(new Vector3(...p))
        .normalize()
        .dot(new Vector3(...n));
    },
    // Fit the model into an HTML box inside a full-screen canvas.
    frameTo(r: { left: number; top: number; width: number; height: number }, w: number, h: number) {
      camera.aspect = r.width / r.height;
      camera.setViewOffset(r.width, r.height, -r.left, -r.top, w, h);
      camera.updateProjectionMatrix();
    },
    resize(w: number, h: number, ratio: number) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    },
    // Fewer drops for a device that is struggling.
    lighten() {
      rain.geometry.dispose();
      (rain.streaks.geometry as InstancedBufferGeometry).instanceCount = mobile ? 260 : 600;
    },
    update,
    render,
    prepare: () => renderer.compileAsync(scene, camera),
    info: () => renderer.info,
    dispose() {
      discard(roof);
      frame.traverse((o) => (o as Mesh).geometry?.dispose());
      for (const p of pairs.values()) {
        p.map.dispose();
        p.detail.dispose();
      }
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export type RoofScene = Awaited<ReturnType<typeof createRoofScene>>;
