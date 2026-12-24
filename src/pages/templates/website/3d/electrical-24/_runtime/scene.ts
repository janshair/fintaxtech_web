// One consumer unit on a square of painted wall, built in code from real parts.
// There are no downloaded models. Surfaces and lighting use CC0 scans, cut down
// by _checks/textures.mjs:
//   ambientCG   PaintedPlaster017, Metal035, Wood049, PaintedMetal004
//   Poly Haven  studio_small_09
//
// Units: 1 is about 60 mm. x runs along the rail, y is up, +z faces the visitor.
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  SpotLight,
  Group,
  InstancedMesh,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { circuits, type CircuitId } from './circuits';
import { grain, loadStudio, loadTexture } from './light';
import { createOldBoard } from './old';
import {
  busbarGeometry,
  cableGeometry,
  deviceGeometry,
  join,
  leverGeometry,
  M,
  NOSE,
  PIVOT,
  plate,
  ring,
} from './parts';
import { createPrints, HAND, words } from './prints';

const W = 4.9,
  H = 3.7, // enclosure
  RAIL = 0.1; // height of the device row
const MODULES = 14;
const slotX = (slot: number, wide = 1) => (slot + wide / 2 - MODULES / 2) * M;
const UP = -0.5,
  DOWN = 0.5; // lever angles

export type PartId = 'main' | 'rcd' | 'breakers' | 'surge' | 'busbar' | 'bars' | 'tails' | 'chart';
type Lever = { pivot: Object3D; angle: number; speed: number; goal: number };

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (t: number) => ((t = Math.min(1, Math.max(0, t))), t * t * (3 - 2 * t));

export async function createBoardScene(
  canvas: HTMLCanvasElement,
  { base, mobile, wall }: { base: string; mobile: boolean; wall: string },
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 1, 80);

  const studio = await loadStudio(base + 'tex/light.webp');
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(studio).texture;
  studio.dispose();
  pmrem.dispose();
  scene.environment = env;

  // One softbox close by, so brightness falls away across the cover the way it
  // does in a photograph, and a cool, weak fill from the other side.
  const key = new SpotLight('#fffaf2', 500, 0, 0.62, 0.9, 2);
  key.position.set(-6.2, 6.6, 9.4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 24;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  const fill = new DirectionalLight('#dfeaf2', 0.35);
  fill.position.set(8, 1, 5);
  scene.add(fill);
  scene.add(key, key.target);

  const anisotropy = Math.min(mobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  const load = (name: string, colour = false, repeat: [number, number] = [1, 1]) =>
    loadTexture(`${base}tex/${name}.webp`, colour, repeat, anisotropy);
  const [plasterN, copperN, woodMap, woodN, chips] = await Promise.all([
    load('plaster-n', false, [0.15, 0.3]),
    load('copper-n', false, [1.2, 1.2]),
    load('wood', true, [0.32, 0.32]),
    load('wood-n', false, [0.32, 0.32]),
    load('chips', false, [0.2, 0.2]),
  ]);
  const grainN = grain();
  grainN.repeat.set(3.2, 3.2);

  // `room` is how much of the studio reaches a surface: less inside the box.
  // Packed relief: x and y in red and green, roughness in blue.
  const packed = (m: MeshStandardMaterial) => {
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor = roughness * mix(.62, 1.25, texture2D(normalMap, vNormalMapUv).b);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2. - 1., 0.);
          mapN.xy *= normalScale;
          mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));
          normal = normalize(tbn * mapN);`,
        );
    };
    m.customProgramCacheKey = () => 'packed';
    return m;
  };
  const make = (colour: string, o: MeshStandardMaterialParameters & { room?: number } = {}) => {
    const { room = 1, ...rest } = o;
    const m = new MeshStandardMaterial({ color: new Color(colour), envMap: env, ...rest });
    m.envMapIntensity = room;
    m.envMapRotation.y = 2.1;
    return m;
  };
  const moulded = (colour: string, roughness: number, room = 1, relief = 0.16) =>
    make(colour, {
      roughness,
      room,
      normalMap: grainN,
      normalScale: new Vector2(relief, relief),
    });
  const mat = {
    cover: moulded('#eceeed', 0.36, 0.62),
    body: moulded('#dfe2e1', 0.45, 0.58),
    inside: moulded('#d5d8d7', 0.65, 0.42),
    device: moulded('#dde0df', 0.38, 0.56, 0.1),
    lever: moulded('#20262a', 0.34, 0.9, 0.08),
    red: moulded('#b3231c', 0.34, 0.9, 0.08),
    test: moulded('#2b6f9e', 0.36, 0.9, 0.05),
    window: make('#4fae6a', { roughness: 0.25 }),
    steel: make('#c7cbcd', { roughness: 0.32, metalness: 1, room: 0.8 }),
    brass: make('#d2ab5e', { roughness: 0.3, metalness: 1, room: 0.85 }),
    copper: packed(
      make('#a35a35', {
        roughness: 0.3,
        metalness: 1,
        normalMap: copperN,
        normalScale: new Vector2(0.9, 0.9),
        room: 1,
      }),
    ),
    brown: make('#6a3a20', { roughness: 0.4, room: 0.7 }),
    blue: make('#1f6fb5', { roughness: 0.4, room: 0.7 }),
    grey: make('#8d9394', { roughness: 0.5, room: 0.6 }),
    rubber: make('#1c2022', { roughness: 0.7, room: 0.5 }),
    clip: moulded('#eceeeb', 0.4, 0.9),
    gypsum: make('#e4e1d8', { roughness: 0.95, room: 0.6 }),
    wall: packed(
      make(wall, {
        roughness: 0.62,
        normalMap: plasterN,
        normalScale: new Vector2(0.42, 0.42),
        room: 0.7,
      }),
    ),
    wood: packed(
      make('#fff4e4', {
        roughness: 0.85,
        map: woodMap,
        normalMap: woodN,
        normalScale: new Vector2(0.16, 0.16),
        room: 0.9,
      }),
    ),
  };
  // Earth: half green, half yellow, twisting gently round the cable.
  const stripe = document.createElement('canvas');
  stripe.width = stripe.height = 16;
  {
    const c = stripe.getContext('2d')!;
    c.fillStyle = '#e3c31c';
    c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#1d8a3d';
    c.fillRect(0, 0, 16, 6);
  }
  const stripeMap = new CanvasTexture(stripe);
  stripeMap.colorSpace = SRGBColorSpace;
  stripeMap.wrapS = stripeMap.wrapT = RepeatWrapping;
  const earth = make('#ffffff', { roughness: 0.4, map: stripeMap, room: 0.7 });

  const add = (
    parent: Object3D,
    geometry: BufferGeometry,
    material: Material,
    x = 0,
    y = 0,
    z = 0,
  ) => {
    const m = new Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const group = (parent: Object3D, x = 0, y = 0, z = 0) => {
    const g = new Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  // Texture runs in world units on flat pieces.
  const flatUV = (g: BufferGeometry) => {
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      if (Math.abs(n.getZ(i)) > 0.6) uv.setXY(i, x, y);
      else if (Math.abs(n.getY(i)) > 0.6) uv.setXY(i, x, z);
      else uv.setXY(i, y, z);
    }
    return g;
  };

  const prints = createPrints(mobile ? 1024 : 2048, anisotropy);
  const ink = make('#ffffff', {
    map: prints.texture,
    transparent: true,
    roughness: 0.55,
    room: 0.8,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const print = (
    parent: Object3D,
    [x, y, z]: [number, number, number],
    p: ReturnType<typeof prints.print>,
  ) => {
    const m = add(parent, p.geometry, ink, x, y, z);
    m.castShadow = false;
    return m;
  };

  // --- Wall and plinth -------------------------------------------------------
  const stand = group(scene);
  const PANEL = { w: 6.7, h: 5.5, y: 0.12 };
  const floor = PANEL.y - PANEL.h / 2;
  add(
    stand,
    new RoundedBoxGeometry(PANEL.w, PANEL.h, 0.34, 3, 0.03),
    mat.gypsum,
    0,
    PANEL.y,
    -0.21,
  );
  add(
    stand,
    flatUV(plate(PANEL.w - 0.05, PANEL.h - 0.05, 0.03, 0.06, 0.012)),
    mat.wall,
    0,
    PANEL.y,
    -0.06,
  );
  add(
    stand,
    flatUV(new RoundedBoxGeometry(7.5, 0.3, 2.7, 4, 0.045)),
    mat.wood,
    0,
    floor - 0.17,
    0.35,
  );
  const shade = document.createElement('canvas');
  shade.width = shade.height = 256;
  {
    const c = shade.getContext('2d')!;
    c.filter = 'blur(20px)';
    c.fillStyle = 'rgba(20,28,26,.62)';
    c.fillRect(44, 62, 168, 128);
  }
  const contact = new Mesh(
    new PlaneGeometry(10, 5.6),
    new MeshBasicMaterial({ map: new CanvasTexture(shade), transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0.1, floor - 0.345, 0.45);
  stand.add(contact);

  // --- Supply cables, shared by the old and new boards ------------------------
  const top = PANEL.y + PANEL.h / 2 - 0.03;
  const flat = new RoundedBoxGeometry(0.17, 1, 0.085, 3, 0.04);
  const cableXs = circuits.map((c) => slotX(c.slot));
  const sheath = new InstancedMesh(flat, mat.grey, circuits.length);
  const clip = new RoundedBoxGeometry(0.23, 0.075, 0.12, 2, 0.022);
  const clips = new InstancedMesh(clip, mat.clip, circuits.length);
  const nail = new InstancedMesh(
    new CylinderGeometry(0.02, 0.02, 0.02, 10),
    mat.steel,
    circuits.length,
  );
  const place = new Matrix4();
  const lay = (i: number, x: number, from: number, to: number) => {
    sheath.setMatrixAt(i, place.makeScale(1, to - from, 1).setPosition(x, (from + to) / 2, 0.06));
    clips.setMatrixAt(i, place.identity().setPosition(x, 2.34, 0.075));
    nail.setMatrixAt(i, place.makeRotationX(Math.PI / 2).setPosition(x + 0.09, 2.34, 0.14));
  };
  circuits.forEach((_, i) => lay(i, cableXs[i], 1.7, top));
  for (const m of [sheath, clips, nail]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    stand.add(m);
  }
  const evIndex = circuits.findIndex((c) => c.id === 'ev');
  // A circuit that isn't wired yet has no cable.
  const cableFor = (i: number, shown: boolean) => {
    if (shown) lay(i, cableXs[i], 1.7, top);
    else for (const m of [sheath, clips, nail]) m.setMatrixAt(i, place.makeScale(0, 0, 0));
    for (const m of [sheath, clips, nail]) m.instanceMatrix.needsUpdate = true;
  };
  cableFor(evIndex, false);

  // --- The new unit ----------------------------------------------------------
  const unit = group(scene);
  const box = group(unit);
  add(box, plate(W - 0.04, H - 0.04, 0.12, 0.05, 0.01), mat.inside);
  add(box, ring(W, H, 0.14, 0.06, 0.5, 0.012), mat.body);
  // DIN rail
  add(
    box,
    join([
      new RoundedBoxGeometry(MODULES * M + 0.3, 0.2, 0.05, 1, 0.01).translate(0, 0, 0.12),
      new RoundedBoxGeometry(MODULES * M + 0.3, 0.07, 0.03, 1, 0.01).translate(0, 0.17, 0.16),
      new RoundedBoxGeometry(MODULES * M + 0.3, 0.07, 0.03, 1, 0.01).translate(0, -0.17, 0.16),
    ]),
    mat.steel,
    0,
    RAIL,
    0,
  );
  // Knock-outs in the top edge
  add(
    box,
    join(
      cableXs.map((x) => new RoundedBoxGeometry(0.25, 0.1, 0.17, 2, 0.02).translate(x, H / 2, 0.1)),
    ),
    mat.rubber,
  );

  // Devices
  const levers = {} as Record<CircuitId | 'main' | 'rcd', Lever>;
  const layers = {
    bars: group(unit),
    busbar: group(unit),
    tails: group(unit),
    breakers: group(unit),
    rcd: group(unit),
    surge: group(unit),
    main: group(unit),
  };
  const screw = (c: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number) => {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#33393b';
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.fill();
    const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r * 0.8);
    g.addColorStop(0, '#dfe3e3');
    g.addColorStop(1, '#8d9495');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, r * 0.08, r * 0.74, 0, 7);
    c.fill();
    c.rotate(turn);
    c.fillStyle = '#4a5254';
    c.fillRect(-r * 0.55, -r * 0.1, r * 1.1, r * 0.2);
    c.fillRect(-r * 0.1, -r * 0.55, r * 0.2, r * 1.1);
    c.restore();
  };
  const terminal = prints.print(0.2, 0.2, 260, (c) => screw(c, 0.1, 0.1, 0.09, 0.5));
  const INK = '#2b3235';
  function face(
    parent: Object3D,
    wide: number,
    drawTop: (c: CanvasRenderingContext2D, w: number, h: number) => void,
    drawFoot?: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  ) {
    const w = wide * M - 0.03;
    print(parent, [0, 0.262, NOSE + 0.001], prints.print(w, 0.15, 420, drawTop));
    if (drawFoot) print(parent, [0, -0.262, NOSE + 0.001], prints.print(w, 0.15, 420, drawFoot));
    for (let i = 0; i < wide; i++)
      for (const y of [-0.55, 0.55]) print(parent, [(i - (wide - 1) / 2) * M, y, 0.802], terminal);
  }
  const leverG = leverGeometry(0.2),
    wideG = leverGeometry(0.42, 0.33);
  function lever(parent: Object3D, id: CircuitId | 'main' | 'rcd', x: number, big = false) {
    const pivot = group(parent, x, 0, PIVOT);
    add(pivot, big ? wideG : leverG, id === 'main' ? mat.red : mat.lever);
    pivot.rotation.x = UP;
    levers[id] = { pivot, angle: UP, speed: 0, goal: UP };
  }
  const testButton = (parent: Object3D, x: number, y: number) => {
    add(parent, new RoundedBoxGeometry(0.13, 0.1, 0.07, 2, 0.02), mat.test, x, y, NOSE + 0.012);
    print(
      parent,
      [x, y, NOSE + 0.049],
      prints.print(0.1, 0.09, 420, (c, w, h) => words(c, 'T', w / 2, h / 2, 0.085, '#ffffff')),
    );
  };

  const main = group(layers.main, slotX(0, 2), RAIL);
  add(main, deviceGeometry(2, [0.08, 0.52]), mat.device);
  lever(main, 'main', 0, true);
  face(
    main,
    2,
    (c, w) => {
      words(c, 'MAIN SWITCH', w / 2, 0.045, 0.085, '#a3201a', { max: w - 0.04 });
      words(c, 'I  ON', w / 2, 0.118, 0.055, INK);
    },
    (c, w) => {
      words(c, 'O  OFF', w / 2, 0.04, 0.055, INK);
      words(c, '100A', w / 2, 0.112, 0.07, INK);
    },
  );
  const spd = group(layers.surge, slotX(2), RAIL);
  add(spd, deviceGeometry(1), mat.device);
  add(spd, new RoundedBoxGeometry(0.2, 0.4, 0.05, 2, 0.02), mat.body, 0, 0.0, NOSE + 0.01);
  add(spd, new RoundedBoxGeometry(0.1, 0.07, 0.03, 1, 0.01), mat.window, 0, 0.09, NOSE + 0.028);
  print(
    spd,
    [0, -0.06, NOSE + 0.036],
    prints.print(0.17, 0.16, 420, (c, w) => {
      words(c, 'SURGE', w / 2, 0.045, 0.07, INK, { max: w });
      words(c, 'Type 2', w / 2, 0.115, 0.05, INK);
    }),
  );
  face(spd, 1, (c, w) => words(c, 'SPD', w / 2, 0.075, 0.1, INK));

  const rcd = group(layers.rcd, slotX(6, 2), RAIL);
  add(rcd, deviceGeometry(2, [0.26, 0.55]), mat.device);
  lever(rcd, 'rcd', 0.105);
  testButton(rcd, -0.16, 0.0);
  face(
    rcd,
    2,
    (c, w) => {
      words(c, 'RCD', w * 0.24, 0.075, 0.12, INK);
      words(c, 'I', w * 0.68, 0.11, 0.06, INK);
    },
    (c, w) => {
      words(c, '30mA', w * 0.24, 0.05, 0.08, INK);
      words(c, 'O', w * 0.68, 0.035, 0.06, INK);
      words(c, '80A', w * 0.68, 0.112, 0.06, INK);
    },
  );

  const breakers = {} as Record<CircuitId, Group>;
  const mcbG = deviceGeometry(1, [0.035, 0.257]);
  for (const c of circuits) {
    const g = group(layers.breakers, slotX(c.slot), RAIL);
    breakers[c.id] = g;
    const body = add(g, mcbG, mat.device);
    body.userData.circuit = c.id;
    lever(g, c.id, 0);
    levers[c.id].pivot.children[0].userData.circuit = c.id;
    const rcbo = c.kind === 'rcbo';
    face(
      g,
      1,
      (x, w) => {
        words(x, c.rating, w / 2, 0.05, 0.1, INK);
        words(x, 'I', w / 2, 0.122, 0.05, INK);
      },
      (x, w) => {
        words(x, 'O', rcbo ? 0.045 : w / 2, 0.028, 0.05, INK);
        if (!rcbo) words(x, 'MCB', w / 2, 0.1, 0.065, '#69727a');
      },
    );
    if (rcbo) testButton(g, 0.03, -0.275);
  }
  // Blanks where a new breaker can go
  const blankG = plate(M - 0.012, 0.72, 0.02, 0.05, 0.012);
  const blankAt = (slot: number) => {
    const g = group(layers.breakers, slotX(slot), RAIL);
    add(g, blankG, mat.cover, 0, 0, NOSE - 0.06);
    return g;
  };

  // Copper busbars: one feeds the RCD and the RCBOs, one the RCD's own circuits.
  const barY = RAIL - 0.88;
  const fed = [slotX(0) + M, slotX(2), slotX(3), slotX(4), slotX(5), slotX(6)];
  add(
    layers.busbar,
    join([
      busbarGeometry(fed, slotX(0) + M - 0.1, slotX(6) + 0.1),
      busbarGeometry(
        [7, 8, 9, 10, 11, 12, 13].map((s) => slotX(s)),
        slotX(7) - 0.1,
        slotX(13) + 0.12,
      ),
    ]),
    mat.copper,
    0,
    barY,
    0.52,
  );

  // Neutral and earth bars: brass blocks with a screw for every way.
  const terminals = group(layers.bars);
  const terminalBar = (x: number, y: number, z: number, wide: number, foot: Material) => {
    const n = Math.round(wide / 0.15);
    add(terminals, new RoundedBoxGeometry(wide, 0.15, 0.16, 2, 0.015), mat.brass, x, y, z);
    add(
      terminals,
      join(
        [-1, 1].map((s) =>
          new RoundedBoxGeometry(0.12, 0.2, z - 0.05, 2, 0.02).translate(
            s * (wide / 2 - 0.02),
            0,
            0,
          ),
        ),
      ),
      foot,
      x,
      y,
      z / 2 - 0.02,
    );
    const heads: BufferGeometry[] = [];
    for (let i = 0; i < n; i++)
      heads.push(
        new CylinderGeometry(0.042, 0.042, 0.05, 14)
          .rotateX(Math.PI / 2)
          .translate((i - (n - 1) / 2) * 0.15, 0, 0.09),
      );
    add(terminals, join(heads), mat.steel, x, y, z);
  };
  const NEUTRAL = { y: 1.14, z: 0.42 },
    EARTH = { y: 1.44, z: 0.32 };
  const mid = (slotX(8) + slotX(13)) / 2;
  terminalBar(mid, NEUTRAL.y, NEUTRAL.z, 1.9, mat.blue);
  terminalBar(0.55, EARTH.y, EARTH.z, 2.9, mat.window);

  // Cores: brown to the breaker, blue to the neutral bar, earth to the earth bar.
  const cores: Record<'brown' | 'blue' | 'earth' | 'sheath', BufferGeometry[]> = {
    brown: [],
    blue: [],
    earth: [],
    sheath: [],
  };
  const none = (): typeof cores => ({ brown: [], blue: [], earth: [], sheath: [] });
  const later = { ev: none(), outside: none() };
  for (const c of circuits) {
    const x = slotX(c.slot),
      out = c.id === 'ev' || c.id === 'outside' ? later[c.id] : cores,
      t = 0.8;
    out.sheath.push(
      new RoundedBoxGeometry(0.17, 0.2, 0.085, 2, 0.03).translate(x, H / 2 - 0.1, 0.1),
    );
    out.brown.push(
      cableGeometry(
        [
          [x + 0.045, 1.68, 0.1],
          [x + 0.045, 1.6, 0.66],
          [x + 0.04, 1.1, 0.66],
          [x + 0.03, t - 0.04, 0.6],
        ],
        0.036,
        0.13,
      ),
    );
    if (c.kind === 'rcbo')
      out.blue.push(
        cableGeometry(
          [
            [x - 0.045, 1.68, 0.1],
            [x - 0.045, 1.62, 0.56],
            [x - 0.06, 1.0, 0.6],
            [x - 0.06, t - 0.04, 0.6],
          ],
          0.036,
          0.13,
        ),
      );
    else
      out.blue.push(
        cableGeometry(
          [
            [x - 0.05, 1.68, 0.1],
            [x - 0.05, 1.63, 0.52],
            [x - 0.05, NEUTRAL.y + 0.04, NEUTRAL.z + 0.04],
          ],
          0.036,
          0.12,
        ),
      );
    out.earth.push(
      cableGeometry(
        [
          [x, 1.68, 0.1],
          [x, 1.66, 0.34],
          [x, EARTH.y + 0.04, EARTH.z],
        ],
        0.03,
        0.06,
      ),
    );
  }
  const ends = circuits
    .filter((c) => c.id !== 'ev' && c.id !== 'outside')
    .map((c) =>
      new CylinderGeometry(0.02, 0.02, 0.14, 8).translate(slotX(c.slot) + 0.03, 0.72, 0.597),
    );
  add(layers.bars, join(ends), mat.copper);
  // Links: neutral from the main switch to the RCD, then up to its neutral bar.
  const m0 = slotX(1),
    r0 = slotX(6),
    r1 = slotX(7);
  cores.blue.push(
    cableGeometry(
      [
        [m0, RAIL - 0.66, 0.68],
        [m0, -1.24, 0.68],
        [r0, -1.24, 0.68],
        [r0, RAIL - 0.66, 0.68],
      ],
      0.055,
      0.2,
    ),
    cableGeometry(
      [
        [r1, RAIL + 0.66, 0.66],
        [r1, 0.98, 0.66],
        [r1 + 0.2, NEUTRAL.y - 0.02, NEUTRAL.z + 0.05],
      ],
      0.05,
      0.12,
    ),
  );
  const tube = (parent: Object3D, set: typeof cores) => {
    add(parent, join(set.brown), mat.brown);
    add(parent, join(set.blue), mat.blue);
    const e = add(parent, join(set.earth), earth);
    const uv = e.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) + uv.getX(i) * 1.6);
    add(parent, join(set.sheath), mat.grey);
  };
  tube(layers.bars, cores);
  const laterTubes = { ev: group(layers.bars), outside: group(layers.bars) };
  tube(laterTubes.ev, later.ev);
  tube(laterTubes.outside, later.outside);

  // Meter tails: thick brown and blue, in from the top through a gland.
  for (const [dx, m] of [
    [-0.15, mat.brown],
    [0.15, mat.blue],
  ] as const) {
    const x = slotX(0, 2) + dx;
    add(
      layers.tails,
      cableGeometry(
        [
          [x, top, 0.12],
          [x, 2.05, 0.12],
          [x, 1.7, 0.42],
          [x, 1.2, 0.62],
          [x, RAIL + 0.62, 0.62],
        ],
        0.088,
        0.3,
        14,
      ),
      m,
    );
    add(
      layers.tails,
      new CylinderGeometry(0.135, 0.15, 0.16, 20),
      mat.rubber,
      x,
      H / 2 + 0.06,
      0.25,
    );
  }

  // Cover: a deep moulded front with a window for the devices.
  const cover = group(unit);
  const opening = { w: MODULES * M + 0.02, h: 0.77, r: 0.02, y: RAIL };
  add(cover, plate(W, H, 0.12, 0.13, 0.06, [opening], 6), mat.cover, 0, 0, 0.9);
  add(cover, ring(W, H, 0.17, 0.07, 0.4, 0.012), mat.cover, 0, 0, 0.515);
  add(cover, ring(opening.w + 0.05, opening.h + 0.05, 0.03, 0.03, 0.16), mat.body, 0, RAIL, 0.8);
  for (const [x, y] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ] as const) {
    const s = add(
      cover,
      new CylinderGeometry(0.075, 0.075, 0.02, 24),
      mat.body,
      x * (W / 2 - 0.17),
      y * (H / 2 - 0.17),
      1.03,
    );
    s.rotation.x = Math.PI / 2;
    print(
      cover,
      [s.position.x, s.position.y, 1.045],
      prints.print(0.12, 0.12, 200, (c) => {
        c.strokeStyle = '#6d7576';
        c.lineWidth = 0.02;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(0.03, 0.09);
        c.lineTo(0.09, 0.03);
        c.stroke();
      }),
    );
  }
  // The printed circuit labels, one per way.
  const LABEL_Y = RAIL - 0.565;
  const labelArt =
    (lines: readonly string[], colour = INK, ground = '#fbfbf8', ticked = false) =>
    (c: CanvasRenderingContext2D, w: number, h: number) => {
      c.fillStyle = ground;
      c.beginPath();
      c.roundRect(0, 0, w, h, 0.02);
      c.fill();
      const size = 0.118;
      lines.forEach((t, i) =>
        words(c, t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 0.118 + 0.005, size, colour, {
          max: w - 0.02,
        }),
      );
      if (!ticked) return;
      // Tested: a quick tick in pen, over the corner of the label.
      c.strokeStyle = '#1b3f86';
      c.lineWidth = 0.028;
      c.lineCap = c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(w - 0.135, h - 0.09);
      c.lineTo(w - 0.09, h - 0.04);
      c.lineTo(w - 0.02, h - 0.17);
      c.stroke();
    };
  const label = (wide: number, ...art: Parameters<typeof labelArt>) =>
    prints.print(wide * M - 0.02, 0.3, 470, labelArt(...art));
  const labels = {} as Record<CircuitId, Mesh>;
  const tickers = {} as Record<CircuitId, (ticked: boolean) => void>;
  print(cover, [slotX(0, 2), LABEL_Y, 1.032], label(2, ['Main', 'switch'], '#ffffff', '#a3201a'));
  print(cover, [slotX(2), LABEL_Y, 1.032], label(1, ['Surge']));
  print(cover, [slotX(6, 2), LABEL_Y, 1.032], label(2, ['RCD →'], '#ffffff', '#2b3235'));
  for (const c of circuits) {
    const art = label(1, c.label);
    labels[c.id] = print(cover, [slotX(c.slot), LABEL_Y, 1.032], art);
    let was = false;
    tickers[c.id] = (ticked) => {
      if (ticked !== was) art.redraw(labelArt(c.label, INK, '#fbfbf8', ticked));
      was = ticked;
    };
  }
  const flagged = prints.print(M - 0.02, 0.3, 470, () => {});
  const flag = print(cover, [0, LABEL_Y, 1.034], flagged);
  flag.visible = false;
  function setTripped(id: CircuitId | null) {
    flag.visible = !!id;
    if (!id) return;
    const it = circuits.find((c) => c.id === id)!;
    flag.position.x = slotX(it.slot);
    flagged.redraw((c, w, h) => {
      c.fillStyle = '#ffb445';
      c.fillRect(0, 0, w, h);
      it.label.forEach((t, i) =>
        words(
          c,
          t,
          w / 2,
          h / 2 + (i - (it.label.length - 1) / 2) * 0.118 + 0.005,
          0.118,
          '#1c2326',
          { max: w - 0.02 },
        ),
      );
    });
  }
  // The two circuits that can be added to a board: each has its own blank and
  // label until its breaker slides in.
  const spareArt = label(1, ['Spare'], '#6a7376');
  const guests = (['ev', 'outside'] as const).map((id) => {
    const slot = circuits.find((c) => c.id === id)!.slot;
    return {
      id,
      index: circuits.findIndex((c) => c.id === id),
      blank: blankAt(slot),
      spare: print(cover, [slotX(slot), LABEL_Y, 1.032], spareArt),
      wired: id === 'outside',
    };
  });

  // Soft contact shadows where one moulding sits on another.
  const halo = (
    parent: Object3D,
    w: number,
    h: number,
    spread: number,
    dark: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const c = document.createElement('canvas');
    const k = 40;
    c.width = Math.ceil((w + spread * 4) * k);
    c.height = Math.ceil((h + spread * 4) * k);
    const g = c.getContext('2d')!;
    g.filter = `blur(${spread * k * 0.55}px)`;
    g.fillStyle = `rgba(16,24,24,${dark})`;
    g.beginPath();
    g.roundRect(spread * 2 * k, spread * 2 * k, w * k, h * k, 0.15 * k);
    g.fill();
    const m = new Mesh(
      new PlaneGeometry(w + spread * 4, h + spread * 4),
      new MeshBasicMaterial({
        map: new CanvasTexture(c),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const shadow = halo(unit, W, H, 0.5, 0.62, 0.05, -0.12, 0.012);
  // Door: a domed frame round a smoked window, hinged on the left.
  const D = { w: 4.62, h: 2.72, y: -0.33, z: 1.045 };
  const under = halo(cover, D.w, D.h, 0.16, 0.5, 0.02, D.y - 0.04, 1.034);
  const hinge = group(cover, -D.w / 2, D.y, D.z);
  const door = group(hinge, D.w / 2, 0, 0);
  const pane = { w: 4.3, h: 1.3, r: 0.07, y: RAIL - D.y - 0.17 };
  add(door, plate(D.w, D.h, 0.12, 0.1, 0.05, [pane], 5), mat.cover, 0, 0, 0.27);
  add(door, ring(D.w, D.h, 0.15, 0.05, 0.26, 0.01), mat.cover, 0, 0, 0.015);
  add(door, ring(D.w - 0.16, D.h - 0.16, 0.09, 0.02, 0.02, 0.006), mat.cover, 0, 0, 0.362);
  add(
    door,
    new RoundedBoxGeometry(0.09, 0.62, 0.07, 3, 0.03),
    mat.cover,
    D.w / 2 + 0.01,
    pane.y,
    0.2,
  );
  const smoked = new MeshPhysicalMaterial({
    color: '#27343a',
    transparent: true,
    opacity: 0.2,
    roughness: 0.06,
    envMap: env,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    depthWrite: false,
  });
  smoked.envMapIntensity = 0.5;
  smoked.envMapRotation.y = 2.1;
  const glass = add(
    door,
    new RoundedBoxGeometry(pane.w + 0.1, pane.h + 0.1, 0.035, 2, 0.015),
    smoked,
    0,
    pane.y,
    0.29,
  );
  glass.castShadow = false;
  glass.renderOrder = 5;
  for (const y of [-1, 1])
    add(
      cover,
      new CylinderGeometry(0.055, 0.055, 0.5, 16),
      mat.body,
      -D.w / 2 - 0.03,
      D.y + y * 1.05,
      D.z + 0.02,
    );

  // The business name, printed on the front.
  let name = 'Upstairs Lights',
    area = 'Harrogate';
  const nameWide = 3.4;
  const badge = prints.print(nameWide, 0.6, 300, () => {});
  const drawBadge = () =>
    badge.redraw((c, w, h) => {
      words(c, name, 0.02, h * 0.36, 0.38, '#1c2326', { align: 'left', max: w - 0.04 });
      words(c, `Electricians in ${area}`, 0.025, h * 0.83, 0.135, '#4c565a', {
        align: 'left',
        max: w - 0.04,
        font: '"Reddit Sans"',
      });
    });
  print(door, [-D.w / 2 + 0.24 + nameWide / 2, -0.88, 0.372], badge);

  // The handwritten circuit chart inside the door.
  const CARD = { w: 4.0, h: 0.82 };
  const chart = prints.print(CARD.w, CARD.h, 330, () => {});
  const drawChart = () =>
    chart.redraw((c, w, h) => {
      c.fillStyle = '#fbf8ee';
      c.fillRect(0, 0, w, h);
      words(c, 'Circuit chart', 0.1, 0.12, 0.15, '#1c2326', { align: 'left' });
      words(c, name, w - 0.1, 0.12, 0.13, '#1c2326', { align: 'right', max: 1.9 });
      c.strokeStyle = '#8fa0a4';
      c.lineWidth = 0.007;
      const rows = 3,
        y0 = 0.23,
        rh = (h - y0 - 0.05) / rows;
      const list = [...circuits.slice(3), ...circuits.slice(0, 3)].filter(
        (x) => (x.id !== 'ev' && x.id !== 'outside') || state[x.id] > 0.5,
      );
      for (let i = 0; i <= rows; i++) {
        c.beginPath();
        c.moveTo(0.1, y0 + i * rh);
        c.lineTo(w - 0.1, y0 + i * rh);
        c.stroke();
      }
      list.slice(0, 9).forEach((x, i) => {
        const col = Math.floor(i / rows),
          px = 0.14 + col * ((w - 0.2) / 3);
        const py = y0 + ((i % rows) + 0.55) * rh;
        words(c, `${i + 1}`, px, py, 0.12, '#5b676b', { align: 'left' });
        words(c, x.name, px + 0.14, py, 0.165, '#1b3f86', { align: 'left', font: HAND });
        words(c, x.rating.slice(1) + 'A', px + 0.14 + 0.82, py, 0.14, '#1b3f86', {
          align: 'left',
          font: HAND,
        });
      });
    });
  const card = group(door, 0, -0.87, 0.262);
  card.rotation.y = Math.PI;
  add(card, new RoundedBoxGeometry(CARD.w + 0.06, CARD.h + 0.06, 0.012, 1, 0.004), mat.clip);
  print(card, [0, 0, 0.009], chart);

  // --- The old board ----------------------------------------------------------
  const old = createOldBoard({
    make,
    packed,
    moulded,
    add,
    group,
    prints,
    print,
    woodMap,
    woodN,
    chips,
    top,
  });
  scene.add(old.group);

  // --- State ------------------------------------------------------------------
  // open, lift and explode ease towards their goals; era, ev and outside are
  // set directly, because a timeline on the page paces them.
  const state = { open: 0, lift: 0, explode: 0, era: 0, ev: 0, outside: 1 };
  const EASED = ['open', 'lift', 'explode'] as const;
  const goal = { ...state };
  function setName(next: string, where = area) {
    name = next;
    area = where;
    drawBadge();
    drawChart();
  }
  setName(name);

  const view = { yaw: -0.42, pitch: 0.12, distance: 21, target: new Vector3(0, 0, 0.3) };
  const at = { ...view, target: view.target.clone() };
  let width = 1,
    height = 1;
  function resize(w: number, h: number, ratio: number) {
    width = w;
    height = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  }
  // Puts the view into a box on the page, so HTML layout decides where 3D goes.
  function frameTo(r: { left: number; top: number; width: number; height: number }) {
    camera.aspect = r.width / r.height;
    camera.setViewOffset(r.width, r.height, -r.left, -r.top, width, height);
    camera.updateProjectionMatrix();
  }
  function setCircuit(id: CircuitId | 'main' | 'rcd', on: boolean, now = false) {
    const l = levers[id];
    l.goal = on ? UP : DOWN;
    if (now) {
      l.angle = l.goal;
      l.speed = 0;
    }
  }

  // Highlighting: each part has its own copies of its materials, so one part can
  // warm up like a filament while the rest stay as they are.
  const mcbs = circuits.filter((c) => c.kind === 'mcb').map((c) => breakers[c.id]);
  const rcbos = circuits.filter((c) => c.kind === 'rcbo').map((c) => breakers[c.id]);
  const roots: Record<PartId, Object3D[]> = {
    main: [main],
    surge: [spd],
    rcd: [rcd, ...rcbos],
    breakers: mcbs,
    busbar: [layers.busbar],
    bars: [terminals],
    tails: [layers.tails],
    chart: [card],
  };
  const warm = new Color('#ffbe3a');
  const glowing = (Object.keys(roots) as PartId[]).map((id) => {
    const copies = new Map<Material, MeshStandardMaterial>();
    for (const r of roots[id])
      r.traverse((o) => {
        const m = o as Mesh;
        const was = m.material as MeshStandardMaterial;
        if (!m.isMesh || (was === ink && id !== 'chart')) return;
        let copy = copies.get(was);
        if (!copy) {
          copy = was.clone();
          copy.onBeforeCompile = was.onBeforeCompile;
          copy.customProgramCacheKey = was.customProgramCacheKey;
          copy.emissive = warm;
          copy.emissiveIntensity = 0;
          copies.set(was, copy);
        }
        m.material = copy;
      });
    return { id, level: 0, materials: [...copies.values()] };
  });
  const lit = {} as Record<PartId, number>;
  let active: PartId | null = null;

  // Building the new board: when each piece arrives, as a share of the upgrade.
  const settle = (t: number) => {
    const u = 1 - Math.min(1, Math.max(0, t));
    return 1 - u * u * u * (1 - 1.1 * (1 - u) * u);
  };
  const arrive = (built: number, from: number, to: number) => settle((built - from) / (to - from));
  const row = [main, spd, breakers.shower, breakers.outside, breakers.ev, rcd, ...mcbs];

  function apply() {
    const { open, lift, explode: e, era } = state;
    const built = 1 - era;
    old.pose(built / 0.44);
    unit.visible = built > 0.36;
    if (unit.visible) {
      const b = arrive(built, 0.36, 0.52);
      box.scale.setScalar(0.4 + 0.6 * b);
      box.position.z = (1 - b) * 1.6;
      shadow.visible = b > 0.95;
    }
    const bars = arrive(built, 0.46, 0.6),
      comb = arrive(built, 0.52, 0.64),
      tails = arrive(built, 0.42, 0.56),
      shut = arrive(built, 0.86, 1);
    layers.bars.visible = built > 0.46;
    layers.bars.position.z = (1 - bars) * 2.2;
    layers.busbar.visible = built > 0.52;
    layers.tails.visible = built > 0.42;
    layers.tails.position.z = (1 - tails) * 2.2;
    cover.visible = built > 0.86;
    hinge.rotation.y = -smooth(open) * 1.95;
    under.visible = open < 0.3;
    // The cover comes forward off its screws, then swings away to the left.
    const a = smooth(lift * 2),
      b = smooth(lift * 2 - 1);
    cover.position.set(-b * 6.1, 0, a * 1.5 - b * 1.2 + (1 - shut) * 3.2);
    cover.rotation.y = b * 0.5;
    layers.busbar.position.set(0, -e * 0.55, e * 0.55 + (1 - comb) * 2.2 + lit.busbar * 0.18);
    // Furthest left comes furthest forward, so nothing hides its neighbour.
    row.forEach((g, i) => {
      const t = arrive(built, 0.56 + i * 0.019, 0.68 + i * 0.019);
      g.visible = built > 0.56 + i * 0.019;
      g.position.z = (1 - t) * 2.6;
    });
    for (const g of rcbos) g.position.z += e * 1.75 + lit.rcd * 0.18;
    for (const g of mcbs) g.position.z += e * 0.6 + lit.breakers * 0.18;
    rcd.position.z += e * 1.2 + lit.rcd * 0.18;
    spd.position.z += e * 2.3 + lit.surge * 0.18;
    main.position.z += e * 2.85 + lit.main * 0.18;
    for (const g of guests) {
      const level = state[g.id],
        k = settle(level);
      const it = breakers[g.id];
      it.visible &&= level > 0.01;
      it.position.z += (1 - k) * 2.6;
      it.position.y = RAIL + (1 - k) * 0.5;
      laterTubes[g.id].visible = level > 0.9;
      labels[g.id].visible = level > 0.7;
      g.spare.visible = level <= 0.7;
      g.blank.visible = level < 0.05 && built > 0.8;
      g.blank.position.z = e * 1.75;
      const wired = level > 0.5;
      if (wired !== g.wired) {
        g.wired = wired;
        cableFor(g.index, wired);
        drawChart();
      }
    }
  }

  let stale = true;
  function update(dt: number, jump = false) {
    let moving = false;
    for (const key of ['era', 'ev', 'outside'] as const) {
      if (state[key] !== goal[key]) moving = true;
      state[key] = goal[key];
    }
    for (const g of glowing) {
      const want = g.id === active ? 1 : 0;
      if (g.level !== want) {
        moving = true;
        g.level = jump || Math.abs(want - g.level) < 0.01 ? want : damp(g.level, want, 7, dt);
        for (const m of g.materials)
          m.emissiveIntensity = g.level * (g.id === 'chart' ? 0.16 : 0.34);
      }
      lit[g.id] = g.level;
    }
    for (const key of EASED) {
      const next = jump ? goal[key] : damp(state[key], goal[key], 5, dt);
      if (Math.abs(next - goal[key]) > 0.001) moving = true;
      state[key] = Math.abs(next - goal[key]) < 0.0005 ? goal[key] : next;
    }
    // Levers are sprung: they hurry over the middle, then land with a tick.
    for (const l of Object.values(levers)) {
      if (jump) l.angle = l.goal;
      const pull = (l.goal - l.angle) * 900 - l.speed * 34;
      l.speed += pull * dt;
      l.angle += l.speed * dt;
      const [lo, hi] = [Math.min(UP, DOWN) - 0.02, Math.max(UP, DOWN) + 0.02];
      if (l.angle < lo || l.angle > hi) {
        l.angle = Math.min(hi, Math.max(lo, l.angle));
        l.speed *= -0.22;
      }
      l.pivot.rotation.x = l.angle;
      if (Math.abs(l.speed) > 0.01 || Math.abs(l.goal - l.angle) > 0.002) moving = true;
    }
    // Orbiting doesn't move the light, so shadows are only redrawn when parts do.
    if (moving || stale) renderer.shadowMap.needsUpdate = true;
    stale = moving;
    apply();
    const v = jump ? 1 : 1 - Math.exp(-5 * dt);
    for (const k of ['yaw', 'pitch', 'distance'] as const) at[k] += (view[k] - at[k]) * v;
    at.target.lerp(view.target, v);
    if (at.target.distanceTo(view.target) > 0.002 || Math.abs(at.yaw - view.yaw) > 0.0005)
      moving = true;
    camera.position
      .set(
        Math.sin(at.yaw) * Math.cos(at.pitch),
        Math.sin(at.pitch),
        Math.cos(at.yaw) * Math.cos(at.pitch),
      )
      .multiplyScalar(at.distance)
      .add(at.target);
    camera.lookAt(at.target);
    return moving;
  }
  const spot = (o: Object3D, x: number, y: number, z: number) => {
    const p = new Vector3(x, y, z).applyMatrix4(o.matrixWorld).project(camera);
    return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
  };
  // Where a leader line should touch each part.
  const touch: Record<PartId, () => { x: number; y: number }> = {
    chart: () => spot(card, 0.4, -CARD.h / 2 + 0.06, 0),
    main: () => spot(main, 0, -0.62, 0.8),
    surge: () => spot(spd, 0, 0.62, 0.8),
    rcd: () => spot(breakers.shower, 0, 0.62, 0.8),
    breakers: () => spot(breakers.cooker, 0.1, 0.12, NOSE),
    busbar: () => spot(layers.busbar, slotX(13) + 0.05, barY, 0.56),
    bars: () => spot(terminals, mid + 0.85, NEUTRAL.y, NEUTRAL.z + 0.08),
    tails: () => spot(layers.tails, slotX(0, 2), 2.3, 0.2),
  };
  const pickable = () =>
    circuits.filter((c) => (c.id !== 'ev' && c.id !== 'outside') || state[c.id] > 0.5);
  return {
    renderer,
    view,
    state,
    goal,
    resize,
    frameTo,
    setName,
    setCircuit,
    setTripped,
    update,
    render: () => renderer.render(scene, camera),
    // Marks circuits as tested, with a tick on the label.
    tick: (done: readonly CircuitId[]) =>
      circuits.forEach((c) => tickers[c.id](done.includes(c.id))),
    light: (id: PartId | null) => void (active = id),
    touch: (id: PartId) => touch[id](),
    // Where a breaker's lever sits on the page, in canvas pixels.
    at: (id: CircuitId) => spot(breakers[id], 0, 0.3, NOSE + 0.12),
    // The breaker a tap was meant for: the nearest one, from its top screw down
    // to its label, with some room for fingers.
    pick(x: number, y: number): CircuitId | null {
      if (state.era > 0.02) return null;
      let best: CircuitId | null = null,
        near = Infinity;
      for (const c of pickable()) {
        const up = spot(breakers[c.id], 0, 0.6, NOSE),
          down = spot(breakers[c.id], 0, -0.75, NOSE);
        if (y < up.y - 14 || y > down.y + 14) continue;
        const middle = up.x + ((down.x - up.x) * (y - up.y)) / (down.y - up.y);
        const d = Math.abs(x - middle);
        if (d < near) [near, best] = [d, c.id];
      }
      const pitch = Math.abs(
        spot(breakers.cooker, 0, 0, NOSE).x - spot(breakers.kitchen, 0, 0, NOSE).x,
      );
      return near < Math.max(16, pitch * 0.62) ? best : null;
    },
    // Compile everything and upload the pictures before anyone is looking.
    async prepare() {
      const seen: [Object3D, boolean][] = [];
      scene.traverse((o) => {
        seen.push([o, o.visible]);
        o.visible = true;
      });
      await renderer.compileAsync(scene, camera).catch(() => undefined);
      scene.traverse((o) => {
        const m = (o as Mesh).material as MeshStandardMaterial | undefined;
        for (const t of [m?.map, m?.normalMap]) if (t) renderer.initTexture(t);
      });
      for (const [o, was] of seen) o.visible = was;
    },
    dispose() {
      renderer.dispose();
      env.dispose();
    },
  };
}
export type BoardScene = Awaited<ReturnType<typeof createBoardScene>>;
