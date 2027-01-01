// One pair of glasses on a display block. Everything the glasses can do is a
// plain value in `state`, so any moment can be played, scrubbed or frozen.
import {
  BufferAttribute,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import { drawLetters, type Letters } from './letters';
import { fitLines } from './lines.js';
import { TINTS, type Tint } from './tints';
import { loadStudio, patternBlock } from './load';
import {
  acetate,
  acetateUniforms,
  block,
  clearPad,
  contacts,
  film,
  groundShadow,
  lensShine,
  lensTint,
  lensUniforms,
  lensView,
  lettersMaterial,
  metal,
  METALS,
  setAcetate,
  shared,
  type Acetate,
  type Metal,
} from './materials';
import {
  acetateTemple,
  hinge,
  metalTemple,
  padCore,
  padGeometry,
  rivet,
  slabGeometry,
  templeSleeve,
  TIP,
} from './parts';
import {
  buildShape,
  faces,
  HALF,
  HINGE_X,
  morph,
  N,
  shell,
  wrapZ,
  type Built,
  type Shape,
} from './shapes';

export type Finish = Acetate | Metal;
const isMetal = (f: Finish): f is Metal => f in METALS;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const HINGE_Z = -0.79;
export const SLAB = { w: 15.6, d: 16, h: 1.1 };

// Folding, the way hands do it: the left temple first, then the right on top.
// `f` runs from 0, open, to 1, folded. Returns the right and the left temple.
export const foldBoth = (f: number): [number, number] => [
  ease(clamp(f * 1.7 - 0.7)),
  ease(clamp(f * 1.7)),
];
// How far each part moves when the glasses come apart.
export const APART = {
  coats: [13.6, 11.1, 8.6],
  lens: 5.8,
  front: 1.8,
  pads: 1.1,
  hinge: -2.6,
  temple: -4.2,
};

export async function createGlasses(
  canvas: HTMLCanvasElement,
  options: { assets: string; phone: boolean; font: string; accent: string },
) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0, 0);
  const scene = new Scene();
  const studio = await loadStudio(options.assets + 'light.webp');
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(studio).texture;
  pmrem.dispose();
  shared.uStudio.value = studio;
  shared.uPattern.value = patternBlock(options.phone ? 48 : 64);
  const turnStudio = (a: number) => {
    scene.environmentRotation.y = a;
    shared.uTurn.value = a;
  };
  turnStudio(0.72);
  scene.environmentIntensity = 0.9;

  const camera = new PerspectiveCamera(20, 1, 10, 200);
  const sun = new DirectionalLight('#fff3e2', 2.1);
  sun.position.set(-9, 17, 11);
  sun.castShadow = true;
  const map = options.phone ? 1024 : 2048;
  sun.shadow.mapSize.set(map, map);
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.03;
  sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 13,
    bottom: -13,
    near: 1,
    far: 50,
  });
  scene.add(sun, new HemisphereLight('#ffffff', '#f3e2cc', 0.7));

  // ---- Shapes are worked out the first time they are needed -----------------------------
  const made = new Map<Shape, Built>();
  const shape = (s: Shape) => {
    if (!made.has(s)) made.set(s, buildShape(s));
    return made.get(s)!;
  };
  const start = shape('round');

  // ---- Materials ------------------------------------------------------------------------
  const steps = options.phone ? 5 : 9;
  const look = acetateUniforms(),
    sleeveLook = acetateUniforms();
  // Temples share the front's colours but light up on their own.
  const arm = { ...look, uLit: { value: 0 } };
  const m = {
    front: acetate(look, 'front', 0, steps),
    templeR: acetate(arm, 'temple', 1, steps),
    templeL: acetate(arm, 'temple', 2.3, steps),
    sleeve: acetate(sleeveLook, 'temple', 5.2, steps, 'metal'),
    frame: metal('gold'),
    wire: metal('gold', 'temple'),
    fittings: metal('silver'),
    screw: new MeshPhysicalMaterial({
      color: '#c9c6c0',
      metalness: 1,
      roughness: 0.28,
      envMapIntensity: 1.5,
    }),
    pad: clearPad(),
    edge: new MeshPhysicalMaterial({
      color: '#dbe9df',
      roughness: 0.12,
      clearcoat: 1,
      transparent: true,
      opacity: 0.72,
    }),
    slab: block(options.accent),
  };
  const lens = lensUniforms();

  // ---- The model --------------------------------------------------------------------------
  const tilt = new Group(),
    turn = new Group(),
    glasses = new Group();
  scene.add(tilt);
  tilt.add(turn);
  turn.add(glasses);
  const mesh = (g: BufferGeometry, material: Material, to: Object3D, shadow = true) => {
    const o = new Mesh(g, material);
    o.castShadow = shadow;
    o.receiveShadow = shadow;
    to.add(o);
    return o;
  };
  const slab = mesh(slabGeometry(SLAB.w, SLAB.h, SLAB.d, 1.1, 0.16), m.slab, turn);
  slab.castShadow = false;
  const under = new Mesh(new PlaneGeometry(SLAB.w + 12, SLAB.d + 12), groundShadow(SLAB.w, SLAB.d));
  under.rotation.x = -Math.PI / 2;
  under.position.y = -SLAB.h;
  under.renderOrder = -5;
  slab.add(under);

  const front = new Group(),
    pads = new Group(),
    lenses = new Group();
  glasses.add(front, pads, lenses);
  const frontMesh = mesh(shell(start.front, faces.front()), m.front, front);
  const metalMesh = mesh(shell(start.metal, faces.metal()), m.frame, front);
  const lensGeometry = shell(start.lens, faces.lens());
  {
    const reach = new Float32Array(lensGeometry.attributes.position.count);
    const rows = reach.length / 2 / N;
    for (let i = 0; i < reach.length; i++) reach[i] = Math.floor((i % (rows * N)) / N) / (rows - 1);
    lensGeometry.setAttribute('reach', new BufferAttribute(reach, 1));
  }
  const edgeGeometry = shell(start.edge, faces.edge());
  const view = mesh(lensGeometry, lensView(lens), lenses, false);
  const tint = mesh(lensGeometry, lensTint(lens), lenses, false);
  const shine = mesh(lensGeometry, lensShine(lens), lenses, false);
  const edge = mesh(edgeGeometry, m.edge, lenses, false);
  view.renderOrder = -10;
  tint.renderOrder = 10;
  shine.renderOrder = 11;
  edge.renderOrder = 9;
  for (const o of [view, tint, shine, edge, frontMesh, metalMesh]) o.frustumCulled = false;

  // The coatings, each on its own. Only the lens on the right is taken apart.
  const films = [film('#bfe6d2', 0.3, 0.85), film('#dfe9ea', 0.26, 0.12), film('#b98d63', 0.5, 0)];
  const coats = films.map((material, i) => {
    const g = lensGeometry.clone();
    for (const k of ['position', 'normal', 'reach']) g.setAttribute(k, lensGeometry.attributes[k]);
    g.setDrawRange(0, lensGeometry.index!.count / 2);
    const o = mesh(g, material, glasses, false);
    o.frustumCulled = false;
    o.renderOrder = 20 - i;
    return o;
  });

  const padMesh = [1, -1].map((side) => {
    const g = new Group();
    const soft = mesh(padGeometry(), m.pad, g);
    soft.receiveShadow = false;
    soft.castShadow = false;
    soft.renderOrder = 5;
    const core = mesh(padCore(), m.fittings, g, false);
    core.position.z = -0.01;
    pads.add(g);
    return { g, core, side };
  });
  const pin = rivet();
  const rivets = [1, -1].flatMap((side) =>
    [0, 1].map((k) => {
      const o = mesh(pin, m.fittings, front);
      o.castShadow = false;
      o.rotation.x = Math.PI / 2;
      return { o, side, k };
    }),
  );

  const templeA = acetateTemple(),
    templeB = metalTemple(),
    sleeve = templeSleeve();
  const arms = ([1, -1] as const).map((side) => {
    const fixed = new Group(),
      pivot = new Group();
    glasses.add(fixed, pivot);
    const plastic = new Group(),
      wire = new Group(),
      fixedA = new Group(),
      fixedB = new Group();
    pivot.add(plastic, wire);
    fixed.add(fixedA, fixedB);
    const a = mesh(templeA, side > 0 ? m.templeR : m.templeL, plastic);
    a.position.set(0.245 * side, 0, 0.02);
    a.scale.x = side;
    const b = mesh(templeB, m.wire, wire);
    b.position.set(0.13 * side, 0, -0.02);
    b.scale.x = side;
    const c = mesh(sleeve, m.sleeve, wire);
    c.position.copy(b.position);
    c.scale.x = side;
    for (const o of [a, b, c]) o.frustumCulled = false;
    const studs = [0, 1].map((k) => {
      const r = mesh(pin, m.fittings, plastic);
      r.castShadow = false;
      r.rotation.z = (-Math.PI / 2) * side;
      r.position.set((0.245 + 0.158) * side, 0, -0.42 - k * 0.3);
      return r;
    });
    const ha = hinge(m.fittings, m.screw, side, true),
      hb = hinge(m.frame, m.screw, side, false);
    fixedA.add(ha.front, ha.screw);
    plastic.add(ha.temple);
    fixedB.add(hb.front, hb.screw);
    wire.add(hb.temple);
    return {
      side,
      fixed,
      pivot,
      plastic,
      wire,
      fixedA,
      fixedB,
      ha,
      hb,
      parts: [a, b, c],
      rivets: studs,
    };
  });

  const letters = new Mesh(new PlaneGeometry(2, 2), lettersMaterial());
  letters.frustumCulled = false;
  letters.renderOrder = -20;
  scene.add(letters);

  // ---- State --------------------------------------------------------------------------------
  const state = {
    from: 'round' as Shape,
    to: 'round' as Shape,
    morph: 0,
    finish: 'tortoise' as Finish,
    next: 'tortoise' as Finish,
    change: 0, // 0 to 1 while one finish sweeps over another
    tintFrom: 'clear' as Tint,
    tint: 'clear' as Tint,
    tinted: 1, // 0 to 1 while one tint fades into the other
    sun: 0, // light-reactive lenses: 0 indoors, 1 in full sun
    fold: [0, 0] as [number, number], // right and left temple, 0 open to 1 folded
    explode: 0,
    lift: 0, // centimetres above the block
    slab: 1,
    clear: 1, // how well the lenses are focused, 0 to 1
    focus: 0, // 1 when the letters behind are in focus as well
    words: '', // what the letters say
    // While apart: 1 for the part being talked about, down to -1 for the others.
    lit: { front: 0, pads: 0, hinge: 0, temple: 0, lens: 0, coats: 0 },
  };
  const pose = {
    x: 0, // where the model's centre sits, in CSS pixels from the middle of the canvas
    y: 0,
    scale: 50, // CSS pixels per centimetre
    spin: 0,
    tilt: 0.14,
    centreY: 2,
    centreZ: 7.1, // distance from the front of the glasses to the point they turn about
    letters: { x: 0, y: 0, size: 300, room: 1000, on: 1 }, // size of a capital and its line
    ground: '#f5efe3',
    ink: '#2c1a12',
    slab: options.accent,
  };
  let W = 1,
    H = 1,
    ratio = 1;
  let last = '',
    metalness = 0;
  const DARK = new Color(),
    DYE = new Color();

  const V = new Vector3();
  function applyShape() {
    const key = `${state.from}|${state.to}|${state.morph}|${state.finish}|${state.next}|${state.change}`;
    const a = shape(state.from),
      b = shape(state.to),
      t = ease(state.morph);
    const at = (pick: (k: Built['anchors']) => number) => mix(pick(a.anchors), pick(b.anchors), t);
    if (key !== last) {
      last = key;
      morph(frontMesh.geometry, a.front, b.front, t);
      morph(metalMesh.geometry, a.metal, b.metal, t);
      morph(lensGeometry, a.lens, b.lens, t);
      morph(edgeGeometry, a.edge, b.edge, t);
      // The sweep starts at the temple tips and ends at the bridge.
      const way = mix(15.2, -1.2, state.change);
      const was = isMetal(state.finish),
        will = isMetal(state.next);
      const swap = was !== will && state.change > 0 && state.change < 1;
      const acetateOn = swap || !(state.change < 1 ? was : will);
      const metalOn = swap || (state.change < 1 ? was : will);
      shared.uWipe.value.set(way, 0.7, swap ? (will ? 1 : -1) : 0);
      frontMesh.visible = acetateOn;
      metalMesh.visible = metalOn;
      for (const arm of arms) {
        arm.parts[0].visible = acetateOn;
        arm.parts[1].visible = metalOn;
      }
      // Small fittings change over as the sweep goes past them.
      const metalAt = (q: number) => (swap ? (way < q ? will : was) : metalOn);
      for (const r of rivets) r.o.visible = !metalAt(6.3);
      for (const arm of arms) {
        const turned = metalAt(7);
        arm.fixedA.visible = arm.ha.temple.visible = !turned;
        for (const r of arm.rivets) r.visible = !turned;
        arm.fixedB.visible = arm.hb.temple.visible = turned;
        arm.parts[2].visible = metalAt(13);
      }
      const plastic = (f: Finish, other: Finish) => (isMetal(f) ? other : f) as Acetate;
      if (acetateOn) {
        const one = plastic(state.finish, state.next),
          two = plastic(state.next, state.finish);
        setAcetate(look, 0, one);
        setAcetate(look, 1, two);
        const warm = (f: Acetate) => f === 'tortoise' || f === 'honey' || f === 'damson';
        m.fittings.color
          .set(warm(one) ? '#e7c07a' : '#dedfe0')
          .lerp(DYE.set(warm(two) ? '#e7c07a' : '#dedfe0'), state.change);
      }
      if (metalOn) {
        const one = METALS[(was ? state.finish : state.next) as Metal],
          two = METALS[(will ? state.next : state.finish) as Metal];
        m.frame.color.set(one.colour).lerp(DYE.set(two.colour), state.change);
        m.wire.color.copy(m.frame.color);
        m.frame.roughness = m.wire.roughness = mix(one.rough, two.rough, state.change);
        const tip = (f: Finish): Acetate => (f === 'gold' || f === 'rose' ? 'tortoise' : 'black');
        setAcetate(sleeveLook, 0, tip(was ? state.finish : state.next));
        setAcetate(sleeveLook, 1, tip(will ? state.next : state.finish));
      }
      const wire = swap ? (will ? state.change : 1 - state.change) : metalOn ? 1 : 0;
      for (const { g, core, side } of padMesh) {
        const px = at((k) => mix(k.pad[0], k.padMetal[0], wire));
        const py = at((k) => mix(k.pad[1], k.padMetal[1], wire));
        g.position.set(px * side, py, mix(-HALF - 0.1 + wrapZ(px), -0.5, wire));
        g.rotation.set(0.12, mix(-0.8, -0.95, wire) * side, -0.3 * side, 'YXZ');
        core.visible = metalAt(1);
      }
      metalness = wire;
    }
    const hy = at((k) => k.hinge);
    for (const { o, side, k } of rivets) {
      const x = 6.18 + k * 0.34;
      o.position.set(x * side, hy, wrapZ(x) + HALF - 0.004);
      o.rotation.y = 0;
    }
    return {
      hy,
      low: at((k) => mix(k.low, k.lowMetal, metalness)),
      centre: at((k) => k.centre),
    };
  }

  function update() {
    const { hy, low, centre } = applyShape();
    const e = state.explode;
    const apart = (i: number) => ease(clamp(e * 1.5 - i * 0.1));
    lenses.position.z = APART.lens * apart(1);
    front.position.z = APART.front * apart(2);
    pads.position.set(0, -3.5 * apart(2), APART.pads * apart(2));
    coats.forEach((o, i) => {
      o.visible = e > 0.001;
      o.position.z = mix(0, APART.coats[i], apart(0));
      films[i].uniforms.uShow.value = ease(clamp(e * 3 - 0.3));
    });
    // Each temple turns on its hinge pin: the left folds first, the right lands on top.
    const angles = [mix(0, 1.47, state.fold[0]), mix(0, 1.565, state.fold[1])];
    let lean = Infinity,
      rimZ = wrapZ(centre);
    arms.forEach((arm, i) => {
      const { side, fixed, pivot, ha, hb } = arm;
      const wide = side * 0.9 * apart(3);
      fixed.position.set(HINGE_X * side + wide, hy, HINGE_Z + APART.hinge * apart(3));
      const back = APART.temple * apart(4);
      pivot.position.set(HINGE_X * side + wide, hy, HINGE_Z + back);
      // The temple's half of the hinge stays with the other half while apart.
      for (const h of [ha, hb]) {
        h.temple.position.z = APART.hinge * apart(3) - back;
        h.screw.position.y = 0.95 * apart(3);
        h.front.position.z = 0;
      }
      pivot.rotation.y = angles[i] * side;
      const reach = -TIP[2] * Math.cos(angles[i]) - 0.2;
      const rise = hy + TIP[1] - 0.2 - low;
      lean = Math.min(lean, Math.atan2(rise, Math.max(0.2, reach - HINGE_Z + rimZ)));
    });
    // The glasses rest where they would in life: on the rims and the temple tips.
    lean *= 1 - ease(clamp(e * 2)) * (state.lift > 0 || e > 0 ? 1 : 0);
    glasses.rotation.x = -lean;
    const rest = -(low * Math.cos(lean)) + 0.0;
    glasses.position.set(0, rest + state.lift, pose.centreZ);
    // Where the rims and the temple tips meet the block.
    const touch = contacts.uTouch.value,
      near = clamp(1 - state.lift * 0.8);
    const cos = Math.cos(lean),
      sin = Math.sin(lean);
    arms.forEach(({ side }, i) => {
      touch[i].set(centre * side, pose.centreZ + rimZ * cos - low * sin, 1.25, 0.62 * near);
      const a = angles[i];
      const tx = HINGE_X * side - Math.sin(a) * -TIP[2] * side,
        tz = HINGE_Z + TIP[2] * Math.cos(a);
      const high = rest + (hy + TIP[1]) * cos + tz * sin - 0.2;
      touch[i + 2].set(
        tx,
        pose.centreZ + tz * cos - (hy + TIP[1]) * sin,
        0.5,
        0.5 * near * clamp(1 - high * 1.5),
      );
    });
    slab.visible = state.slab > 0.001;
    slab.position.y = -(1 - state.slab) * 9;

    turn.rotation.y = pose.spin;
    tilt.rotation.x = pose.tilt;
    turn.position.y = -pose.centreY;

    const D = 78;
    camera.position.set(0, 0, D);
    camera.fov = (2 * Math.atan(H / 2 / (pose.scale * D)) * 180) / Math.PI;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, -pose.x, pose.y, W, H);
    camera.updateProjectionMatrix();
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);

    const c = shared.uCentres.value;
    for (const side of [1, -1]) {
      V.set(centre * side, 0, 0.1)
        .applyMatrix4(lenses.matrixWorld)
        .project(camera);
      const px = (V.x * 0.5 + 0.5) * W * ratio,
        py = (V.y * 0.5 + 0.5) * H * ratio;
      if (side > 0) ((c.x = px), (c.y = py));
      else ((c.z = px), (c.w = py));
    }
    shared.uPixels.value = pose.scale * ratio;
    const l = pose.letters;
    const words = letters_(state.words);
    const em = fitLines(words.lines, l.size, l.room) * ratio;
    shared.uBox.value.set(
      (W / 2 + l.x) * ratio,
      (H / 2 + l.y) * ratio,
      words.width * em,
      words.height * em,
    );
    shared.uSharp.value = words.sharp;
    shared.uNear.value = words.near;
    shared.uSoft.value = words.soft;
    shared.uInkOn.value = state.words ? l.on : 0;
    shared.uClear.value = state.clear;
    shared.uFocus.value = state.focus;
    shared.uGround.value.set(pose.ground);
    shared.uInk.value.set(pose.ink);
    m.slab.color.set(pose.slab);
    shared.uSlabColour.value.set(pose.slab).multiplyScalar(1.12);
    shared.uSlab.value.copy(slab.matrixWorld).invert();
    shared.uSlabHalf.value.set(SLAB.w / 2, SLAB.d / 2).multiplyScalar(slab.visible ? 1 : 0);

    const dye = (tint: Tint, to: Color) =>
      to
        .set(TINTS[tint][0])
        .lerp(DARK.set(TINTS[tint][1]), tint === 'reactive' ? ease(state.sun) : 0);
    const plain = (tint: Tint) => (tint === 'clear' || tint === 'reactive' ? 0 : 1);
    dye(state.tintFrom, lens.uTint.value).lerp(dye(state.tint, DYE), state.tinted);
    const dark = mix(plain(state.tintFrom), plain(state.tint), state.tinted);
    lens.uAnti.value = 1 - dark * 0.8;
    const lit = state.lit,
      up = (k: keyof typeof lit) => 1 + 0.16 * Math.max(0, lit[k]) * e;
    look.uLit.value = lit.front * e;
    arm.uLit.value = lit.temple * e;
    m.pad.userData.uStrong.value = e;
    for (const { g } of padMesh)
      g.scale.setScalar(mix(0.92, 1, metalness) * (1 + e * 0.3) * up('pads'));
    m.fittings.envMapIntensity = 1.9 * (1 + 0.5 * lit.hinge * e);
    for (const { fixed, ha, hb } of arms) {
      fixed.scale.setScalar(up('hinge') * (1 + e * 0.14));
      for (const h of [ha, hb]) h.temple.scale.setScalar(up('hinge') * (1 + e * 0.14));
    }
    m.edge.opacity = 0.72 + 0.28 * Math.max(0, lit.lens) * e;
    for (const f of films) f.uniforms.uDim.value = Math.max(0, -lit.coats) * e;
  }

  function size(w: number, h: number, r: number) {
    if (w === W && h === H && r === ratio) return;
    W = w;
    H = h;
    ratio = r;
    renderer.setPixelRatio(r);
    renderer.setSize(w, h, false);
  }
  // Letters are drawn once for each thing they say, and the last few are kept.
  const written = new Map<string, Letters>();
  function letters_(text: string) {
    if (!written.has(text)) {
      written.set(text, drawLetters(text || ' ', options.font, options.phone));
      if (written.size > 3) {
        const [oldest, old] = written.entries().next().value!;
        for (const t of [old.sharp, old.near, old.soft]) t.dispose();
        written.delete(oldest);
      }
    }
    return written.get(text)!;
  }
  // Where to point each label, in CSS pixels from the top left of the canvas.
  function points() {
    const k = shape(state.to).anchors;
    const to = (o: Object3D, x: number, y: number, z: number) => {
      V.set(x, y, z).applyMatrix4(o.matrixWorld).project(camera);
      return { x: (V.x * 0.5 + 0.5) * W, y: (0.5 - V.y * 0.5) * H };
    };
    return {
      coats: coats.map((o) => to(o, k.centre, -2, 0)),
      lens: to(lenses, k.centre, -1.9, 0),
      front: to(front, -k.centre, k.top - 0.15, 0.2),
      bridge: to(front, 0, 0.6, 0.2),
      pads: to(padMesh[0].g, 0, -0.3, 0),
      hinge: to(arms[0].fixed, 0, -0.3, 0),
      temple: to(arms[0].pivot, 0.24, -0.15, -5),
    };
  }
  // The edge of each lens as seen on the canvas, a touch inside the rim.
  function lensOutlines() {
    const p = lensGeometry.attributes.position,
      reach = lensGeometry.attributes.reach;
    const side = p.count / 2;
    return [0, 1].map((k) => {
      const x = shape(state.to).anchors.centre * (k ? -1 : 1);
      const on = (v: Vector3) => {
        v.applyMatrix4(view.matrixWorld).project(camera);
        return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H];
      };
      const points: number[][] = [];
      for (let i = k * side; i < (k + 1) * side; i++)
        if (reach.getX(i) === 1) {
          V.fromBufferAttribute(p as BufferAttribute, i);
          V.x = x + (V.x - x) * 0.985;
          V.y *= 0.985;
          points.push(on(V));
        }
      return { points, centre: on(V.set(x, 0, 0.1)) };
    });
  }
  return {
    state,
    pose,
    points,
    lensOutlines,
    shared,
    renderer,
    scene,
    materials: m,
    foldBoth,
    parts: { front, pads, lens: view, glass: [view, tint, shine], arms, frontMesh, metalMesh },
    turnStudio,
    size,
    shape,
    render() {
      update();
      renderer.render(scene, camera);
    },
    // Gets every material ready without holding up the page, metal included.
    async prepare() {
      const hidden: Object3D[] = [];
      scene.traverse((o) => {
        if (!o.visible) ((o.visible = true), hidden.push(o));
      });
      await renderer.compileAsync(scene, camera);
      for (const o of hidden) o.visible = false;
    },
    dispose() {
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
export type Glasses = Awaited<ReturnType<typeof createGlasses>>;
