// The five blocks of Hartley & Lane, built entirely in code: geometry, a
// procedural wood grain and the lighting (three.js's RoomEnvironment for soft
// reflections). No downloaded models, textures or HDRIs.
//
// World units are CSS pixels at the focal plane, so the controller can place
// the blocks over any HTML box. Inside `world`, one unit is one "block unit":
// the cube is 0.86 units wide.
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Euler,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  RepeatWrapping,
  Scene,
  Shape as Outline,
  ShadowMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
export { Vector3 };
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type Shape = 'slab' | 'cube' | 'arch' | 'drum' | 'cone';
export type Pose = { p: Vector3; q: Quaternion };
export type Target = { pose: Pose; glow?: number; dim?: number };
export type Layout = Record<Shape, Target>;
export const SHAPES: Shape[] = ['slab', 'cube', 'arch', 'drum', 'cone'];
// Bottom to top when settled.
export const STACK: Shape[] = ['slab', 'cube', 'arch', 'drum', 'cone'];

export const pose = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Pose => ({
  p: new Vector3(x, y, z),
  q: new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')),
});

// Block heights when standing the right way up.
const HEIGHT: Record<Shape, number> = { slab: 0.4, cube: 0.86, arch: 0.74, drum: 0.54, cone: 1.0 };
const TURN: Record<Shape, number> = { slab: 0.12, cube: -0.08, arch: 0.1, drum: 0, cone: 0 };

// Settled: a calm stack, cash flow at the bottom and direction on top.
export function stackLayout(only?: Shape[], x = 0): Record<Shape, Pose> {
  const out = {} as Record<Shape, Pose>;
  let y = 0;
  for (const s of STACK) {
    out[s] = pose(x, y + HEIGHT[s] / 2, 0, 0, TURN[s], 0);
    if (!only || only.includes(s)) y += HEIGHT[s];
  }
  if (only)
    // Blocks not in this mini stack stay where they were asked to be.
    for (const s of STACK) if (!only.includes(s)) delete (out as Partial<Record<Shape, Pose>>)[s];
  return out;
}
// The stack pulled apart, for "How we work".
export function explodedLayout(amount: number): Record<Shape, Pose> {
  const out = stackLayout();
  STACK.forEach((s, i) => out[s].p.setY(out[s].p.y + i * 0.62 * amount));
  return out;
}

const lean = Math.atan2(0.36, 1.0); // a cone lying on its side
// Jumbled piles. `hero` is the default; the others answer "where's your
// business at?". Each block rests on the ground or on another block.
export const piles: Record<'hero' | 'started' | 'growing' | 'change', Record<Shape, Pose>> = {
  hero: {
    slab: pose(-0.15, 0.2, -0.1, 0, -0.32, 0),
    cube: pose(1.25, 0.43, -0.7, 0, 0.62, 0),
    arch: pose(-0.45, 0.4 + 0.41, -0.05, -Math.PI / 2, 0.35, 0),
    drum: pose(-1.75, 0.42, 0.75, 0, 0.45, Math.PI / 2),
    cone: pose(1.3, 0.36 * Math.cos(lean) + 0.02, 1.15, 0, -0.75, Math.PI / 2 - lean),
  },
  // Just started: separate pieces, nothing connected yet.
  started: {
    slab: pose(-0.1, 0.2, 0.15, 0, 0.18, 0),
    cube: pose(1.95, 0.43, -0.55, 0, 0.5, 0),
    arch: pose(-2.0, 0.37, -0.6, 0, -0.45, 0),
    drum: pose(0.95, 0.27, 1.25, 0, 0, 0),
    cone: pose(-1.35, 0.5, 1.25, 0, 0, 0),
  },
  // Growing fast: piled high in the wrong order, leaning.
  growing: {
    drum: pose(0, 0.27, 0, 0, 0, 0),
    slab: pose(0.08, 0.54 + 0.2, 0, 0, 0.45, 0.06),
    cube: pose(0.55, 0.94 + 0.43 + 0.06, 0.05, 0, -0.3, 0.08),
    arch: pose(0.62, 1.86 + 0.37 + 0.1, 0.05, 0, 0.5, 0.13),
    cone: pose(-0.82, 0.94 + 0.18 + 0.08, 0.25, 0, -0.4, Math.PI / 2 - lean + 0.06),
  },
  // Getting ready for a big change: in order, but on the move.
  change: (() => {
    const out = stackLayout();
    STACK.forEach((s, i) => {
      out[s].p.x += i * i * 0.05;
      out[s].p.y += i * 0.015;
      out[s].q.multiply(new Quaternion().setFromEuler(new Euler(0, i * 0.08, -i * 0.045)));
    });
    return out;
  })(),
};
// In the default pile the arch lies on the slab: if the slab lifts out, the
// arch drops onto the floor instead of hanging in the air.
export function withoutSupport(base: Record<Shape, Pose>, lifted: Shape[]) {
  const out = { ...base };
  if (base === piles.hero && lifted.includes('slab') && !lifted.includes('arch')) {
    const a = base.arch;
    out.arch = { p: a.p.clone().setY(a.p.y - 0.4), q: a.q.clone() };
  }
  return out;
}

// Wood grain drawn with a few hundred soft strokes: thin, wavy late-wood lines
// and small flecks on a light base. Cheap enough for a slow phone.
function grainTexture(size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#f2f2f2';
  g.fillRect(0, 0, size, size);
  // Broad, faint bands of lighter and darker wood.
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(0,0,0,${0.015 + rnd() * 0.02})`;
    g.fillRect(0, rnd() * size, size, size * (0.04 + rnd() * 0.1));
  }
  // Late-wood lines, gently wavy, repeating cleanly top to bottom.
  const lines = 40;
  for (let i = 0; i < lines; i++) {
    const y = ((i + rnd() * 0.6) / lines) * size;
    const wave = 1 + rnd() * 3,
      phase = rnd() * 6.3;
    g.strokeStyle = `rgba(0,0,0,${0.05 + rnd() * 0.06})`;
    g.lineWidth = 0.6 + rnd() * 1.1;
    g.beginPath();
    for (let x = 0; x <= size; x += size / 16) {
      const yy = y + Math.sin((x / size) * Math.PI * 2 + phase) * wave;
      if (x === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();
  }
  // Flecks.
  for (let i = 0; i < size; i++) {
    g.fillStyle = `rgba(0,0,0,${0.03 + rnd() * 0.04})`;
    g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 4, 0.8);
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = SRGBColorSpace;
  return t;
}

function lathe(points: Vector2[], segments: number) {
  return new LatheGeometry(points, segments);
}
function drum(r: number, h: number, c: number, segments: number) {
  const pts: Vector2[] = [new Vector2(0, -h / 2)];
  for (let k = 0; k <= 6; k++) {
    const a = -Math.PI / 2 + (k / 6) * (Math.PI / 2);
    pts.push(new Vector2(r - c + Math.cos(a) * c, -h / 2 + c + Math.sin(a) * c));
  }
  for (let k = 0; k <= 6; k++) {
    const a = (k / 6) * (Math.PI / 2);
    pts.push(new Vector2(r - c + Math.cos(a) * c, h / 2 - c + Math.sin(a) * c));
  }
  pts.push(new Vector2(0, h / 2));
  return lathe(pts, segments);
}
function cone(r: number, h: number, segments: number) {
  const c = 0.06;
  const side = Math.atan2(h, r);
  const pts: Vector2[] = [new Vector2(0, -h / 2)];
  for (let k = 0; k <= 6; k++) {
    const a = -Math.PI / 2 + (k / 6) * (side + 0.0001);
    pts.push(new Vector2(r - c + Math.cos(a) * c, -h / 2 + c + Math.sin(a) * c));
  }
  for (let k = 1; k <= 12; k++) {
    const t = k / 12;
    pts.push(
      new Vector2((r - c * 0.6) * (1 - t) + 0.012 * t, -h / 2 + c * 0.9 + (h - c * 0.9 - 0.012) * t),
    );
  }
  pts.push(new Vector2(0, h / 2));
  return lathe(pts, segments);
}
function extrude(outline: Outline, depth: number, bevel: number, curve: number) {
  return new ExtrudeGeometry(outline, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: curve,
  });
}
function geometries(mobile: boolean): Record<Shape, BufferGeometry> {
  const seg = mobile ? 32 : 56;
  const arch = new Outline();
  arch.moveTo(-0.62, 0);
  arch.lineTo(-0.28, 0);
  arch.absarc(0, 0, 0.28, Math.PI, 0, true);
  arch.lineTo(0.62, 0);
  arch.lineTo(0.62, 0.66);
  arch.lineTo(-0.62, 0.66);
  arch.closePath();
  const out: Record<Shape, BufferGeometry> = {
    slab: new RoundedBoxGeometry(2.1, 0.4, 1.0, mobile ? 3 : 4, 0.06),
    cube: new RoundedBoxGeometry(0.86, 0.86, 0.86, mobile ? 3 : 4, 0.07),
    arch: extrude(arch, 0.82, 0.04, mobile ? 20 : 36),
    drum: drum(0.42, 0.54, 0.07, seg),
    cone: cone(0.36, 1.0, seg),
  };
  for (const g of Object.values(out)) {
    g.center();
    g.computeVertexNormals();
    g.computeBoundingBox();
  }
  return out;
}

// Hand the main thread back between setup stages, so a slow phone can keep
// scrolling and tapping while the blocks are being built.
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

type Tween = { from: Pose; to: Pose; start: number; duration: number; arc: number; landed: number };
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type BlocksScene = Awaited<ReturnType<typeof createBlocksScene>>;
export async function createBlocksScene(
  canvas: HTMLCanvasElement,
  options: { mobile: boolean; colours: Record<Shape, string>; paper: string },
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !options.mobile,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  await breathe();
  // Soft reflections from a generated room. Phones skip it: the lights alone
  // read almost the same on matte wood, and it saves a heavy first frame.
  if (!options.mobile) {
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environmentIntensity = 0.35;
    await breathe();
  }

  const camera = new PerspectiveCamera(22, 1, 10, 20000);
  const world = new Group();
  world.rotation.order = 'XYZ';
  scene.add(world);
  world.add(new HemisphereLight('#fff7ea', '#bcae96', options.mobile ? 1.55 : 1.0));
  const key = new DirectionalLight('#fff0da', 2.6);
  key.position.set(-2.4, 9, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(options.mobile ? 1024 : 2048, options.mobile ? 1024 : 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  world.add(key, key.target);
  const fill = new DirectionalLight('#ffe9cf', 0.6);
  fill.position.set(4, 2, -2);
  world.add(fill);
  const ground = new Mesh(
    new PlaneGeometry(16, 16),
    new ShadowMaterial({ color: '#4a3820', opacity: 0.2 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  world.add(ground);

  const grain = grainTexture(options.mobile ? 256 : 512);
  await breathe();
  const geos = geometries(options.mobile);
  await breathe();
  const dimTo = new Color(options.paper).lerp(new Color('#9d8f7b'), 0.45);
  const blocks = {} as Record<
    Shape,
    {
      mesh: Mesh;
      mat: MeshPhysicalMaterial;
      base: Color;
      tween?: Tween;
      glow: number;
      dim: number;
      goal: { glow: number; dim: number };
    }
  >;
  for (const s of SHAPES) {
    const base = new Color(options.colours[s]).lerp(new Color('#8c7d69'), 0.1);
    const mat = new MeshPhysicalMaterial({
      color: base.clone(),
      map: grain,
      bumpMap: grain,
      bumpScale: 0.25,
      roughness: 0.62,
      // Phones skip the clear coat: a lighter shader to compile and draw.
      clearcoat: options.mobile ? 0 : 0.2,
      clearcoatRoughness: 0.45,
    });
    const mesh = new Mesh(geos[s], mat);
    mesh.castShadow = mesh.receiveShadow = true;
    world.add(mesh);
    blocks[s] = { mesh, mat, base, glow: 0, dim: 0, goal: { glow: 0, dim: 0 } };
  }

  // Screen placement, in CSS pixels, eased towards the controller's goal.
  const placement = { x: 0, y: 0, scale: 120, spin: 0, tilt: 0.3, visible: 0 };
  let width = 1,
    height = 1,
    shadowScale = 0,
    clock = 0;

  function resize(w: number, h: number, dpr: number) {
    width = w;
    height = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // One world unit is one CSS pixel at z = 0.
    camera.position.set(0, 0, h / 2 / Math.tan((camera.fov * Math.PI) / 360));
    camera.near = camera.position.z * 0.3;
    camera.far = camera.position.z * 2;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }

  // Move every block to its target. Blocks that travel lift in an arc, land
  // with a small wobble, and set off one after another from the bottom up.
  function setLayout(layout: Layout, stagger = 0.07, instant = false) {
    STACK.forEach((s, i) => {
      const b = blocks[s];
      const t = layout[s];
      b.goal.glow = t.glow ?? 0;
      b.goal.dim = t.dim ?? 0;
      const current = b.tween ? b.tween.to : null;
      if (current && current.p.distanceTo(t.pose.p) < 1e-4 && current.q.angleTo(t.pose.q) < 1e-4)
        return;
      if (instant) {
        b.mesh.position.copy(t.pose.p);
        b.mesh.quaternion.copy(t.pose.q);
        b.tween = { from: t.pose, to: t.pose, start: -1, duration: 0, arc: 0, landed: -10 };
        return;
      }
      const from = { p: b.mesh.position.clone(), q: b.mesh.quaternion.clone() };
      const distance = from.p.distanceTo(t.pose.p);
      const turn = from.q.angleTo(t.pose.q);
      b.tween = {
        from,
        to: { p: t.pose.p.clone(), q: t.pose.q.clone() },
        start: clock + i * stagger,
        duration: Math.min(1.1, 0.55 + distance * 0.16 + turn * 0.08),
        arc: Math.min(1.1, distance * 0.32 + turn * 0.15),
        landed: -10,
      };
    });
  }

  const tmpQ = new Quaternion();
  const wobbleAxis = new Vector3();
  function step(dt: number) {
    clock += dt;
    let moving = false;
    for (const s of SHAPES) {
      const b = blocks[s];
      const tw = b.tween;
      if (tw && tw.duration > 0) {
        const raw = (clock - tw.start) / tw.duration;
        const t = Math.min(1, Math.max(0, raw));
        if (raw < 1) moving = true;
        else if (tw.landed < 0) tw.landed = clock;
        const e = easeInOut(t);
        b.mesh.position.lerpVectors(tw.from.p, tw.to.p, e);
        b.mesh.position.y += Math.sin(Math.PI * e) * tw.arc;
        b.mesh.quaternion.slerpQuaternions(tw.from.q, tw.to.q, e);
        // Settle: a quick, damped rock after landing.
        const since = clock - tw.landed;
        if (tw.landed >= 0 && since < 0.7 && tw.arc > 0.05) {
          moving = true;
          const amp = 0.05 * Math.min(1, tw.arc * 2) * Math.exp(-7 * since) * Math.sin(since * 22);
          wobbleAxis.set(1, 0, 0.4).normalize();
          b.mesh.quaternion.multiply(tmpQ.setFromAxisAngle(wobbleAxis, amp));
          b.mesh.position.y += Math.abs(amp) * 0.4;
        }
      }
      const k = 1 - Math.exp(-dt * 8);
      const dg = b.goal.glow - b.glow,
        dd = b.goal.dim - b.dim;
      if (Math.abs(dg) > 0.002 || Math.abs(dd) > 0.002) moving = true;
      b.glow += dg * k;
      b.dim += dd * k;
      b.mat.color.copy(b.base).lerp(dimTo, b.dim * 0.62);
      b.mat.emissive.copy(b.base).multiplyScalar(b.glow * 0.3);
    }
    return moving;
  }

  // The controller's goal for screen placement; returns true while easing.
  function update(dt: number, goal: typeof placement, rate = 9) {
    const k = 1 - Math.exp(-dt * rate);
    let moving = step(dt);
    for (const key of Object.keys(placement) as (keyof typeof placement)[]) {
      const d = goal[key] - placement[key];
      if (Math.abs(d) > (key === 'scale' ? 0.05 : key === 'x' || key === 'y' ? 0.3 : 0.0005)) moving = true;
      placement[key] += d * (key === 'visible' ? Math.min(1, k * 0.7) : k);
    }
    world.position.set(placement.x, placement.y, 0);
    world.scale.setScalar(Math.max(1, placement.scale));
    world.rotation.set(placement.tilt, placement.spin, 0);
    world.visible = placement.visible > 0.02;
    renderer.domElement.style.opacity = String(Math.min(1, placement.visible));
    // Keep the shadow camera wrapped tightly round the blocks at this size.
    if (Math.abs(placement.scale - shadowScale) / Math.max(1, shadowScale) > 0.04) {
      shadowScale = placement.scale;
      const c = key.shadow.camera;
      const r = 4.2 * shadowScale;
      Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 16 * shadowScale });
      c.updateProjectionMatrix();
    }
    return moving;
  }

  // Screen points (CSS px from the top left) beside each gap of the exploded
  // stack, for the "How we work" leader lines.
  const v = new Vector3();
  function gapPoints() {
    const out: { x: number; y: number }[] = [];
    world.updateMatrixWorld();
    for (let i = 0; i < STACK.length - 1; i++) {
      const lower = blocks[STACK[i]].mesh.position,
        upper = blocks[STACK[i + 1]].mesh.position;
      const yTop = lower.y + HEIGHT[STACK[i]] / 2,
        yBottom = upper.y - HEIGHT[STACK[i + 1]] / 2;
      v.set(0.62, (yTop + yBottom) / 2, 0).applyMatrix4(world.matrixWorld).project(camera);
      out.push({ x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height });
    }
    return out;
  }

  function render() {
    renderer.render(scene, camera);
  }
  async function prepare() {
    // Compiles shaders off the main thread where the browser allows it.
    await renderer.compileAsync(scene, camera);
    await breathe();
    render();
  }
  function dispose() {
    for (const s of SHAPES) {
      blocks[s].mesh.geometry.dispose();
      blocks[s].mat.dispose();
    }
    grain.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  // Bounds of a layout in world units, from each block's real corners. With
  // `symmetric`, the box is as wide whichever way the layout is turned.
  const corner = new Vector3();
  type Poses = Record<Shape, Pose>;
  function bounds(sets: Poses | Poses[], symmetric: boolean) {
    const b = { x0: Infinity, x1: -Infinity, y0: 0, y1: -Infinity, z0: Infinity, z1: -Infinity, r: 0 };
    for (const poses of Array.isArray(sets) ? sets : [sets])
    for (const s of SHAPES) {
      const box = geos[s].boundingBox!;
      for (let i = 0; i < 8; i++) {
        corner
          .set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
          .applyQuaternion(poses[s].q)
          .add(poses[s].p);
        b.x0 = Math.min(b.x0, corner.x);
        b.x1 = Math.max(b.x1, corner.x);
        b.y1 = Math.max(b.y1, corner.y);
        b.z0 = Math.min(b.z0, corner.z);
        b.z1 = Math.max(b.z1, corner.z);
        b.r = Math.max(b.r, Math.hypot(corner.x, corner.z));
      }
    }
    if (symmetric) Object.assign(b, { x0: -b.r, x1: b.r, z0: -b.r, z1: b.r });
    return b;
  }
  // Screen placement that fits a layout inside a w×h box, centred on 0,0.
  function fit(poses: Poses | Poses[], w: number, h: number, tilt: number, spin: number, share: number, symmetric: boolean) {
    const b = bounds(poses, symmetric);
    // Turn the box by the spin, then tip it by the tilt, to find its size on screen.
    const cs = Math.cos(spin), sn = Math.sin(spin), ct = Math.cos(tilt), st = Math.sin(tilt);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const x of [b.x0, b.x1])
      for (const z of [b.z0, b.z1])
        for (const y of [b.y0, b.y1]) {
          const rx = symmetric ? x : x * cs + z * sn;
          const rz = symmetric ? z : -x * sn + z * cs;
          const sy = y * ct - rz * st;
          // Nearer corners look bigger: allow for the perspective camera.
          const near = 1 + (y * st + rz * ct) * 0.1;
          x0 = Math.min(x0, rx * near);
          x1 = Math.max(x1, rx * near);
          y0 = Math.min(y0, sy * near);
          y1 = Math.max(y1, sy * near);
        }
    const scale = Math.min(h / (y1 - y0), w / (x1 - x0)) * share;
    return { scale, x: (-scale * (x0 + x1)) / 2, y: (-scale * (y0 + y1)) / 2 };
  }
  // True once every block has finished travelling.
  const settled = () =>
    SHAPES.every((s) => {
      const tw = blocks[s].tween;
      return !tw || tw.duration === 0 || clock - tw.start >= tw.duration;
    });
  return {
    pose: placement,
    settled,
    fit,
    resize,
    setLayout,
    update,
    render,
    prepare,
    dispose,
    gapPoints,
    renderer,
    blocks,
  };
}
