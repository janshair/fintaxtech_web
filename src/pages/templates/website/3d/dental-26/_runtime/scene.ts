// One molar on a plinth. Every treatment is a function of progress (0 to 1),
// so the same code can be played, scrubbed, or frozen for a still.
import {
  BufferAttribute,
  CapsuleGeometry,
  DirectionalLight,
  FrontSide,
  Group,
  HemisphereLight,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three';
import { loadStudio, loadTooth, type Part } from './load';
import { own, shared, surface } from './materials';
import { abutmentGeometry, capGeometry, postGeometry } from './implant';

export const TREATMENTS = [
  'rest',
  'check',
  'hygiene',
  'filling',
  'crown',
  'implant',
  'whitening',
  'chip',
  'aligner',
] as const;
export type Treatment = (typeof TREATMENTS)[number];
export type LayerPass = 'tooth' | 'implant';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - Math.pow(1 - t, 3);
// Slows right down as it arrives, like a cap finding its seat.
const settle = (t: number) => 1 - Math.pow(1 - t, 2.4);
// Where a check-up looks: two cusps, the groove between them and the gum line.
const CHECKED = [
  [-0.52, 1.34, 0.5],
  [0.2, 1.16, 0.3],
  [0.62, 0.72, 0.72],
  [-0.3, 0.3, 0.93],
];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// How far each layer lifts when the tooth comes apart.
// The tooth comes forward out of the jaw first, so nothing has to shrink to fit.
export const LIFT: Record<string, [number, number, number]> = {
  enamel: [2.5, 4.9, 1.9],
  dentine: [2.5, 3.2, 1.9],
  pulp: [2.5, 2.05, 1.9],
  root: [2.5, -0.1, 1.9],
  gum: [-0.9, 1.15, 0],
  bone: [-0.9, 0, 0],
};
export const IMPLANT_LIFT: Record<string, [number, number, number]> = {
  crown: [2.4, 2.75, 1.6],
  abutment: [2.4, 1.15, 1.6],
  post: [2.4, -0.1, 1.6],
  gum: [-0.9, 1.15, 0],
  bone: [-0.9, 0, 0],
};
const CAVITY = { at: [-0.34, 1.3, -0.22], r: [0.15, 0.16, 0.13], out: [0.05, 0.13, 0.07] };
const CHIP = { at: [-0.64, 1.74, 0.64], r: [0.62, 0.58, 0.6], out: [-0.05, 0.16, 0.13] };
const FLOOR = -2.15;
// Direction of the light and its warmth. Times of day move it, like a window.
export const SUN = [-4.6, 6.8, 7.4, 0.25];

export async function createToothScene(
  canvas: HTMLCanvasElement,
  options: { assets: string; phone: boolean; accent: string },
) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const [geometry, studio] = await Promise.all([
    loadTooth(options.assets + 'tooth.bin'),
    loadStudio(options.assets + 'light.webp'),
  ]);
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(studio).texture;
  scene.environmentRotation.y = 2.5;
  scene.environmentIntensity = 0.8;
  pmrem.dispose();
  studio.dispose();

  const camera = new PerspectiveCamera(24, 1, 0.5, 80);
  const sun = new DirectionalLight('#fff7ec', 2.35);
  sun.position.set(-4.6, 6.8, 7.4);
  sun.castShadow = true;
  const map = options.phone ? 768 : 1024;
  sun.shadow.mapSize.set(map, map);
  sun.shadow.radius = 7;
  sun.shadow.blurSamples = 20;
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, {
    left: -4.5,
    right: 4.5,
    top: 7,
    bottom: -4.5,
    near: 1,
    far: 26,
  });
  const rim = new DirectionalLight('#dfe9ff', 1.5);
  rim.position.set(5, 3.2, -5);
  // Light bounced up from the pale ground keeps the undersides warm, not grey.
  const bounce = new HemisphereLight('#ffffff', '#ffeedd', 0.62);
  scene.add(sun, rim, bounce);

  // ---- Surfaces ----------------------------------------------------------------------
  const porcelain = { rough: 0.24, coat: 1, coatRough: 0.06 };
  const enamelLook = {
    ...porcelain,
    colour: '#fbf5ea',
    deep: '#f9ecd8',
    tip: '#eef3fa',
    through: 0.8,
    glow: '#fff0e2',
  };
  const m = {
    enamel: surface(enamelLook),
    patch: surface({ ...enamelLook, colour: '#f8f0e2', rough: 0.3 }),
    crown: surface({
      ...enamelLook,
      colour: '#faf5ec',
      deep: '#f3e6d2',
      tip: '#f1f5fa',
      rough: 0.18,
    }),
    dentine: surface({
      colour: '#f5e2c0',
      deep: '#e6c391',
      rough: 0.62,
      through: 0.34,
      glow: '#ffd5a3',
    }),
    root: surface({
      colour: '#f2dbb4',
      deep: '#dcb684',
      rough: 0.58,
      through: 0.26,
      glow: '#ffc791',
      relief: 0.02,
    }),
    pulp: surface({
      colour: '#ef9e90',
      deep: '#dd7c70',
      rough: 0.36,
      coat: 0.5,
      coatRough: 0.25,
      through: 0.5,
      glow: '#ff9a86',
    }),
    gum: surface({
      colour: '#efb5aa',
      deep: '#d98d84',
      rough: 0.42,
      coat: 0.35,
      coatRough: 0.32,
      through: 0.34,
      glow: '#ff9c8c',
      relief: 0.018,
    }),
    bone: surface({
      colour: '#f7f0e2',
      deep: '#dcc6a4',
      rough: 0.72,
      through: 0.14,
      glow: '#ffdcb0',
      pores: true,
    }),
    scoop: surface({
      colour: '#d6b184',
      deep: '#bd9260',
      rough: 0.7,
      through: 0.1,
      glow: '#d99a5a',
    }),
    fracture: surface({
      colour: '#f2dfbf',
      deep: '#dcb988',
      rough: 0.55,
      through: 0.25,
      glow: '#ffd7a4',
    }),
  };
  const metal = new MeshStandardMaterial({
    color: '#dcdfe3',
    metalness: 1,
    roughness: 0.4,
    envMapIntensity: 2.6,
  });
  const darkMetal = new MeshStandardMaterial({
    color: '#d2d6dc',
    metalness: 1,
    roughness: 0.34,
    envMapIntensity: 2.5,
  });
  const clear = new MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.06,
    side: FrontSide,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.2,
  });
  // More solid at glancing angles, the way thin clear plastic looks.
  clear.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float skim = 1. - saturate(dot(normal, normalize(vViewPosition)));
       diffuseColor.a = opacity * (.35 + 2.9 * pow(skim, 2.2)) + .5 * smoothstep(.5, 1.6, max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b));
       outgoingLight = mix(outgoingLight, vec3(.86,.92,1.), .35);
       #include <opaque_fragment>`,
    );
  };

  // ---- The model ------------------------------------------------------------------------
  const model = new Group();
  const body = new Group();
  model.add(body);
  scene.add(model);
  const add = (
    g: BufferGeometry,
    material: MeshPhysicalMaterial | MeshStandardMaterial,
    parent: Object3D = body,
  ) => {
    const mesh = new Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = material !== clear;
    if (material === m.patch) mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  };
  const meshes = {
    bone: add(geometry.bone, m.bone),
    boneHealed: add(geometry.boneHealed, m.bone),
    gum: add(geometry.gum, m.gum),
    gumHealed: add(geometry.gumHealed, m.gum),
    root: add(geometry.root, m.root),
    pulp: add(geometry.pulp, m.pulp),
    dentine: add(geometry.dentine, m.dentine),
    enamel: add(geometry.enamel, m.enamel),
    scoop: add(geometry.cavity, m.scoop),
    fracture: add(geometry.chip, m.fracture),
    patch: add(geometry.enamel, m.patch),
    crown: add(geometry.enamel, m.crown),
    aligner: add(geometry.aligner, clear),
  };
  meshes.aligner.renderOrder = 5;
  const post = new Group();
  add(postGeometry(options.phone ? 48 : 72, options.phone ? 150 : 220), metal, post);
  add(capGeometry(), metal, post);
  body.add(post);
  const abutment = add(abutmentGeometry(), darkMetal);

  // Plaque: fine specks along the gum line, kept tidy.
  const specks = new InstancedMesh(
    new SphereGeometry(1, 10, 8),
    new MeshStandardMaterial({ color: '#e6d5a2', roughness: 0.9 }),
    150,
  );
  specks.castShadow = true;
  specks.receiveShadow = true;
  body.add(specks);
  const spots: { at: Vector3; n: Vector3; size: number; turn: number }[] = [];
  {
    const p = geometry.enamel.attributes.position as BufferAttribute,
      n = geometry.enamel.attributes.normal as BufferAttribute;
    let seed = 11;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    for (let guard = 0; spots.length < 150 && guard < 60000; guard++) {
      const i = Math.floor(random() * p.count);
      const at = new Vector3().fromBufferAttribute(p, i),
        normal = new Vector3().fromBufferAttribute(n, i);
      if (normal.x * at.x + normal.z * at.z < 0.3 || at.y < 0.06) continue;
      if (random() > Math.exp(-Math.max(0, at.y - 0.12) * 6.5)) continue;
      if (spots.some((s) => s.at.distanceTo(at) < 0.045)) continue;
      spots.push({
        at,
        n: normal,
        size: 0.014 + 0.026 * random() ** 1.6,
        turn: Math.atan2(at.z, at.x),
      });
    }
    specks.count = spots.length;
  }
  // The check-up's points, moved onto the nearest bit of enamel.
  const checked = CHECKED.map((to) => {
    const p = geometry.enamel.attributes.position as BufferAttribute;
    const want = new Vector3().fromArray(to),
      at = new Vector3(),
      best = new Vector3();
    let near = Infinity;
    for (let i = 0; i < p.count; i++) {
      const d = at.fromBufferAttribute(p, i).distanceToSquared(want);
      if (d < near) ((near = d), best.copy(at));
    }
    return best;
  });
  const dummy = new Object3D();
  function plaque(amount: number, swept: number) {
    specks.visible = amount > 0;
    if (!amount) return;
    spots.forEach((s, i) => {
      const order = ((s.turn + Math.PI * 1.5) % (Math.PI * 2)) / (Math.PI * 2);
      const k = amount * (1 - ease(clamp((swept * 1.25 - order) / 0.16)));
      dummy.position.copy(s.at).addScaledVector(s.n, s.size * 0.1 * k);
      dummy.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), s.n);
      dummy.scale.set(s.size * k * 1.25 + 1e-5, s.size * k + 1e-5, s.size * k * 0.5 + 1e-5);
      dummy.updateMatrix();
      specks.setMatrixAt(i, dummy.matrix);
    });
    specks.instanceMatrix.needsUpdate = true;
  }

  // Shade guide: five small porcelain tabs on a slim bar.
  const guide = new Group();
  const shades = ['#eeddbd', '#f1e3c8', '#f4e9d4', '#f6eedf', '#f8f3e9'];
  const tabShape = new CapsuleGeometry(0.19, 0.3, 10, 24);
  tabShape.scale(1, 1, 0.42);
  tabShape.setAttribute(
    'bake',
    new BufferAttribute(new Uint8Array(tabShape.attributes.position.count * 2).fill(230), 2, true),
  );
  const tabs = shades.map((colour, i) => {
    const tab = new Group();
    const look = new MeshPhysicalMaterial({
      color: colour,
      roughness: 0.26,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const face = add(tabShape, look, tab);
    face.position.y = 0.3;
    const stem = add(new CapsuleGeometry(0.022, 0.3, 4, 10), metal, tab);
    stem.position.y = -0.1;
    tab.position.x = (i - 2) * 0.47;
    guide.add(tab);
    return tab;
  });
  const bar = add(new CapsuleGeometry(0.05, 2.1, 6, 16), metal, guide);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = -0.3;
  // A slim stand holds the bar up from the floor.
  const rod = add(new CapsuleGeometry(0.04, 2.25, 6, 12), metal, guide);
  rod.position.set(-0.5, -1.45, 0);
  const foot = add(new SphereGeometry(0.2, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), metal, guide);
  foot.scale.y = 0.3;
  foot.position.set(-0.5, -2.65, 0);
  model.add(guide);

  // Plinth
  const plinth = new Group();
  const disc = (r: number, h: number, bevel: number) => {
    const pts = [new Vector2(0, h)];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      pts.push(new Vector2(r - bevel + Math.sin(a) * bevel, h - bevel + Math.cos(a) * bevel));
    }
    pts.push(new Vector2(r, 0), new Vector2(0, 0));
    return new LatheGeometry(pts.reverse(), 96);
  };
  const stone = new MeshPhysicalMaterial({
    color: '#f3efe8',
    roughness: 0.5,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  });
  const band = new MeshPhysicalMaterial({
    color: options.accent,
    roughness: 0.7,
    emissive: options.accent,
    emissiveIntensity: 0.35,
  });
  add(disc(2.3, 0.34, 0.05), stone, plinth).position.y = FLOOR - 0.34;
  add(disc(2.312, 0.09, 0.015), band, plinth).position.y = FLOOR - 0.345;
  const ground = new Mesh(
    disc(9, 0.01, 0.001),
    new ShadowMaterial({ color: '#1c2350', opacity: 0.16 }),
  );
  ground.position.y = FLOOR - 0.35;
  ground.receiveShadow = true;
  plinth.add(ground);
  model.add(plinth);

  // ---- State ------------------------------------------------------------------------------
  const view = {
    yaw: -0.42,
    pitch: 0.3,
    distance: 17,
    x: 0,
    y: -0.4,
    z: 0,
    offsetX: 0,
    offsetY: 0,
  };
  const state = {
    treatment: 'rest' as Treatment,
    t: 1,
    spin: 0,
    pass: '' as LayerPass | '',
    explode: 0,
    active: -1,
    lit: null as number[] | null, // highlight per layer while it changes over
    polish: 1, // the gentle polish while scrolling the hero, and after booking
    specks: 0, // how much there is to polish away
    size: 1, // a child's tooth is smaller
    sun: [...SUN] as number[], // where the light comes from, and how warm it is
    plinth: true,
  };
  const wipe = (material: MeshPhysicalMaterial, y: number, keep: 1 | -1) =>
    own(material).uCut.value.set(y, keep);
  const hole = (area: { at: number[]; r: number[]; out: number[] } | null, rise: number) => {
    const e = own(m.enamel),
      p = own(m.patch);
    meshes.patch.visible = !!area && rise > 0;
    if (!area) return e.uHole.value.set(0, 0, 0, 0);
    for (const u of [e, p]) u.uHoleSize.value.fromArray(area.r);
    e.uHole.value.set(area.at[0], area.at[1], area.at[2], rise >= 1 ? 0 : 1);
    p.uHole.value.set(area.at[0], area.at[1], area.at[2], -1);
    p.uSink.value.fromArray(area.out).multiplyScalar(1 - rise);
    if (rise >= 1) meshes.patch.visible = false;
  };

  function pose() {
    const { treatment, t } = state;
    const show = (names: (keyof typeof meshes)[]) => {
      for (const k of Object.keys(meshes) as (keyof typeof meshes)[])
        meshes[k].visible = names.includes(k);
    };
    for (const k of Object.keys(meshes) as (keyof typeof meshes)[]) meshes[k].position.set(0, 0, 0);
    for (const k of Object.keys(m) as (keyof typeof m)[]) {
      wipe(m[k], 9, 1);
      own(m[k]).uLit.value = 0;
    }
    own(m.enamel).uShade.value = 0;
    post.visible = abutment.visible = guide.visible = false;
    post.position.set(0, 0, 0);
    abutment.position.set(0, 0, 0);
    post.rotation.y = 0;
    metal.emissive.setScalar(0);
    darkMetal.emissive.setScalar(0);
    shared.uSpots.value.forEach((s) => (s.w = 0));
    shared.uScan.value.set(0, 0);
    shared.uSwirl.value.set(0, 0.4, 0.5, 0);
    hole(null, 0);
    plaque(0, 0);
    plinth.visible = state.plinth;
    if (state.pass) return layers();
    show(['bone', 'gum', 'root', 'enamel']);
    if (state.polish < 1) {
      plaque(state.specks, state.polish);
      const s = state.polish;
      shared.uSwirl.value.set(
        Math.PI * 0.5 + s * 1.25 * Math.PI * 2,
        0.3,
        0.55,
        0.6 * Math.sin(s * Math.PI),
      );
    }
    if (treatment === 'check') {
      const pass = t < 0.6 ? ease(t / 0.6) : 1 - ease(part(t, 0.6, 1)) * 0.9;
      shared.uScan.value.set(mix(1.6, -0.1, pass), Math.sin(clamp(t) * Math.PI) ** 0.5);
      // Each point lights as the line passes it, then settles one after another.
      checked.forEach((at, i) => {
        const on =
          ease(part(t, 0.16 + i * 0.1, 0.28 + i * 0.1)) *
          (1 - ease(part(t, 0.7 + i * 0.05, 0.84 + i * 0.05)));
        shared.uSpots.value[i].set(at.x, at.y, at.z, on);
      });
    }
    if (treatment === 'hygiene') {
      plaque(1, part(t, 0.12, 0.9));
      const s = part(t, 0.12, 0.9);
      shared.uSwirl.value.set(
        Math.PI * 0.5 + s * 1.25 * Math.PI * 2,
        0.3,
        0.6,
        0.75 * Math.sin(s * Math.PI) ** 0.6,
      );
    }
    if (treatment === 'filling' || treatment === 'chip') {
      const area = treatment === 'filling' ? CAVITY : CHIP;
      const rise = ease(part(t, 0.25, 0.8));
      hole(area, rise);
      meshes[treatment === 'filling' ? 'scoop' : 'fracture'].visible = rise < 1;
      shared.uSwirl.value.set(
        mix(-1, 5, part(t, 0.72, 1)),
        1,
        0.5,
        0.5 * Math.sin(part(t, 0.72, 1) * Math.PI),
      );
    }
    if (treatment === 'crown') {
      meshes.dentine.visible = meshes.crown.visible = true;
      meshes.enamel.visible = t < 0.24;
      wipe(m.enamel, mix(1.7, -0.2, ease(part(t, 0, 0.24))), 1);
      const drop = part(t, 0.26, 0.88);
      meshes.crown.position.y = t < 0.1 ? 9 : mix(2.5, 0, settle(ease(drop)));
      meshes.crown.visible = t > 0.16;
      wipe(m.crown, mix(-0.3, 1.8, ease(part(t, 0.16, 0.34))), 1);
      if (t > 0.34) wipe(m.crown, 9, 1);
      shared.uSwirl.value.set(
        mix(-1, 5, part(t, 0.84, 1)),
        0.6,
        0.5,
        0.45 * Math.sin(part(t, 0.84, 1) * Math.PI),
      );
    }
    if (treatment === 'implant') {
      const gone = ease(part(t, 0, 0.26));
      const healed = t >= 0.26;
      for (const k of ['enamel', 'root'] as const) meshes[k].visible = !healed;
      meshes.dentine.visible = false;
      for (const k of ['enamel', 'root'] as const) wipe(m[k], mix(1.7, -2.3, gone), 1);
      meshes.bone.visible = meshes.gum.visible = !healed;
      meshes.boneHealed.visible = meshes.gumHealed.visible = healed;
      const p = part(t, 0.28, 0.58),
        a = part(t, 0.56, 0.74),
        c = part(t, 0.72, 0.96);
      post.visible = p > 0;
      post.position.y = mix(3.1, 0, ease(p));
      post.rotation.y = -(1 - ease(p)) * 9;
      abutment.visible = a > 0;
      abutment.position.y = mix(2.4, 0, settle(ease(a)));
      meshes.crown.visible = c > 0;
      meshes.crown.position.y = mix(2.3, 0, settle(ease(c)));
    }
    if (treatment === 'whitening') {
      const s = part(t, 0.15, 0.9) * 3;
      const k = s >= 3 ? 1 : (Math.floor(s) + ease(clamp((s % 1) * 2.2))) / 3;
      own(m.enamel).uShade.value = mix(0.62, 0.12, k);
      guide.visible = true;
      guide.position.set(2.36, 0.5, 1.0);
      tabs.forEach((tab, i) => (tab.position.y = 0.2 * Math.max(0, 1 - Math.abs(i - (1 + k * 2)))));
    }
    if (treatment === 'aligner') {
      meshes.aligner.visible = true;
      meshes.aligner.position.y = mix(2.1, 0, settle(ease(part(t, 0.08, 0.85))));
      shared.uSwirl.value.set(
        mix(-1, 5, part(t, 0.8, 1)),
        0.6,
        0.5,
        0.35 * Math.sin(part(t, 0.8, 1) * Math.PI),
      );
    }
  }
  function layers() {
    const k = state.explode;
    const lit = (i: number) =>
      state.lit?.[i] ?? (state.active < 0 ? 0 : state.active === i ? 1 : -1);
    for (const name of Object.keys(meshes) as (keyof typeof meshes)[]) meshes[name].visible = false;
    if (state.pass === 'tooth') {
      const names = ['enamel', 'dentine', 'pulp', 'root', 'gum', 'bone'] as const;
      names.forEach((name, i) => {
        meshes[name].visible = true;
        meshes[name].position.fromArray(LIFT[name]).multiplyScalar(k);
        own(m[name]).uLit.value = lit(i);
      });
    } else {
      for (const name of ['boneHealed', 'gumHealed', 'crown'] as const) meshes[name].visible = true;
      post.visible = abutment.visible = true;
      const move = (o: Object3D, name: string) =>
        o.position.fromArray(IMPLANT_LIFT[name]).multiplyScalar(k);
      move(meshes.crown, 'crown');
      move(abutment, 'abutment');
      move(post, 'post');
      move(meshes.gumHealed, 'gum');
      move(meshes.boneHealed, 'bone');
      own(m.crown).uLit.value = lit(0);
      darkMetal.emissive.setScalar(Math.max(0, lit(1)) * 0.16);
      metal.emissive.setScalar(Math.max(0, lit(2)) * 0.16);
      own(m.bone).uLit.value = lit(3);
      own(m.gum).uLit.value = Math.min(0, lit(3) < 0 ? lit(3) : lit(3) * -1);
    }
  }

  const toSun = new Vector3();
  const look = new Vector3();
  function render() {
    pose();
    model.rotation.y = state.spin;
    body.scale.setScalar(state.size);
    body.position.y = FLOOR * (1 - state.size);
    const [sx, sy, sz, warm] = state.sun;
    sun.position.set(sx, sy, sz);
    sun.color.setRGB(1, 1 - warm * 0.13, 1 - warm * 0.36);
    look.set(view.x, view.y, view.z);
    const flat = Math.cos(view.pitch) * view.distance;
    camera.position.set(
      look.x + Math.sin(view.yaw) * flat,
      look.y + Math.sin(view.pitch) * view.distance,
      look.z + Math.cos(view.yaw) * flat,
    );
    camera.lookAt(look);
    const { width, height } = canvas;
    camera.setViewOffset(
      width,
      height,
      -view.offsetX * width,
      view.offsetY * height,
      width,
      height,
    );
    camera.updateMatrixWorld();
    shared.uSun.value
      .copy(toSun.copy(sun.position).normalize())
      .transformDirection(camera.matrixWorldInverse);
    renderer.render(scene, camera);
  }
  // Where a point on a part lands on screen, as shares of the canvas.
  const probe = new Vector3();
  function project(x: number, y: number, z: number) {
    probe.set(x, y, z).applyMatrix4(model.matrixWorld).project(camera);
    return { x: (probe.x + 1) / 2, y: (1 - probe.y) / 2 };
  }
  function size(width: number, height: number, ratio: number) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  // Everything that will ever show is compiled before the first frame, so no
  // treatment stutters the first time it plays.
  async function prepare() {
    pose();
    const all = [...Object.values(meshes), post, abutment, guide, specks, plinth];
    const was = all.map((o) => o.visible);
    all.forEach((o) => (o.visible = true));
    await renderer.compileAsync(scene, camera);
    all.forEach((o, i) => (o.visible = was[i]));
  }
  return {
    prepare,
    LIFT,
    IMPLANT_LIFT,
    vector: new Vector2(),
    renderer,
    scene,
    camera,
    view,
    state,
    render,
    size,
    project,
    sun,
    rim,
    materials: m,
    out,
    part: (name: Part) => geometry[name],
    accent: (colour: string) => {
      band.color.set(colour);
      band.emissive.set(colour);
    },
    dispose: () => renderer.dispose(),
  };
}
export type ToothScene = Awaited<ReturnType<typeof createToothScene>>;
