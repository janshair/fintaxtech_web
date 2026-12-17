// The brand block: one rounded cube, built in code. Each face is a canvas
// texture painted by paint.ts / reel.ts. Light is a key and a soft fill.
// The camera works in CSS pixels, so the page can put the block over any box.
import {
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { FaceId } from './paint';

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

// BoxGeometry material order: +x, -x, +y, -y, +z, -z.
export const faceSlots: FaceId[] = ['video', 'type', 'sign', 'pack', 'logo', 'palette'];
const normals = [
  new Vector3(1, 0, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, -1, 0),
  new Vector3(0, 0, 1),
  new Vector3(0, 0, -1),
];

export type Pose = { x: number; y: number; scale: number; visible: number };
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));

// Rotation that brings a face to the camera, upright, seen a little from the
// side and above so it always reads as a block.
export function faceQuaternion(face: FaceId, yaw = -0.42, pitch = 0.3) {
  const slot = faceSlots.indexOf(face);
  const q = new Quaternion();
  const n = normals[slot];
  if (slot === 5) q.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
  else q.setFromUnitVectors(n, new Vector3(0, 0, 1));
  const view = new Quaternion()
    .setFromAxisAngle(new Vector3(1, 0, 0), pitch)
    .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw));
  return view.multiply(q);
}

function paperGrain(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 200 + Math.random() * 55;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = LinearSRGBColorSpace;
  return t;
}
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.14)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export async function createBlockScene(
  canvas: HTMLCanvasElement,
  faces: Record<FaceId, HTMLCanvasElement>,
  { mobile, core }: { mobile: boolean; core: string },
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !mobile || devicePixelRatio < 2,
    alpha: true,
    powerPreference: 'low-power',
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  // Light is one key and a sky/ground fill, no environment map: a generated
  // room map costs most of a second on phones without a fast GPU. Measured,
  // not guessed: a face turned to the camera shows its palette colour at
  // about 1.0, the shaded side at about 0.8.
  const key = new DirectionalLight(0xffffff, 1.05);
  key.position.set(-0.5, 0.9, 0.75);
  const fill = new HemisphereLight(0xffffff, 0xcfcac0, 3.7);
  scene.add(key, fill);
  await nextFrame();

  const camera = new PerspectiveCamera(18, 1, 10, 20000);

  const textures = {} as Record<FaceId, CanvasTexture>;
  const grain = paperGrain();
  const materials = faceSlots.map((face) => {
    const t = new CanvasTexture(faces[face]);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    textures[face] = t;
    return new MeshStandardMaterial({
      map: t,
      roughness: 0.86,
      roughnessMap: grain,
      metalness: 0,
    });
  });

  // Block, in block units (1 = edge). The page converts units to pixels.
  const root = new Group();
  const spin = new Group();
  root.add(spin);
  scene.add(root);
  const cube = new Mesh(new RoundedBoxGeometry(1, 1, 1, 5, 0.075), materials);
  spin.add(cube);

  // Layers moment: six panels that peel away from the faces, and the core.
  const edge = new MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.9, metalness: 0 });
  const panelGeo = new RoundedBoxGeometry(1, 1, 0.06, 3, 0.025);
  const panels = faceSlots.map((_, i) => {
    const mats = [edge, edge, edge, edge, materials[i], edge];
    const m = new Mesh(panelGeo, mats);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normals[i]);
    if (i === 5) q.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
    m.quaternion.copy(q);
    m.visible = false;
    spin.add(m);
    return m;
  });
  const coreMat = new MeshStandardMaterial({ color: new Color(core), roughness: 0.6 });
  const coreMesh = new Mesh(new SphereGeometry(0.16, 32, 16), coreMat);
  coreMesh.visible = false;
  spin.add(coreMesh);

  const shadow = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  let width = 1,
    height = 1;
  const pose: Pose = { x: 0, y: 0, scale: 300, visible: 0 };
  const look = {
    target: faceQuaternion('logo'),
    explode: 0,
    float: 1,
  };
  const current = new Quaternion().copy(look.target);
  let wobble = 0,
    clock = 0;

  function resize(w: number, h: number, ratio: number) {
    width = w;
    height = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 1 world unit = 1 CSS px on the z = 0 plane.
    camera.position.set(0, 0, h / 2 / Math.tan((camera.fov * Math.PI) / 360));
    camera.near = camera.position.z * 0.2;
    camera.far = camera.position.z * 3;
    camera.updateProjectionMatrix();
  }

  // goal: where the block should be; spinYaw: the visitor's drag on top.
  function update(dt: number, goal: Pose, spinYaw: number, k = 7) {
    clock += dt;
    pose.x = damp(pose.x, goal.x, k, dt);
    pose.y = damp(pose.y, goal.y, k, dt);
    pose.scale = damp(pose.scale, goal.scale, k, dt);
    pose.visible = damp(pose.visible, goal.visible, 8, dt);
    current.slerp(look.target, 1 - Math.exp(-6 * dt));
    const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), spinYaw);
    spin.quaternion.copy(yaw.multiply(current));
    wobble = damp(wobble, 0, 3, dt);
    const s = pose.scale * (0.6 + 0.4 * pose.visible);
    const bob = Math.sin(clock * 1.3) * 0.03 * look.float;
    root.position.set(pose.x, pose.y + bob * s, 0);
    root.scale.setScalar(s);
    root.rotation.z = Math.sin(clock * 0.9) * 0.015 * look.float + wobble;
    shadow.position.set(pose.x, pose.y - s * 0.86, -s * 0.2);
    const lift = 1 - bob * 4;
    shadow.scale.set(s * 1.6 * lift, s * 1.0 * lift, 1);
    (shadow.material as MeshBasicMaterial).opacity = pose.visible * (1 - look.explode * 0.7);
    // Explode: swap the solid block for panels pushed out along their normals.
    const e = look.explode;
    cube.visible = e < 0.002;
    coreMesh.visible = !cube.visible;
    coreMesh.scale.setScalar(0.4 + e * 0.6);
    panels.forEach((m, i) => {
      m.visible = !cube.visible;
      m.position.copy(normals[i]).multiplyScalar(0.5 - 0.03 + e * 0.42);
    });
    root.visible = pose.visible > 0.01;
    shadow.visible = root.visible;
    return (
      Math.abs(pose.x - goal.x) > 0.3 ||
      Math.abs(pose.y - goal.y) > 0.3 ||
      Math.abs(pose.scale - goal.scale) > 0.3 ||
      Math.abs(pose.visible - goal.visible) > 0.01 ||
      current.angleTo(look.target) > 0.002
    );
  }

  // Which face is towards the camera right now.
  function facing(): FaceId {
    let best = 0,
      bestDot = -2;
    const v = new Vector3();
    normals.forEach((n, i) => {
      v.copy(n).applyQuaternion(spin.quaternion);
      if (v.z > bestDot) {
        bestDot = v.z;
        best = i;
      }
    });
    return faceSlots[best];
  }
  // How much of a face the camera sees (0 = edge on or behind).
  function faceVisibility(face: FaceId) {
    const v = normals[faceSlots.indexOf(face)].clone().applyQuaternion(spin.quaternion);
    return root.visible ? Math.max(0, v.z) : 0;
  }
  // Screen points beside each panel, for the layer labels (CSS px).
  function panelPoints() {
    return panels.map((m) => {
      const v = new Vector3();
      m.getWorldPosition(v);
      v.project(camera);
      return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
    });
  }
  function corePoint() {
    const v = new Vector3();
    coreMesh.getWorldPosition(v);
    v.project(camera);
    return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
  }

  return {
    pose,
    look,
    textures,
    resize,
    update,
    facing,
    faceVisibility,
    panelPoints,
    corePoint,
    // Compile shaders off the main thread where the browser can, then upload
    // one face per frame.
    async prepare() {
      coreMesh.visible = true;
      await renderer.compileAsync(scene, camera);
      coreMesh.visible = false;
      for (const t of Object.values(textures)) {
        await nextFrame();
        renderer.initTexture(t);
      }
      await nextFrame();
    },
    nudge: (amount = 0.05) => (wobble += amount),
    setCore: (hex: string) => coreMat.color.set(hex),
    refresh: (face: FaceId) => (textures[face].needsUpdate = true),
    render: () => renderer.render(scene, camera),
    dispose() {
      renderer.dispose();
      grain.dispose();
      Object.values(textures).forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
export type BlockScene = Awaited<ReturnType<typeof createBlockScene>>;
