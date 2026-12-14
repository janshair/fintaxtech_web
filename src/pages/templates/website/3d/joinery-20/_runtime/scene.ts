// Scribe & Shaving: one piece of furniture on a plinth, made of real boards.
// The camera is set so one world unit is one CSS pixel at z = 0; the piece is
// placed and scaled over whichever HTML box it belongs to. See wood.ts for the
// texture credits.
import {
  Box3,
  Raycaster,
  Vector2,
  BufferGeometry,
  Color,
  DirectionalLight,
  EquirectangularReflectionMapping,
  Float32BufferAttribute,
  Group,
  Object3D,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  VSMShadowMap,
  CanvasTexture,
  PlaneGeometry,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PIECES, type Built, type Layer, type Options, type Part, type PieceId } from './pieces';
import { Dust } from './dust';
import {
  SPECIES,
  applyFinish,
  averageColour,
  createWoodUniforms,
  woodMaterial,
  woodTexture,
  type Finish,
  type Species,
  type WoodUniforms,
} from './wood';
import type { V3 } from './boards';

// x, y: screen offset (CSS px); fx, fy, fz: the point in the piece (cm) the
// view turns about and centres on.
export type Pose = {
  x: number;
  y: number;
  scale: number;
  spin: number;
  tilt: number;
  visible: number;
  fx: number;
  fy: number;
  fz: number;
  zoom: number; // telephoto for close-ups, so near parts never reach the camera
};
type Live = {
  part: Part;
  group: Group;
  hinge?: Group;
  meshes: Mesh[];
  land: number; // 0 → 1 while it slides home
  start: number; // seconds after the assembly began
  puffed: boolean;
  move?: V3; // close-up: how far it pulls away at slide 1
};
type Mat = 'wood' | 'keep' | 'brass' | 'iron' | 'cloth';

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
// A small overshoot as a joint pulls home.
const settle = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return 1 + 2.4 * Math.pow(c - 1, 3) + 1.4 * Math.pow(c - 1, 2);
};

export class Workshop {
  renderer: WebGLRenderer;
  scene = new Scene();
  camera = new PerspectiveCamera(22, 1, 1, 10);
  world = new Group(); // placed over an HTML box
  holder = new Group(); // spin and tilt
  pivot = new Group(); // moves the focus point to the turning centre
  piece = new Group();
  pose: Pose = { x: 0, y: 0, scale: 2, spin: -0.5, tilt: 0.16, visible: 0, fx: 0, fy: 80, fz: 0, zoom: 1 };
  look = { explode: 0, joints: 0, open: 0, slide: 0, active: '' as Layer | '' };
  uniforms: WoodUniforms;
  id: PieceId = 'alcove';
  options: Options = { ...PIECES.alcove.max };
  private width = 1;
  private height = 1;
  private live: Live[] = [];
  private built?: Built;
  private sketch?: LineSegments;
  private plinth: Mesh;

  private sun = new DirectionalLight('#fff0dc', 3.8);
  private hemi = new HemisphereLight('#fff9f0', '#9a876c', 0.36);
  private fill = new DirectionalLight('#f3f1ec', 0.7);
  // Wood materials, one per layer of the piece and per kind (painted or
  // left as timber), so the exploded view can light up one layer at a time.
  private woods = new Map<string, MeshPhysicalMaterial>();
  private others: Record<'brass' | 'iron' | 'cloth', Material>;
  private dust: Dust;
  private mark: { canvas: HTMLCanvasElement; texture: CanvasTexture; mesh: Mesh; name: string; area: string };
  private lastSlide = 0;
  private species: Species = 'oak';
  private textures: Partial<Record<Species, Texture>> = {};
  private assembleAt = -1;
  private clock = 0;
  private fadeGoal = 0;
  private small: boolean;
  private base: string;

  constructor(
    public el: HTMLCanvasElement,
    opts: { mobile: boolean; base: string; accent: string; plinth: string; ink: string; font: string },
  ) {
    this.small = opts.mobile;
    this.base = opts.base;
    const r = (this.renderer = new WebGLRenderer({
      canvas: el,
      antialias: !opts.mobile || devicePixelRatio < 2,
      alpha: true,
      powerPreference: 'high-performance',
    }));
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = NeutralToneMapping;
    r.toneMappingExposure = 0.98;
    r.shadowMap.enabled = true;
    r.shadowMap.type = VSMShadowMap;
    r.setClearColor(0x000000, 0);
    this.uniforms = createWoodUniforms(opts.accent);

    this.scene.add(this.hemi, this.fill, this.world);
    this.world.add(this.sun, this.sun.target, this.holder);
    this.holder.add(this.pivot);
    this.pivot.add(this.piece);
    this.sun.castShadow = true;
    const map = opts.mobile ? 1024 : 2048;
    this.sun.shadow.mapSize.set(map, map);
    // Soft daylight: a blurred variance shadow map.
    this.sun.shadow.radius = 9;
    this.sun.shadow.blurSamples = 16;
    this.fill.position.set(0.6, 0.15, 1);

    this.plinth = new Mesh(
      new RoundedBoxGeometry(1, 1, 1, 4, 0.06),
      new MeshStandardMaterial({ color: opts.plinth, roughness: 0.95, envMapIntensity: 0.4 }),
    );
    this.plinth.receiveShadow = true;
    this.pivot.add(this.plinth);

    this.others = {
      brass: new MeshStandardMaterial({ color: '#b48a4e', metalness: 1, roughness: 0.32, envMapIntensity: 1.2 }),
      iron: new MeshStandardMaterial({ color: '#2b2b2b', metalness: 0.8, roughness: 0.5 }),
      cloth: new MeshStandardMaterial({ color: '#c8bca6', roughness: 1, envMapIntensity: 0.3 }),
    };
    this.sketchMat = new LineBasicMaterial({ color: opts.ink, transparent: true, opacity: 0.42, depthWrite: false });
    this.dust = new Dust();
    this.pivot.add(this.dust.points);

    // The maker's mark, burnt into the wood: the business name on a canvas.
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 256;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const mesh = new Mesh(
      new PlaneGeometry(12, 4),
      new MeshStandardMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    );
    mesh.receiveShadow = true;
    this.mark = { canvas, texture, mesh, name: '', area: '' };
    this.font = opts.font;
  }
  private font: string;

  // Draws the maker's mark: the name between two rules, scorched at the edges.
  setMark(name: string, area: string) {
    const m = this.mark;
    if (m.name === name && m.area === area) return;
    m.name = name;
    m.area = area;
    const c = m.canvas.getContext('2d')!;
    const W = m.canvas.width,
      H = m.canvas.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = c.strokeStyle = 'rgb(46, 24, 10)';
    c.shadowColor = 'rgba(46, 24, 10, 0.7)';
    c.shadowBlur = 7;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let size = 104;
    const text = name.toUpperCase();
    do {
      c.font = `800 ${size}px ${this.font}`;
      size -= 4;
    } while (c.measureText(text).width > W - 70 && size > 30);
    c.fillText(text, W / 2, H * 0.47, W - 60);
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(40, 22);
    c.lineTo(W - 40, 22);
    c.moveTo(40, H - 34);
    c.lineTo(W - 40, H - 34);
    c.stroke();
    c.font = `600 30px ${this.font}`;
    c.fillText(area.toUpperCase(), W / 2, H - 34, W * 0.6);
    // Knock the area's line back out round the words, as a branding iron would.
    m.texture.needsUpdate = true;
  }
  private sketchMat: LineBasicMaterial;
  bounds: [V3, V3] = [
    [-1, 0, -1],
    [1, 1, 1],
  ];
  whole: [V3, V3] = this.bounds;

  // Loads the first timber and the studio light, then builds the materials.
  async load(species: Species = 'oak') {
    const [tex, env] = await Promise.all([
      woodTexture(this.base, species, this.small),
      new TextureLoader().loadAsync(this.base + 'wood/studio-512.webp'),
    ]);
    env.mapping = EquirectangularReflectionMapping;
    env.colorSpace = SRGBColorSpace;
    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromEquirectangular(env).texture;
    this.scene.environmentIntensity = 0.5;
    env.dispose();
    pmrem.dispose();
    this.textures[species] = tex;
    this.species = species;
    this.setUniformsFor('A', species, tex);
    this.setUniformsFor('B', species, tex);
    this.dust.setColour(averageColour(tex).lerp(new Color('#fff4e2'), 0.45));
  }

  private material(kind: Mat, layer: Layer): Material {
    if (kind !== 'wood' && kind !== 'keep') return this.others[kind];
    const key = kind + ':' + layer;
    let m = this.woods.get(key);
    if (!m) {
      const tex = this.textures[this.species]!;
      m = woodMaterial(this.uniforms, tex, { paintable: kind === 'wood' });
      applyFinish([m], this.uniforms, this.finish);
      this.woods.set(key, m);
    }
    return m;
  }
  private finish: Finish = 'oiled';

  private setUniformsFor(slot: 'A' | 'B', species: Species, tex: Texture) {
    const s = SPECIES[species];
    const u = this.uniforms;
    u[`tint${slot}`].value.set(s.tint);
    u[`end${slot}`].value.copy(averageColour(tex)).multiply(new Color(s.tint)).lerp(new Color(s.end), 0.5).multiplyScalar(0.72);
    u[`rings${slot}`].value = s.rings;
    u[`rays${slot}`].value = s.rays;
    u[`repeat${slot}`].value = 1 / s.size;
    if (slot === 'B') u.mapB.value = tex;
  }

  // Cross-fades the grain to another timber.
  async setSpecies(species: Species, instant = false) {
    if (species === (this.pendingSpecies ?? this.species)) return;
    this.pendingSpecies = species;
    const tex = (this.textures[species] ??= await woodTexture(this.base, species, this.small));
    if (species !== this.pendingSpecies) return; // asked for another since
    this.setUniformsFor('B', species, tex);
    this.uniforms.fade.value = instant ? 1 : 0;
    this.fadeGoal = 1;
    if (instant) this.finishFade();
  }
  private pendingSpecies?: Species;
  private finishFade() {
    const species = this.pendingSpecies!;
    const tex = this.textures[species]!;
    this.setUniformsFor('A', species, tex);
    for (const m of this.woods.values()) {
      m.map = tex;
      m.bumpMap = tex;
    }
    this.dust.setColour(averageColour(tex).lerp(new Color('#fff4e2'), 0.45));
    this.uniforms.fade.value = 0;
    this.fadeGoal = 0;
    this.species = species;
    this.pendingSpecies = undefined;
  }

  setPaint(colour: string | null) {
    if (colour && this.paintColour !== colour) {
      this.paintColour = colour;
      this.uniforms.paint.value.set(colour);
    }
    this.paintGoal = colour ? 1 : 0;
  }
  private paintGoal = 0;
  private paintColour = '';
  setFinish(finish: Finish) {
    if (finish === this.finish) return;
    this.finish = finish;
    applyFinish([...this.woods.values()], this.uniforms, finish);
  }

  // Builds (or rebuilds) the piece. assemble: boards slide in one by one.
  setPiece(id: PieceId, options: Partial<Options>, assemble = false) {
    const changed = id !== this.id || !this.built;
    this.id = id;
    this.options = { ...PIECES[id].max, ...options };
    for (const l of this.live) l.meshes.forEach((m) => m.geometry.dispose());
    this.mark.mesh.removeFromParent();
    this.piece.clear();
    this.live = [];
    const built = (this.built = PIECES[id].build(this.options));
    const moves = new Map((built.closeup?.moves ?? []).map((m) => [m.id, m.by]));
    for (const part of built.parts) {
      const group = new Group();
      group.position.set(...part.at);
      let parent: Group = group;
      let hinge: Group | undefined;
      if (part.hinge) {
        hinge = new Group();
        group.add(hinge);
        parent = hinge;
      }
      const meshes = part.meshes.map((m) => {
        const mesh = new Mesh(m.geo, this.material(m.mat ?? 'wood', part.layer));
        mesh.position.set(...m.at);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      });
      if (part.id === built.mark.part) {
        this.mark.mesh.position.set(...built.mark.at);
        this.mark.mesh.rotation.set(0, built.mark.turn, 0);
        group.add(this.mark.mesh);
      }
      this.piece.add(group);
      this.live.push({ part, group, hinge, meshes, land: assemble ? 0 : 1, start: 0, puffed: !assemble, move: moves.get(part.id) });
    }
    if (assemble) this.startAssembly();
    // Pencil sketch of the space it goes in.
    if (this.sketch) {
      this.sketch.geometry.dispose();
      this.pivot.remove(this.sketch);
      this.sketch = undefined;
    }
    if (built.sketch.length) {
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(built.sketch, 3));
      this.sketch = new LineSegments(g, this.sketchMat);
      this.pivot.add(this.sketch);
    }
    if (!changed) return;
    // Framing and the plinth come from the largest size of this piece, so
    // nothing jumps while it is resized.
    const frame = (this.frames[id] ??= this.measure(id));
    this.bounds = frame.bounds;
    this.whole = frame.whole;
    const [lo, hi] = frame.piece;
    const pw = hi[0] - lo[0] + 24,
      pd = hi[2] - lo[2] + 22;
    this.plinth.position.set((lo[0] + hi[0]) / 2, -3.5, (lo[2] + hi[2]) / 2);
    this.plinth.geometry.dispose();
    this.plinth.geometry = new RoundedBoxGeometry(pw, 7, pd, 4, 1.4);
  }
  private frames: Partial<Record<PieceId, { bounds: [V3, V3]; whole: [V3, V3]; piece: [V3, V3] }>> = {};
  private measure(id: PieceId) {
    const b = PIECES[id].build(PIECES[id].max);
    const piece = b.bounds;
    // Everything the camera may need: the piece with its sketch...
    const lo = [...piece[0]] as V3,
      hi = [...piece[1]] as V3;
    for (let i = 0; i < b.sketch.length; i += 3)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], b.sketch[i + k]);
        hi[k] = Math.max(hi[k], b.sketch[i + k]);
      }
    lo[1] = Math.min(lo[1], -9);
    // ...and fully pulled apart, on its plinth.
    const wlo = [...piece[0]] as V3,
      whi = [...piece[1]] as V3;
    wlo[1] = -7;
    wlo[0] -= 12;
    whi[0] += 12;
    wlo[2] -= 11;
    whi[2] += 11;
    for (const p of b.parts)
      for (let k = 0; k < 3; k++) {
        wlo[k] = Math.min(wlo[k], p.at[k] + p.explode[k] - 4);
        whi[k] = Math.max(whi[k], p.at[k] + p.explode[k] + 4);
      }
    b.parts.forEach((p) => p.meshes.forEach((m) => m.geo.dispose()));
    return { bounds: [lo, hi] as [V3, V3], whole: [wlo, whi] as [V3, V3], piece };
  }

  // The space the piece takes now, as built (for framing it at this size).
  current(): [V3, V3] {
    const [lo, hi] = this.built!.bounds;
    return [
      [lo[0] - 12, -7, lo[2] - 11],
      [hi[0] + 12, hi[1], hi[2] + 11],
    ];
  }
  // The joint close-up, if this piece has one.
  closeup(): [V3, V3] | undefined {
    const c = this.built?.closeup;
    if (!c) return;
    return [
      [c.focus[0] - c.half[0], c.focus[1] - c.half[1], c.focus[2] - c.half[2]],
      [c.focus[0] + c.half[0], c.focus[1] + c.half[1], c.focus[2] + c.half[2]],
    ];
  }

  private startAssembly() {
    const orders = [...new Set(this.live.map((l) => l.part.order))].sort((a, b) => a - b);
    const step = Math.min(0.26, 1.5 / Math.max(1, orders.length));
    for (const l of this.live) {
      l.land = 0;
      l.start = orders.indexOf(l.part.order) * step;
    }
    this.assembleAt = this.clock;
  }
  skipAssembly() {
    for (const l of this.live) l.land = 1;
    this.assembleAt = -1;
  }
  assembling() {
    return this.assembleAt >= 0;
  }

  resize(w: number, h: number, dpr: number) {
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    cam.position.set(0, 0, h / 2 / Math.tan((cam.fov * Math.PI) / 360));
    cam.near = cam.position.z * 0.2;
    cam.far = cam.position.z * 2.4;
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  }

  // Screen placement that fits bounds inside a w×h box, centred on 0,0.
  fit(
    bounds: [V3, V3],
    w: number,
    h: number,
    tilt: number,
    spin: number,
    share: number,
    whole: [V3, V3] = this.whole,
  ) {
    const c = [0, 1, 2].map((k) => (bounds[0][k] + bounds[1][k]) / 2) as V3;
    const b = bounds.map((p) => p.map((v, k) => v - c[k])) as [V3, V3];
    const cs = Math.cos(spin),
      sn = Math.sin(spin),
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    const Dz0 = this.camera.position.z || 1e6;
    let zoom = 1,
      deep = 0;
    let scale = 1,
      x0 = 0,
      x1 = 0,
      y0 = 0,
      y1 = 0;
    for (let pass = 0; pass < 4; pass++) {
      x0 = y0 = Infinity;
      x1 = y1 = -Infinity;
      deep = 0;
      for (const x of [b[0][0], b[1][0]])
        for (const z of [b[0][2], b[1][2]])
          for (const y of [b[0][1], b[1][1]]) {
            const rx = x * cs + z * sn;
            const rz = -x * sn + z * cs;
            const sy = y * ct - rz * st;
            const depth = (y * st + rz * ct) * scale;
            deep = Math.max(deep, Math.abs(depth));
            const near = pass ? Dz0 / Math.max(Dz0 * 0.2, Dz0 - depth / zoom) : 1;
            x0 = Math.min(x0, rx * near);
            x1 = Math.max(x1, rx * near);
            y0 = Math.min(y0, sy * near);
            y1 = Math.max(y1, sy * near);
          }
      scale = Math.min(h / (y1 - y0), w / (x1 - x0)) * share;
      // Anything reaching more than a third of the way to the camera: zoom
      // in from further back instead.
      // Also count the rest of the piece, which may run past the box.
      if (pass) {
        for (const x of [whole[0][0] - c[0], whole[1][0] - c[0]])
          for (const z of [whole[0][2] - c[2], whole[1][2] - c[2]])
            for (const y of [whole[0][1] - c[1], whole[1][1] - c[1]]) {
              const rz = -x * sn + z * cs;
              deep = Math.max(deep, (y * st + rz * ct) * scale);
            }
        zoom = Math.max(1, deep / (Dz0 * 0.34));
      }
    }
    return {
      scale,
      x: (-scale * (x0 + x1)) / 2,
      y: (-scale * (y0 + y1)) / 2,
      fx: c[0],
      fy: c[1],
      fz: c[2],
      zoom,
    };
  }

  // Moves everything towards the goal; returns true while anything moves.
  update(dt: number, goal: Pose, k = 9) {
    this.clock += dt;
    const p = this.pose;
    let moving = false;
    for (const key of ['x', 'y', 'scale', 'spin', 'tilt', 'visible', 'fx', 'fy', 'fz', 'zoom'] as const) {
      const before = p[key];
      p[key] = damp(p[key], goal[key], key === 'visible' ? 6 : k, dt);
      if (Math.abs(p[key] - goal[key]) > (key === 'scale' ? 0.0005 : 0.002)) moving = true;
      else p[key] = goal[key];
      if (before !== p[key]) moving = true;
    }
    // Zoom narrows the lens and shrinks the world by the same amount, so
    // positions on screen do not change.
    if (this.camera.zoom !== p.zoom) {
      this.camera.zoom = p.zoom;
      this.camera.updateProjectionMatrix();
    }
    this.world.position.set(p.x / p.zoom, p.y / p.zoom, 0);
    this.world.scale.setScalar(p.scale / p.zoom);
    this.holder.rotation.set(p.tilt, p.spin, 0, 'XYZ');
    this.pivot.position.set(-p.fx, -p.fy, -p.fz);
    this.world.visible = p.visible > 0.01;

    // Sun: fixed to the viewer, warm, from the upper left.
    const [lo, hi] = this.bounds;
    const R = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 0.62;
    this.sun.position.set(-0.75 * R, 1.25 * R, 0.5 * R);
    this.sun.target.position.set(0, 0, 0);
    const sc = this.sun.shadow.camera;
    const ws = p.scale / p.zoom;
    const ext = R * 1.1 * ws;
    if (sc.right !== ext) {
      sc.left = sc.bottom = -ext;
      sc.right = sc.top = ext;
      sc.near = 0.1 * ws;
      sc.far = R * 3 * ws;
      sc.updateProjectionMatrix();
      this.sun.shadow.bias = -0.0004;
      this.sun.shadow.normalBias = 0.06 * ws;
    }

    // Assembly: boards slide in along their explode direction and settle,
    // with a puff of sawdust as each joint closes.
    const t = this.assembleAt >= 0 ? this.clock - this.assembleAt : Infinity;
    let busy = false;
    const slide = this.look.slide;
    for (const l of this.live) {
      if (l.land < 1) {
        l.land = Math.min(1, Math.max(0, (t - l.start) / 0.42));
        busy = busy || l.land < 1;
      }
      if (!l.puffed && l.land > 0.8) {
        l.puffed = true;
        for (const j of l.part.joints ?? []) this.dust.burst(j, 10);
      }
      const e = l.part.explode;
      const into = (1 - settle(l.land)) * 2.6 + this.look.explode;
      const mv = l.move ?? [0, 0, 0];
      const pull = l.part.pull ?? [0, 0, 0];
      const open = this.look.open;
      const a = l.part.at;
      l.group.position.set(
        a[0] + e[0] * into + mv[0] * slide + pull[0] * open,
        a[1] + e[1] * into + mv[1] * slide + pull[1] * open,
        a[2] + e[2] * into + mv[2] * slide + pull[2] * open,
      );
      // A part lifted right out of the close-up (the table top) goes, shadow and all.
      const away = l.move && Math.hypot(...l.move) > 50 && slide > 0.2;
      l.group.visible = (l.land > 0 || this.assembleAt < 0) && !away;
      if (l.hinge && l.part.hinge) {
        const ang = l.part.hinge.angle * open * 1.75;
        l.hinge.rotation.set(l.part.hinge.axis === 0 ? ang : 0, l.part.hinge.axis === 1 ? ang : 0, 0);
      }
    }
    // A joint sliding home in the close-up: one puff when it closes.
    const c = this.built?.closeup;
    if (c && this.lastSlide > 0.06 && slide <= 0.015) this.dust.burst(c.focus, 16);
    this.lastSlide = slide;
    // The layer being talked about lights up.
    for (const [key, m] of this.woods) {
      const own = m.userData.own as { glow: { value: number } };
      const goal = this.look.active && key.endsWith(':' + this.look.active) ? 1 : 0;
      if (Math.abs(own.glow.value - goal) > 0.002) {
        own.glow.value = damp(own.glow.value, goal, 8, dt);
        moving = true;
      } else own.glow.value = goal;
    }
    if (this.dust.step(dt, this.pose.scale * this.renderer.getPixelRatio())) moving = true;
    // The mark is burnt into bare wood: paint covers it.
    (this.mark.mesh.material as MeshStandardMaterial).opacity = 0.86 * (1 - this.uniforms.paintMix.value * 0.9);
    if (this.assembleAt >= 0 && !busy) this.assembleAt = -1;
    moving = moving || busy;

    this.sketchMat.opacity = 0.42 * (1 - Math.min(1, this.look.explode * 1.6));
    if (this.sketch) this.sketch.visible = this.sketchMat.opacity > 0.01;

    // Grain cross-fade and paint.
    const u = this.uniforms;
    if (this.fadeGoal > 0) {
      u.fade.value = Math.min(1, u.fade.value + dt / 0.45);
      if (u.fade.value >= 1) this.finishFade();
      moving = true;
    }
    if (Math.abs(u.paintMix.value - this.paintGoal) > 0.002) {
      u.paintMix.value = damp(u.paintMix.value, this.paintGoal, 7, dt);
      moving = true;
    } else u.paintMix.value = this.paintGoal;
    if (Math.abs(u.joints.value - this.look.joints) > 0.002) {
      u.joints.value = damp(u.joints.value, this.look.joints, 8, dt);
      moving = true;
    } else u.joints.value = this.look.joints;
    return moving;
  }

  // Screen points (CSS px) for each layer label, or null where this piece
  // has no such layer (a wardrobe with no drawers).
  private toScreen(v: Vector3) {
    const c = v.clone().project(this.camera);
    return { x: ((c.x + 1) / 2) * this.width, y: ((1 - c.y) / 2) * this.height };
  }

  // The middle of each layer's parts, on screen: puts the labels in order.
  layerPoints(layers: string[]) {
    this.world.updateMatrixWorld();
    const box = new Box3(),
      v = new Vector3(),
      c = new Vector3();
    return layers.map((layer) => {
      const ls = this.live.filter((l) => l.part.layer === layer && l.group.visible);
      if (!ls.length) return null;
      v.set(0, 0, 0);
      for (const l of ls) v.add(box.setFromObject(l.group).getCenter(c));
      return this.toScreen(v.divideScalar(ls.length));
    });
  }

  // Where each leader line lands: a point on one of the layer's own parts that
  // the camera can see, as level with its label (at want[i]) as possible and
  // not far into the piece. Each part offers a grid of points across its
  // middle; the best few are checked with a ray from the camera, so a dot never
  // lands on a part that is hidden behind another.
  private ray = new Raycaster();
  layerAnchors(layers: string[], want: number[], column: number) {
    this.world.updateMatrixWorld();
    const shown = this.live.filter((l) => l.group.visible);
    const targets = shown.map((l) => l.group);
    const box = new Box3(),
      c = new Vector3(),
      p = new Vector3(),
      ndc = new Vector2();
    const sees = (group: Group, s: { x: number; y: number }) => {
      ndc.set((s.x / this.width) * 2 - 1, 1 - (s.y / this.height) * 2);
      this.ray.setFromCamera(ndc, this.camera);
      let o = this.ray.intersectObjects(targets, true)[0]?.object as Object3D | null | undefined;
      while (o && o !== group) o = o.parent;
      return !!o;
    };
    const steps = [0.1, 0.3, 0.5, 0.7, 0.9];
    return layers.map((layer, i) => {
      const options: { x: number; y: number; score: number; group: Group }[] = [];
      for (const l of shown) {
        if (l.part.layer !== layer) continue;
        box.setFromObject(l.group).getCenter(c);
        for (const u of steps)
          for (const v of steps) {
            p.set(box.min.x + (box.max.x - box.min.x) * u, box.min.y + (box.max.y - box.min.y) * v, c.z);
            const s = this.toScreen(p);
            options.push({ ...s, score: Math.abs(s.y - want[i]) + 0.35 * Math.max(0, column - s.x), group: l.group });
          }
      }
      if (!options.length) return null;
      options.sort((a, b) => a.score - b.score);
      const best = options.find((o) => sees(o.group, o)) ?? options[0];
      return { x: best.x, y: best.y };
    });
  }

  // clip: a screen box (CSS px) to draw inside, for the hero's close-up.
  render(clip?: { left: number; top: number; width: number; height: number }) {
    const r = this.renderer;
    if (!clip) {
      r.autoClear = true;
      r.setScissorTest(false);
      r.render(this.scene, this.camera);
      return;
    }
    r.setScissorTest(false);
    r.clear();
    r.setScissor(clip.left, this.height - clip.top - clip.height, clip.width, clip.height);
    r.setScissorTest(true);
    r.autoClear = false;
    r.render(this.scene, this.camera);
    r.setScissorTest(false);
    r.autoClear = true;
  }
  async prepare() {
    await this.renderer.compileAsync(this.scene, this.camera);
    this.render();
  }
  dispose() {
    this.scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
    });
    this.woods.forEach((m) => m.dispose());
    Object.values(this.others).forEach((m) => m.dispose());
    this.mark.texture.dispose();
    this.dust.dispose();
    Object.values(this.textures).forEach((t) => t?.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
