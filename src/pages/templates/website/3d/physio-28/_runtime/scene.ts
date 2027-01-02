// One joint on a stand. Everything it can do is a plain value in `state`, so any
// moment can be played, scrubbed or frozen for a still.
import {
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three';
import type { Tone } from './bands';
import { JOINTS, type JointId, type Layer } from './joints';
import { loadJoint, loadStudio } from './load';
import { ceramic, elastic, wood, type Own } from './materials';
import { createDisc } from './discs';
import { createStrip } from './strips';

export const TONES: Record<Tone, [string, string]> = {
  coral: ['#ee5a45', '#f7d8ca'],
  teal: ['#12877f', '#cfe3dc'],
  plum: ['#8a4a7c', '#8a4a7c'],
  tendon: ['#f5d3c4', '#f7d8ca'],
};
const rad = Math.PI / 180;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);

export async function createJointScene(
  canvas: HTMLCanvasElement,
  options: { assets: string; phone: boolean; font: string; stand: string; letters: string; accent?: string },
) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const tones = { ...TONES, coral: [options.accent ?? TONES.coral[0], TONES.coral[1]] as [string, string] };
  const scene = new Scene();
  const studio = await loadStudio(options.assets + 'light.webp');
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(studio).texture;
  scene.environmentIntensity = 0.6;
  scene.environmentRotation.y = 2.2;
  pmrem.dispose();
  studio.dispose();
  const camera = new PerspectiveCamera(20, 1, 10, 300);
  const sun = new DirectionalLight('#fff3e4', 2.35);
  sun.position.set(-22, 34, 30);
  sun.castShadow = true;
  const map = options.phone ? 1024 : 2048;
  sun.shadow.mapSize.set(map, map);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.2;
  sun.shadow.bias = -0.0012;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 22, bottom: -20, near: 1, far: 110 });
  const rim = new DirectionalLight('#e6ecff', 1.1);
  rim.position.set(26, 14, -24);
  scene.add(sun, rim, new HemisphereLight('#ffffff', '#f0dfe0', 0.55));

  // ---- The stand -----------------------------------------------------------------------
  const stand = new Group();
  const R = 6.3,
    H = 1.9,
    soft = 0.34;
  const profile = [new Vector2(0, -H)];
  profile.push(new Vector2(R - 0.12, -H), new Vector2(R, -H + 0.12));
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 0.5;
    profile.push(new Vector2(R - soft + soft * Math.cos(a), -soft + soft * Math.sin(a)));
  }
  profile.push(new Vector2(0, 0));
  const lacquer = new MeshStandardMaterial({ color: options.stand, roughness: 0.6, envMapIntensity: 0.55 });
  const block = new Mesh(new LatheGeometry(profile, 128), lacquer);
  block.castShadow = block.receiveShadow = true;
  stand.add(block);
  // The clinic's name, set round the front edge.
  const words = document.createElement('canvas');
  const label = new CanvasTexture(words);
  label.colorSpace = SRGBColorSpace;
  label.anisotropy = 8;
  const ARC = 2.1;
  const plate = new Mesh(
    new CylinderGeometry(R + 0.012, R + 0.012, 1.3, 90, 1, true, -ARC / 2, ARC),
    new MeshBasicMaterial({ map: label, transparent: true, depthWrite: false, toneMapped: false }),
  );
  plate.position.y = -H / 2 - 0.12;
  stand.add(plate);
  function name(text: string) {
    words.width = 2048;
    words.height = Math.round((2048 * 1.3) / (ARC * R));
    const c = words.getContext('2d')!;
    c.clearRect(0, 0, words.width, words.height);
    c.fillStyle = options.letters;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = words.height * 0.72;
    c.font = `800 ${size}px ${options.font}`;
    const wide = c.measureText(text).width;
    if (wide > words.width * 0.94) size *= (words.width * 0.94) / wide;
    c.font = `800 ${size}px ${options.font}`;
    c.fillText(text, words.width / 2, words.height * 0.54);
    label.needsUpdate = true;
  }
  // Soft contact shadow on the page beneath.
  const ground = new Mesh(
    new PlaneGeometry(40, 40),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; void main(){ vec2 q = v - vec2(1.1, .7); float d = length(q) - ${R.toFixed(2)};
        float a = .42 * exp(-max(0., length(v) - ${(R - 0.15).toFixed(2)}) * 1.5) + .2 * exp(-max(0., d) * .42);
        gl_FragColor = vec4(.2, .07, .15, a * smoothstep(13., 7., length(q))); }`,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -H + 0.005;
  stand.add(ground);
  const pins = new Group();
  const steel = new MeshStandardMaterial({ color: '#d9d2cc', metalness: 1, roughness: 0.28, envMapIntensity: 1.6 });
  scene.add(stand);

  // ---- The joint -----------------------------------------------------------------------
  const spin = new Group();
  const turn = new Group(); // the joint itself, set over the middle of the stand
  const base = new Group(); // the top of the stand is always at 0
  scene.add(base);
  base.add(spin);
  spin.add(turn);
  turn.add(pins);
  type Piece = { mesh: Mesh; layer: Layer; own: Own; frame?: string; lift: Vector3; strip?: ReturnType<typeof createStrip>; disc?: { between: [string, string]; set: ReturnType<typeof createDisc>['set'] } };
  let pieces: Record<string, Piece> = {};
  let joint = JOINTS.knee!;
  let loaded: JointId | '' = '';
  const fetchJoint = (id: JointId) => loadJoint(options.assets + id + '.bin');
  const show = async (id: JointId) => put(id, await fetchJoint(id));
  function put(id: JointId, { bones, bands }: Awaited<ReturnType<typeof loadJoint>>) {
    clear();
    joint = JOINTS[id];
    loaded = id;
    const add = (key: string, mesh: Mesh, layer: Layer, frame?: string): Piece => {
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.name = key;
      turn.add(mesh);
      const own = (mesh.material as Material).userData.own as Own;
      return (pieces[key] = { mesh, layer, own, frame, lift: new Vector3(...(joint.apart[key] ?? [0, 0, 0])) });
    };
    for (const [key, b] of Object.entries(joint.bones)) {
      const material =
        b.look === 'wood'
          ? wood(b.seed ?? [0, 0, 0], b.lean ?? [0, 0])
          : b.look === 'cartilage'
            ? ceramic('#fbfaf7', '#cfc4cf')
            : ceramic('#b994c4', '#6d4470', 0.36, 0.5);
      add(key, new Mesh(bones[b.mesh ?? key], material), b.layer, b.frame);
    }
    joint.discs?.forEach((pair, i) => {
      const disc = createDisc();
      const mesh = new Mesh(disc.geometry, ceramic('#b994c4', '#6d4470', 0.42, 0.35));
      mesh.frustumCulled = false;
      const p = add('disc' + (i + 1), mesh, 'discs');
      p.disc = { between: pair, set: disc.set };
      // Halfway between its two bones when the layers come apart.
      p.lift.set(0, 1.5 * i + 0.75, 0);
    });
    for (const spec of joint.bands) {
      const strip = createStrip(spec, bands[spec.id], options.phone ? 36 : 52);
      const [colour, pale] = tones[spec.tone];
      const mesh = new Mesh(strip.geometry, elastic(colour, pale, spec.tendon));
      mesh.frustumCulled = false;
      add(spec.id, mesh, spec.layer).strip = strip;
    }
    for (const p of joint.pins) {
      const long = p.at[1] - joint.stand + 0.5;
      const pin = new Mesh(new CylinderGeometry(p.r, p.r, long, 32), steel);
      pin.position.set(p.at[0], p.at[1] + 0.3 - long / 2, p.at[2]);
      pin.castShadow = pin.receiveShadow = true;
      const foot = new Mesh(new CylinderGeometry(p.r * 1.9, p.r * 2.1, 0.16, 40), steel);
      foot.position.set(p.at[0], joint.stand + 0.08, p.at[2]);
      foot.castShadow = foot.receiveShadow = true;
      pins.add(pin, foot);
    }
    const [cx, , cz] = joint.centre ?? [0, 0, 0];
    turn.position.set(-cx, -joint.stand, -cz);
  }
  function clear() {
    for (const p of Object.values(pieces)) {
      turn.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as Material).dispose();
    }
    for (const p of [...pins.children] as Mesh[]) {
      pins.remove(p);
      p.geometry.dispose();
    }
    pieces = {};
    loaded = '';
  }

  const state = {
    bend: 0, // 0 to 1 through the joint's range
    apart: 0, // 0 together, 1 all layers separated
    lit: [] as string[], // the pieces being talked about
    turn: 0, // degrees away from its best side
    fold: 0, // 1 folded right down into its stand
    disc: 1, // how large the stand is
  };
  // The box that has to fit, in centimetres, measured from the top of the stand.
  const view = { w: 27, h: 30, x: 0, y: 11.2, tilt: 8 };
  const DISTANCE = 110;
  const right = new Vector3(),
    up = new Vector3();
  let wide = 1,
    tall = 1;
  // Returns true while a highlight is still fading.
  function render(dt = 1) {
    const { range, frames, face } = joint;
    const fr = frames(range[0] + (range[1] - range[0]) * clamp(state.bend));
    const folded = ease(clamp(state.fold));
    spin.rotation.y = (face + state.turn + folded * 150) * rad;
    spin.scale.setScalar(Math.max(0.0001, 1 - folded));
    spin.visible = folded < 0.999;
    stand.scale.setScalar(state.disc);
    const k = ease(clamp(state.apart)),
      step = 1 - Math.exp(-dt * 11);
    let fading = false;
    for (const [key, p] of Object.entries(pieces)) {
      if (p.frame) {
        const f = fr[p.frame];
        p.mesh.position.set(...f.at);
        p.mesh.rotation.set(...f.turn);
      } else p.mesh.position.set(0, 0, 0);
      p.mesh.position.addScaledVector(p.lift, k);
      p.strip?.set(clamp(state.bend));
      if (p.disc) p.disc.set(fr[p.disc.between[0]], fr[p.disc.between[1]]);
      const on = state.lit.includes(key) || state.lit.includes(p.layer);
      for (const [u, to] of [
        [p.own.uLit, on ? 1 : 0],
        [p.own.uDim, state.lit.length && !on ? 1 : 0],
      ] as const) {
        u.value += (to - u.value) * step;
        if (Math.abs(to - u.value) < 0.004) u.value = to;
        else fading = true;
      }
    }
    const height = Math.max(view.h, view.w / camera.aspect);
    const t = view.tilt * rad;
    camera.fov = (2 * Math.atan(height / 2 / DISTANCE)) / rad;
    camera.position.set(0, Math.sin(t) * DISTANCE, Math.cos(t) * DISTANCE);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    camera.position.addScaledVector(right, view.x).addScaledVector(up, view.y);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return fading;
  }
  function size(w: number, h: number, ratio: number) {
    if (w !== wide || h !== tall || renderer.getPixelRatio() !== ratio) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    }
    wide = w;
    tall = h;
    camera.aspect = w / h;
  }
  // Where a point of one piece is drawn, in pixels from the top left of the canvas.
  const spot = new Vector3();
  function point(key: string, [x, y, z]: readonly number[]) {
    spot.set(x, y, z);
    pieces[key].mesh.updateWorldMatrix(true, false);
    pieces[key].mesh.localToWorld(spot).project(camera);
    return { x: ((spot.x + 1) / 2) * wide, y: ((1 - spot.y) / 2) * tall };
  }
  // The curve the name sits on, for putting real text there in the still pictures.
  function plateLine() {
    const at = (a: number, y: number) => {
      spot.set(Math.sin(a) * R, y, Math.cos(a) * R);
      stand.localToWorld(spot).project(camera);
      return [((spot.x + 1) / 2) * wide, ((1 - spot.y) / 2) * tall];
    };
    stand.updateWorldMatrix(true, false);
    const low = -H / 2 - 0.12 - 0.34;
    return { line: [at(-0.98, low), at(0, low), at(0.98, low)], size: (at(0, low)[1] - at(0, low + 1.3 * 0.72)[1]) };
  }
  // The piece under a tap, given in the same pixels.
  const ray = new Raycaster();
  function pick(x: number, y: number) {
    ray.setFromCamera(new Vector2((x / wide) * 2 - 1, 1 - (y / tall) * 2), camera);
    for (const p of Object.values(pieces)) if (p.strip || p.disc) p.mesh.geometry.computeBoundingSphere();
    const [hit] = ray.intersectObjects(
      Object.values(pieces).map((p) => p.mesh),
      false,
    );
    return hit ? hit.object.name : '';
  }
  // Shaders are built before the first frame, without holding up the page.
  const prepare = () => renderer.compileAsync(scene, camera);
  function dispose() {
    clear();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { state, view, show, put, fetchJoint, name, size, render, point, pick, plate: plateLine, prepare, dispose, renderer, loaded: () => loaded, joint: () => joint };
}
export type JointScene = Awaited<ReturnType<typeof createJointScene>>;
