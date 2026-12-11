// Steady On: the road island. A round tabletop tile with a mini roundabout, a
// loop road over a little hill, a layby, a junction into a small car park and
// one learner hatchback. Everything is built in code: no models, textures or
// HDRIs are downloaded.
//
// Axes: x east, z south, y up. Traffic keeps LEFT. A heading h is the angle of
// travel in the x/z plane, direction (cos h, sin h); the left-hand side of a
// car with heading h is (sin h, -cos h). Roundabouts run clockwise from above.
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const RED = '#e2382d'; // L-plate red: the plates are always this colour
export const AMBER = '#f6a623';
const C = {
  road: '#4a5157',
  line: '#f7f5ef',
  kerb: '#d9d6cc',
  grass: '#acd39b',
  grassDeep: '#7fbf6e',
  plinth: '#f7f3ea',
  car: '#fbfaf6',
  glass: '#26323b',
  tyre: '#24272a',
  hub: '#c7ccd0',
  cone: '#ff6a2b',
  trunk: '#a8754f',
  leafA: '#4fa863',
  leafB: '#6cc073',
  trim: '#2d3136',
  cabin: '#3a3f45',
  seat: '#4b5158',
};

export const ISLAND_R = 12;
export const LANE = 0.6; // lane centre from the road centreline
export const ROAD_W = 2.4;
export const RB_R = 3.4; // roundabout tarmac
export const RB_LANE = 2.2; // where cars circulate
const DOME_R = 0.72;
export const Y_ROAD = 0.03;
const Y_LINE = 0.045;
const Y_KERB = 0.11;
const KERB = 0.16;
export const EAST_END = 11.85;
export const SOUTH_END = 11.85;
export const PARK = { x0: 3.5, x1: 8.7, z0: 2.7, z1: 8.0 };
export const BAYS = [3.95, 5.25, 6.55, 7.85]; // bay line x positions
export const BAY_Z = [2.85, 5.0];
export const SIDE_Z = 6.5; // side road into the car park, off the south arm
// Layby on the westbound (south) side of the east arm, for parallel parking.
export const LAYBY = { x0: 5.5, x1: 10.5, z: 2.42, park: 1.78, cones: [6.05, 9.95] };
// A gentle hill under the north side of the loop road, for hill starts.
const HILL = { x: -3.4, z: -7.9, rx: 4.6, rz: 2.8, h: 1.15 };

export function hillY(x: number, z: number) {
  const d = Math.hypot((x - HILL.x) / HILL.rx, (z - HILL.z) / HILL.rz);
  return d >= 1 ? 0 : (HILL.h * (Math.cos(Math.PI * d) + 1)) / 2;
}

// ---------- paths ----------

export type P2 = { x: number; z: number };

// A turtle that lays down a dense polyline of straights and arcs.
export class Turtle {
  pts: P2[] = [];
  constructor(
    public x: number,
    public z: number,
    public h: number,
  ) {
    this.pts.push({ x, z });
  }
  fwd(d: number) {
    const n = Math.max(2, Math.ceil(d / 0.2));
    for (let i = 1; i <= n; i++)
      this.pts.push({
        x: this.x + (Math.cos(this.h) * d * i) / n,
        z: this.z + (Math.sin(this.h) * d * i) / n,
      });
    this.x += Math.cos(this.h) * d;
    this.z += Math.sin(this.h) * d;
    return this;
  }
  // deg > 0 turns left, deg < 0 turns right.
  turn(r: number, deg: number) {
    const a = (deg * Math.PI) / 180;
    const side = Math.sign(a);
    const cx = this.x + Math.sin(this.h) * side * r,
      cz = this.z - Math.cos(this.h) * side * r;
    const start = Math.atan2(this.z - cz, this.x - cx);
    const n = Math.max(4, Math.ceil((Math.abs(a) * r) / 0.15));
    for (let i = 1; i <= n; i++) {
      const t = start - (a * i) / n;
      this.pts.push({ x: cx + Math.cos(t) * r, z: cz + Math.sin(t) * r });
    }
    const end = start - a;
    this.x = cx + Math.cos(end) * r;
    this.z = cz + Math.sin(end) * r;
    this.h -= a;
    return this;
  }
  to(x: number) {
    // Straight on until x (for east/west headings).
    return this.fwd(Math.abs(x - this.x));
  }
}

// Offset a polyline sideways: positive = to the left of travel.
export function offset(pts: P2[], d: number): P2[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz) || 1;
    return { x: p.x + (dz / l) * d, z: p.z + (-dx / l) * d };
  });
}

// Point on a roundabout circle: t = 0 north, 90° east, 180° south, 270° west.
// Increasing t is clockwise seen from above.
export function rbPoint(t: number, r = RB_LANE): P2 {
  return { x: r * Math.sin(t), z: -r * Math.cos(t) };
}

// A path the car can follow: cumulative length, position, heading.
export class Route {
  s: number[] = [0];
  length = 0;
  constructor(public pts: P2[]) {
    // Drop duplicate points so headings never come out of a zero-length step.
    this.pts = pts.filter(
      (p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z) > 1e-4,
    );
    for (let i = 1; i < this.pts.length; i++) {
      this.length += Math.hypot(
        this.pts[i].x - this.pts[i - 1].x,
        this.pts[i].z - this.pts[i - 1].z,
      );
      this.s.push(this.length);
    }
  }
  at(d: number) {
    d = Math.min(Math.max(d, 0), this.length);
    let lo = 0,
      hi = this.s.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.s[m] <= d) lo = m;
      else hi = m;
    }
    const a = this.pts[lo],
      b = this.pts[hi];
    const t = (d - this.s[lo]) / (this.s[hi] - this.s[lo] || 1);
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      h: Math.atan2(b.z - a.z, b.x - a.x),
    };
  }
  // Distance along the route of the point nearest (x, z).
  near(x: number, z: number) {
    let best = 0,
      bd = Infinity;
    for (let i = 0; i < this.pts.length; i++) {
      const d = Math.hypot(this.pts[i].x - x, this.pts[i].z - z);
      if (d < bd) {
        bd = d;
        best = this.s[i];
      }
    }
    return best;
  }
  reversed() {
    return new Route([...this.pts].reverse());
  }
}

// Smooth a polyline with Chaikin corner cutting (keeps the ends when open).
export function smooth(pts: P2[], rounds = 2, closed = false): P2[] {
  let out = pts;
  for (let r = 0; r < rounds; r++) {
    const next: P2[] = closed ? [] : [out[0]];
    const n = closed ? out.length : out.length - 1;
    for (let i = 0; i < n; i++) {
      const a = out[i],
        b = out[(i + 1) % out.length];
      next.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
    }
    if (!closed) next.push(out[out.length - 1]);
    out = next;
  }
  return out;
}

// A cubic curve from a with direction ta to b with direction tb.
function bend(a: P2, ta: P2, b: P2, tb: P2, n = 14): P2[] {
  const k = Math.hypot(b.x - a.x, b.z - a.z) * 0.45;
  const c1 = { x: a.x + ta.x * k, z: a.z + ta.z * k },
    c2 = { x: b.x - tb.x * k, z: b.z - tb.z * k };
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = 1 - t;
    out.push({
      x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
      z: u * u * u * a.z + 3 * u * u * t * c1.z + 3 * u * t * t * c2.z + t * t * t * b.z,
    });
  }
  return out;
}

const trim = (pts: P2[], a: number, b: number, step = 0.2) => {
  const r = new Route(pts);
  const out: P2[] = [];
  for (let d = a; d <= r.length - b + 1e-6; d += step) out.push(r.at(d));
  return out;
};

// The loop road: leaves the roundabout west, bends north over the hill, east,
// then comes back south into the roundabout as its north arm.
export function loopCentre() {
  return new Turtle(-RB_R + 0.1, 0, Math.PI)
    .fwd(1.2)
    .turn(3, -90)
    .fwd(1.4)
    .turn(3, -90)
    .fwd(1.5)
    .turn(3, -90)
    .fwd(1.1).pts;
}

// ---------- textures ----------

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function lPlateTexture() {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(4, 4, 120, 120, 14);
    g.fill();
    g.fillStyle = RED;
    g.fillRect(36, 22, 22, 84);
    g.fillRect(36, 84, 58, 22);
  });
}

export function signTexture(name: string, font: string, colour: string) {
  return canvasTex(1024, 384, (g) => {
    g.fillStyle = colour;
    g.fillRect(0, 0, 1024, 384);
    g.fillStyle = '#fff';
    let size = 190;
    g.font = `800 ${size}px ${font}`;
    while (g.measureText(name).width > 940 && size > 48) {
      size -= 4;
      g.font = `800 ${size}px ${font}`;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, 512, 206, 960);
  });
}

function prndTexture() {
  return canvasTex(128, 256, (g) => {
    g.fillStyle = '#1d2024';
    g.fillRect(0, 0, 128, 256);
    g.font = '700 44px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ['P', 'R', 'N', 'D'].forEach((l, i) => {
      g.fillStyle = l === 'D' ? AMBER : '#e9ece6';
      g.fillText(l, 92, 40 + i * 58);
    });
    g.fillStyle = '#0c0e10';
    g.fillRect(30, 24, 16, 208);
  });
}

// ---------- geometry helpers ----------

// A raised strip following a polyline between two sideways offsets. Heights
// follow the hill, so roads, kerbs and lines all ride over it together. Wide
// strips get columns across, so they bend over the hill rather than cut into it.
function strip(pts: P2[], o0: number, o1: number, y0: number, y1: number, sides = true, cols = 1) {
  if (o1 < o0) [o0, o1] = [o1, o0];
  const lines: P2[][] = [];
  for (let c = 0; c <= cols; c++) lines.push(offset(pts, o0 + ((o1 - o0) * c) / cols));
  const pos: number[] = [];
  const idx: number[] = [];
  const n = pts.length;
  const rows: [P2[], number][] = lines.map((l) => [l, y1]);
  rows.push([lines[0], y0], [lines[cols], y0]);
  for (const [line, y] of rows) for (const p of line) pos.push(p.x, y + hillY(p.x, p.z), p.z);
  const quad = (r0: number, r1: number) => {
    for (let i = 0; i < n - 1; i++) {
      const p = r0 * n + i,
        q = r1 * n + i;
      idx.push(p, p + 1, q, q, p + 1, q + 1);
    }
  };
  for (let c = 0; c < cols; c++) quad(c, c + 1);
  if (sides) {
    quad(cols + 1, 0);
    quad(cols, cols + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

type Mark = { x: number; z: number; h: number; len: number; w: number };
function dashes(pts: P2[], dash: number, gap: number, width: number): Mark[] {
  const r = new Route(pts);
  const list: Mark[] = [];
  for (let d = gap / 2; d + dash < r.length; d += dash + gap)
    list.push({ ...r.at(d + dash / 2), len: dash, w: width });
  return list;
}

// ---------- materials ----------

const std = (color: string, roughness = 0.75, extra: Partial<MeshStandardMaterial> = {}) =>
  Object.assign(new MeshStandardMaterial({ color, roughness, metalness: 0 }), extra);

export type Keep = <M extends Material>(m: M) => M;
export type CarOpts = {
  name: string;
  font: string;
  mobile?: boolean;
  accent: string;
  interior?: boolean;
};

// ---------- build ----------

export type World = ReturnType<typeof buildWorld>;

export function buildWorld(opts: CarOpts) {
  const root = new Group();
  const island = new Group();
  root.add(island);
  const shadowy = <T extends Mesh>(m: T, cast = true, receive = true) => {
    m.castShadow = cast && !opts.mobile;
    m.receiveShadow = receive && !opts.mobile;
    return m;
  };
  const materials: Material[] = [];
  const keep: Keep = (m) => (materials.push(m), m);
  const seg = opts.mobile ? 64 : 96;

  const mRoad = keep(std(C.road, 0.92));
  const mLine = keep(std(C.line, 0.6));
  const mKerb = keep(std(C.kerb, 0.7));
  const mGrass = keep(std(C.grass, 0.95));

  // Plinth: a soft lathe with a rounded lip, cream sides and a red band.
  const prof: Vector2[] = [];
  const R = ISLAND_R;
  prof.push(new Vector2(0, -2.0));
  for (let i = 0; i <= 6; i++) {
    const a = (-Math.PI / 2) * (1 - i / 6);
    prof.push(new Vector2(R - 0.5 + Math.cos(a) * 0.5, -1.5 + Math.sin(a) * 0.5));
  }
  prof.push(new Vector2(R, -0.25));
  for (let i = 0; i <= 4; i++) {
    const a = (Math.PI / 2) * (i / 4);
    prof.push(new Vector2(R - 0.25 + Math.cos(a) * 0.25, -0.25 + Math.sin(a) * 0.25));
  }
  prof.push(new Vector2(0, 0));
  island.add(
    shadowy(new Mesh(new LatheGeometry(prof, seg), keep(std(C.plinth, 0.6))), false, true),
  );
  const band = new Mesh(
    new CylinderGeometry(R + 0.012, R + 0.012, 0.32, seg, 1, true),
    keep(std(RED, 0.5)),
  );
  band.position.y = -0.95;
  island.add(band);
  const soil = new Mesh(
    new CylinderGeometry(R + 0.006, R + 0.006, 0.18, seg, 1, true),
    keep(std(C.grassDeep, 0.9)),
  );
  soil.position.y = -0.17;
  island.add(soil);

  const grass = shadowy(new Mesh(new CircleGeometry(R - 0.2, seg), mGrass), false, true);
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = 0.001;
  island.add(grass);

  // The hill: a ring mesh pushed up by hillY, sitting on the grass.
  {
    const g = new RingGeometry(0.001, 1, opts.mobile ? 40 : 64, 18);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = HILL.x + p.getX(i) * HILL.rx,
        z = HILL.z + p.getZ(i) * HILL.rz;
      p.setXYZ(i, x, hillY(x, z) + 0.003, z);
    }
    g.computeVertexNormals();
    island.add(shadowy(new Mesh(g, mGrass), false, true));
  }

  // --- roads ---
  const loop = loopCentre();
  const east = new Turtle(RB_R - 0.1, 0, 0).fwd(EAST_END - RB_R + 0.1).pts;
  const south = new Turtle(0, RB_R - 0.1, Math.PI / 2).fwd(SOUTH_END - RB_R + 0.1).pts;
  const side = new Turtle(ROAD_W / 2 - 0.05, SIDE_Z, 0).fwd(PARK.x0 - ROAD_W / 2 + 0.25).pts;
  for (const r of [loop, east, south])
    island.add(
      shadowy(
        new Mesh(strip(r, -ROAD_W / 2, ROAD_W / 2, 0, Y_ROAD, false, r === loop ? 8 : 1), mRoad),
        false,
      ),
    );
  island.add(shadowy(new Mesh(strip(side, -1.05, 1.05, 0, Y_ROAD + 0.002, false), mRoad), false));

  const rb = shadowy(new Mesh(new CircleGeometry(RB_R, 72), mRoad), false);
  rb.rotation.x = -Math.PI / 2;
  rb.position.y = Y_ROAD + 0.003;
  island.add(rb);

  // Car park
  const parkShape = new Shape();
  {
    const { x0, x1, z0, z1 } = PARK,
      r = 1.1;
    parkShape.moveTo(x0, -z0);
    parkShape.lineTo(x1 - r, -z0);
    parkShape.quadraticCurveTo(x1, -z0, x1, -z0 - r);
    parkShape.lineTo(x1, -z1 + r);
    parkShape.quadraticCurveTo(x1, -z1, x1 - r, -z1);
    parkShape.lineTo(x0 + r, -z1);
    parkShape.quadraticCurveTo(x0, -z1, x0, -z1 + r);
    parkShape.lineTo(x0, -z0);
  }
  const park = shadowy(
    new Mesh(new ExtrudeGeometry(parkShape, { depth: Y_ROAD + 0.001, bevelEnabled: false }), mRoad),
    false,
  );
  park.rotation.x = -Math.PI / 2;
  island.add(park);

  // Layby: tapered at both ends, tucked in beside the east arm.
  const laybyEdge = smooth(
    [
      { x: LAYBY.x0 - 0.6, z: ROAD_W / 2 + KERB / 2 },
      { x: LAYBY.x0 + 0.5, z: LAYBY.z },
      { x: LAYBY.x1 - 0.5, z: LAYBY.z },
      { x: LAYBY.x1 + 0.6, z: ROAD_W / 2 + KERB / 2 },
    ],
    3,
  );
  {
    const s = new Shape();
    s.moveTo(laybyEdge[0].x, -(ROAD_W / 2 - 0.02));
    for (const p of laybyEdge) s.lineTo(p.x, -p.z);
    s.lineTo(laybyEdge[laybyEdge.length - 1].x, -(ROAD_W / 2 - 0.02));
    const m = shadowy(new Mesh(new ShapeGeometry(s), mRoad), false);
    m.rotation.x = -Math.PI / 2;
    m.position.y = Y_ROAD - 0.0015;
    island.add(m);
  }

  // --- kerbs: thin raised strips centred on a line just outside the tarmac ---
  const kerb = (pts: P2[]) => {
    if (pts.length > 1)
      island.add(shadowy(new Mesh(strip(pts, -KERB / 2, KERB / 2, 0, Y_KERB), mKerb)));
  };
  const K = ROAD_W / 2 + KERB / 2;
  // Roundabout ring, broken at the four mouths, with flared corners into each arm.
  const GAP = 0.62;
  const ARM = 4.3; // where the straight arm kerbs begin, from the centre
  const mouths = [0, 90, 180, 270].map((d) => (d * Math.PI) / 180);
  for (let i = 0; i < 4; i++) {
    const a0 = mouths[i] + GAP,
      a1 = mouths[(i + 1) % 4] + (i === 3 ? Math.PI * 2 : 0) - GAP;
    const pts: P2[] = [];
    for (let t = a0; t <= a1 + 1e-6; t += 0.04) pts.push(rbPoint(t, RB_R + KERB / 2));
    kerb(pts);
  }
  for (const m of mouths) {
    // Outward along the arm: rbPoint direction. Sideways: the clockwise tangent.
    const out = { x: Math.sin(m), z: -Math.cos(m) },
      cw = { x: Math.cos(m), z: Math.sin(m) };
    for (const s of [1, -1]) {
      const t = m + s * GAP;
      const a = rbPoint(t, RB_R + KERB / 2);
      // Leave the ring heading back towards the mouth, then turn out along the arm.
      const ta = { x: -Math.cos(t) * s, z: -Math.sin(t) * s };
      const b = { x: out.x * ARM + cw.x * K * s, z: out.z * ARM + cw.z * K * s };
      kerb(bend(a, ta, b, out));
    }
  }
  // Arm kerbs from the flare outwards. The loop's ends are its west and north arms.
  const loopR = new Route(loop);
  const arm0 = ARM - (RB_R - 0.1);
  kerb(offset(trim(loop, arm0, arm0), K));
  kerb(offset(trim(loop, arm0, arm0), -K));
  const eastR = new Route(east);
  // East arm: north kerb straight; south kerb runs round the layby.
  kerb(offset(trim(east, arm0, 0), K));
  {
    const south1 = offset(trim(east, arm0, 0), -K).filter((p) => p.x < laybyEdge[0].x + 0.05);
    const south2 = offset(trim(east, arm0, 0), -K).filter(
      (p) => p.x > laybyEdge[laybyEdge.length - 1].x - 0.05,
    );
    kerb(south1);
    kerb(laybyEdge);
    kerb(south2);
  }
  void eastR;
  void loopR;
  // South arm: the east kerb opens for the car park road, with flared corners.
  {
    const sOut = trim(south, arm0, 0);
    const mouth0 = SIDE_Z - 1.05 - 0.75,
      mouth1 = SIDE_Z + 1.05 + 0.75;
    // Heading south, the car's left (+x, east) is the positive offset.
    kerb(offset(sOut, K).filter((p) => p.z <= mouth0 + 0.01));
    kerb(offset(sOut, K).filter((p) => p.z >= mouth1 - 0.01));
    kerb(offset(sOut, -K));
    const sideK = 1.05 + KERB / 2;
    const sx = ROAD_W / 2 + 0.95;
    kerb(bend({ x: K, z: mouth0 }, { x: 0, z: 1 }, { x: sx, z: SIDE_Z - sideK }, { x: 1, z: 0 }));
    kerb(bend({ x: sx, z: SIDE_Z + sideK }, { x: -1, z: 0 }, { x: K, z: mouth1 }, { x: 0, z: 1 }));
    // The side road kerbs, from the flares to the car park.
    kerb(new Turtle(sx, SIDE_Z - sideK, 0).to(PARK.x0 + 0.08).pts);
    kerb(new Turtle(sx, SIDE_Z + sideK, 0).to(PARK.x0 + 0.08).pts);
  }
  // Car park kerb: an outline, open where the side road arrives.
  {
    const pts = parkShape.getSpacedPoints(90).map((p) => ({ x: p.x, z: -p.y }));
    const runs: P2[][] = [];
    let run: P2[] = [];
    for (const p of pts) {
      const open = p.x < PARK.x0 + 0.2 && Math.abs(p.z - SIDE_Z) < 1.13;
      if (!open) run.push(p);
      else if (run.length) (runs.push(run), (run = []));
    }
    if (run.length) runs.push(run);
    for (const r of runs) island.add(shadowy(new Mesh(strip(r, 0, KERB, 0, Y_KERB), mKerb)));
  }

  // --- markings ---
  const marks: Mark[] = [];
  marks.push(...dashes(trim(loop, 1.3, 1.3), 0.55, 0.55, 0.09));
  marks.push(...dashes(trim(east, 1.1, 0), 0.55, 0.55, 0.09));
  marks.push(...dashes(trim(south, 1.1, 0), 0.55, 0.55, 0.09));
  marks.push(...dashes(trim(side, 0.5, 0.3), 0.4, 0.4, 0.07));
  // Layby edge: a broken white line along the carriageway.
  marks.push(
    ...dashes(
      new Turtle(LAYBY.x0 + 0.2, ROAD_W / 2 - 0.06, 0).to(LAYBY.x1 - 0.2).pts,
      0.3,
      0.3,
      0.06,
    ),
  );

  // Give-way lines: double dashed across the lane heading INTO the junction.
  const giveWay = (x: number, z: number, h: number, from: number, to: number) => {
    // (x, z) is the centreline at the mouth; the lane spans [from, to] to the
    // LEFT of heading h (the arriving lane).
    const lx = Math.sin(h),
      lz = -Math.cos(h);
    for (const back of [0, 0.26])
      for (let o = from + 0.1; o < to - 0.05; o += 0.27)
        marks.push({
          x: x - Math.cos(h) * back + lx * o,
          z: z - Math.sin(h) * back + lz * o,
          h: h + Math.PI / 2,
          len: 0.15,
          w: 0.08,
        });
  };
  const mouth = RB_R + 0.1;
  giveWay(-mouth, 0, 0, 0, ROAD_W / 2); // from the west, heading east
  giveWay(0, -mouth, Math.PI / 2, 0, ROAD_W / 2); // from the north, heading south
  giveWay(mouth, 0, Math.PI, 0, ROAD_W / 2); // from the east, heading west
  giveWay(0, mouth, -Math.PI / 2, 0, ROAD_W / 2); // from the south, heading north
  giveWay(ROAD_W / 2 + 0.32, SIDE_Z, Math.PI, 0, 1.05); // car park road onto the south arm

  // Bay lines and a zebra on the south arm
  for (const x of BAYS)
    marks.push({
      x,
      z: (BAY_Z[0] + BAY_Z[1]) / 2,
      h: Math.PI / 2,
      len: BAY_Z[1] - BAY_Z[0],
      w: 0.08,
    });
  for (let i = 0; i < 6; i++)
    marks.push({ x: -ROAD_W / 2 + 0.2 + i * 0.4, z: 9.4, h: Math.PI / 2, len: 0.9, w: 0.24 });

  {
    const inst = new InstancedMesh(new BoxGeometry(1, 0.012, 1), mLine, marks.length);
    const o = new Object3D();
    marks.forEach((m, k) => {
      const dx = Math.cos(m.h) * 0.2,
        dz = Math.sin(m.h) * 0.2;
      const slope = (hillY(m.x + dx, m.z + dz) - hillY(m.x - dx, m.z - dz)) / 0.4;
      o.position.set(m.x, Y_LINE + hillY(m.x, m.z), m.z);
      o.rotation.set(0, -m.h, Math.atan(slope));
      o.scale.set(m.len, 1, m.w);
      o.updateMatrix();
      inst.setMatrixAt(k, o.matrix);
    });
    island.add(inst);
  }

  // Mini roundabout: a painted white dome and three clockwise arrows.
  const dome = new Mesh(new SphereGeometry(DOME_R, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), mLine);
  dome.scale.y = 0.14;
  dome.position.y = Y_ROAD;
  island.add(shadowy(dome, false, true));
  {
    const s = new Shape();
    s.moveTo(0, -0.11);
    s.lineTo(0.22, -0.11);
    s.lineTo(0.22, -0.22);
    s.lineTo(0.42, 0);
    s.lineTo(0.22, 0.22);
    s.lineTo(0.22, 0.11);
    s.lineTo(0, 0.11);
    const g = new ShapeGeometry(s);
    for (let i = 0; i < 3; i++) {
      const t = (i / 3) * Math.PI * 2 + 0.6;
      const p = rbPoint(t, 1.25);
      const a = new Mesh(g, mLine);
      a.rotation.x = -Math.PI / 2;
      // Clockwise tangent at t is (cos t, sin t).
      a.rotation.z = -t;
      a.position.set(p.x, Y_LINE, p.z);
      island.add(a);
    }
  }

  // --- props ---
  const mTrunk = keep(std(C.trunk, 0.8));
  const mLeafA = keep(std(C.leafA, 0.85));
  const mLeafB = keep(std(C.leafB, 0.85));
  const tree = (x: number, z: number, s = 1, b = false) => {
    const g = new Group();
    const trunk = shadowy(new Mesh(new CylinderGeometry(0.1, 0.14, 0.9, 10), mTrunk));
    trunk.position.y = 0.45;
    const crown = shadowy(new Mesh(new SphereGeometry(0.7, 24, 16), b ? mLeafB : mLeafA));
    crown.position.y = 1.3;
    crown.scale.set(1, 1.15, 1);
    const crown2 = shadowy(new Mesh(new SphereGeometry(0.45, 20, 12), b ? mLeafA : mLeafB));
    crown2.position.set(0.35, 1.0, 0.25);
    g.add(trunk, crown, crown2);
    g.position.set(x, hillY(x, z), z);
    g.scale.setScalar(s);
    island.add(g);
  };
  const bush = (x: number, z: number, s = 1) => {
    const m = shadowy(new Mesh(new SphereGeometry(0.42, 20, 12), mLeafA));
    m.scale.set(1.3 * s, 0.75 * s, 1 * s);
    m.position.set(x, 0.18 * s + hillY(x, z), z);
    island.add(m);
  };
  tree(-4.6, -4.2, 1.15);
  tree(-2.4, -10.4, 0.8, true);
  bush(-5.4, -2.6);
  tree(6.4, -5.2, 1.0, true);
  tree(8.6, -3.4, 0.75);
  bush(4.6, -6.6, 1.1);
  tree(-6.6, 6.2, 1.1, true);
  tree(-3.8, 8.6, 0.85);
  bush(-8.8, 3.6, 1.2);
  bush(-2.7, 4.6, 0.8);
  bush(10.3, 4.6, 0.8);
  bush(-6.9, -9.0, 0.9);

  // Belisha beacons at the zebra
  const mPoleW = keep(std('#ffffff', 0.5));
  const mPoleB = keep(std('#222428', 0.5));
  const mBeacon = keep(
    std('#ffa21f', 0.35, { emissive: new Color('#ff8a00'), emissiveIntensity: 0.55 }),
  );
  const beacons: MeshStandardMaterial[] = [mBeacon];
  for (const x of [-ROAD_W / 2 - 0.45, ROAD_W / 2 + 0.45]) {
    const g = new Group();
    for (let i = 0; i < 6; i++) {
      const s = shadowy(
        new Mesh(new CylinderGeometry(0.045, 0.045, 0.2, 10), i % 2 ? mPoleW : mPoleB),
      );
      s.position.y = 0.1 + i * 0.2;
      g.add(s);
    }
    const globe = shadowy(new Mesh(new SphereGeometry(0.15, 20, 14), mBeacon));
    globe.position.y = 1.35;
    g.add(globe);
    g.position.set(x, 0, 9.4);
    island.add(g);
  }

  // Signs: give way at the car park exit, a roundabout sign on the south arm.
  const signPost = (x: number, z: number, face: number, kind: 'giveway' | 'roundabout') => {
    const g = new Group();
    const pole = shadowy(
      new Mesh(new CylinderGeometry(0.04, 0.04, 1.2, 8), keep(std('#9aa1a6', 0.4))),
    );
    pole.position.y = 0.6;
    g.add(pole);
    const tex = canvasTex(128, 128, (c) => {
      if (kind === 'giveway') {
        c.fillStyle = RED;
        c.beginPath();
        c.moveTo(64, 120);
        c.lineTo(4, 14);
        c.lineTo(124, 14);
        c.closePath();
        c.fill();
        c.fillStyle = '#fff';
        c.beginPath();
        c.moveTo(64, 94);
        c.lineTo(30, 32);
        c.lineTo(98, 32);
        c.closePath();
        c.fill();
      } else {
        c.fillStyle = '#1f5fbf';
        c.beginPath();
        c.arc(64, 64, 60, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fff';
        c.fillStyle = '#fff';
        c.lineWidth = 10;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          c.beginPath();
          c.arc(64, 64, 30, a + 0.35, a + 1.75);
          c.stroke();
          const e = a + 1.75;
          const tx = 64 + Math.cos(e) * 30,
            ty = 64 + Math.sin(e) * 30;
          c.beginPath();
          c.moveTo(tx + Math.cos(e) * 12, ty + Math.sin(e) * 12);
          c.lineTo(tx - Math.cos(e) * 12, ty - Math.sin(e) * 12);
          c.lineTo(tx + Math.cos(e + Math.PI / 2) * 14, ty + Math.sin(e + Math.PI / 2) * 14);
          c.fill();
        }
      }
    });
    const f = new Mesh(
      new PlaneGeometry(0.5, 0.5),
      keep(
        new MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, side: DoubleSide }),
      ),
    );
    f.position.y = 1.35;
    g.add(f);
    g.rotation.y = face;
    g.position.set(x, 0, z);
    island.add(g);
  };
  signPost(ROAD_W / 2 + 0.6, SIDE_Z + 1.6, -Math.PI / 2, 'giveway');
  signPost(-ROAD_W / 2 - 0.55, 5.2, 0, 'roundabout');

  // Cones marking the parallel parking gap in the layby.
  const mCone = keep(std(C.cone, 0.55));
  const mConeW = keep(std('#ffffff', 0.5));
  for (const x of LAYBY.cones) {
    const g = new Group();
    const base = shadowy(new Mesh(new BoxGeometry(0.34, 0.04, 0.34), mCone));
    base.position.y = 0.02;
    const body = shadowy(new Mesh(new ConeGeometry(0.13, 0.46, 18), mCone));
    body.position.y = 0.27;
    const stripe = new Mesh(new CylinderGeometry(0.083, 0.1, 0.08, 18), mConeW);
    stripe.position.y = 0.27;
    g.add(base, body, stripe);
    g.position.set(x, Y_ROAD, LAYBY.park);
    island.add(g);
  }

  // --- the learner car ---
  const car = buildCar(opts, keep);
  island.add(car.group);
  car.group.traverse((m) => {
    if ((m as Mesh).isMesh && m !== car.blob) shadowy(m as Mesh, true, false);
  });

  return { root, island, car, materials, loop, east, south, beacons };
}

// ---------- the car ----------

export type Car = ReturnType<typeof buildCar>;

export function buildCar(opts: CarOpts, keep: Keep) {
  const group = new Group(); // placed on the road; +x is forward, -z is the car's left
  const body = new Group(); // pitch and roll live here
  group.add(body);
  const shell = new Group(); // everything that lifts off in the cabin view
  body.add(shell);
  const paint = keep(
    opts.mobile
      ? std(C.car, 0.32)
      : new MeshPhysicalMaterial({
          color: C.car,
          roughness: 0.32,
          clearcoat: 0.7,
          clearcoatRoughness: 0.12,
        }),
  );
  const glass = keep(std(C.glass, 0.12, { metalness: 0.25 }));
  const tyre = keep(std(C.tyre, 0.85));
  const hub = keep(std(C.hub, 0.35, { metalness: 0.6 }));
  const trim = keep(std(C.trim, 0.6));
  const accent = keep(std(opts.accent, 0.42));

  // Extrude a side profile (x forward, y up) across the car's width.
  const profile = (pts: [number, number][], width: number, bevel: number, m: Material) => {
    const s = new Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
    s.closePath();
    const g = new ExtrudeGeometry(s, {
      depth: width - bevel * 2,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: opts.mobile ? 2 : 4,
      curveSegments: 6,
    });
    g.translate(0, 0, -(width - bevel * 2) / 2);
    return new Mesh(g, m);
  };
  // A small generic hatchback: short bonnet, steep windscreen, square-ish tail.
  const shellBody = profile(
    [
      [-0.98, 0.24],
      [0.96, 0.24],
      [1.02, 0.34],
      [1.02, 0.5],
      [0.94, 0.6],
      [0.4, 0.68],
      [-0.96, 0.7],
      [-1.0, 0.62],
      [-1.0, 0.32],
    ],
    1.0,
    0.09,
    paint,
  );
  const greenhouse = profile(
    [
      [0.38, 0.66],
      [0.02, 1.02],
      [-0.74, 1.04],
      [-0.94, 0.86],
      [-0.95, 0.66],
    ],
    0.9,
    0.06,
    glass,
  );
  const roof = profile(
    [
      [0.04, 1.03],
      [-0.76, 1.05],
      [-0.78, 1.1],
      [0.0, 1.09],
    ],
    0.92,
    0.04,
    paint,
  );
  const bPillar = new Mesh(new BoxGeometry(0.08, 0.36, 0.935), paint);
  bPillar.position.set(-0.32, 0.86, 0);
  const cPillar = profile(
    [
      [-0.72, 1.04],
      [-0.94, 0.86],
      [-0.95, 0.7],
      [-0.78, 0.7],
      [-0.6, 1.04],
    ],
    0.935,
    0.02,
    paint,
  );
  const stripe = new Mesh(new BoxGeometry(1.86, 0.06, 1.03), accent);
  stripe.position.set(0.0, 0.47, 0);
  const bumperF = new Mesh(new RoundedBoxGeometry(0.12, 0.13, 0.98, 2, 0.05), trim);
  bumperF.position.set(1.06, 0.3, 0);
  const bumperR = bumperF.clone();
  bumperR.position.x = -1.04;
  shell.add(shellBody, greenhouse, roof, bPillar, cPillar, stripe, bumperF, bumperR);

  // Lights
  const head = keep(
    std('#fffbe8', 0.2, { emissive: new Color('#fff6d0'), emissiveIntensity: 0.6 }),
  );
  const tail = keep(
    std('#c4161c', 0.3, { emissive: new Color('#ff2a2a'), emissiveIntensity: 0.3 }),
  );
  const reverse = keep(
    std('#ffffff', 0.3, { emissive: new Color('#ffffff'), emissiveIntensity: 0 }),
  );
  for (const z of [0.3, -0.3]) {
    const h = new Mesh(new RoundedBoxGeometry(0.06, 0.1, 0.2, 2, 0.03), head);
    h.position.set(1.04, 0.5, z);
    const t = new Mesh(new RoundedBoxGeometry(0.06, 0.16, 0.12, 2, 0.03), tail);
    t.position.set(-1.03, 0.58, z * 1.3);
    const rv = new Mesh(new BoxGeometry(0.05, 0.05, 0.08), reverse);
    rv.position.set(-1.04, 0.38, z * 0.6);
    shell.add(h, t, rv);
  }
  // Indicators: one material per side so they blink independently.
  const ind = () => keep(std('#f8b53a', 0.3, { emissive: new Color(AMBER), emissiveIntensity: 0 }));
  const indL = ind(),
    indR = ind();
  for (const [z, m] of [
    [-0.44, indL],
    [0.44, indR],
  ] as const) {
    const f = new Mesh(new RoundedBoxGeometry(0.06, 0.08, 0.1, 2, 0.02), m);
    f.position.set(1.03, 0.5, z);
    const r = f.clone();
    r.position.set(-1.03, 0.46, z);
    const s = new Mesh(new BoxGeometry(0.12, 0.04, 0.02), m);
    s.position.set(0.66, 0.58, z * 1.14);
    shell.add(f, r, s);
  }
  // Door mirrors, with a reflective face that can glint (0 left, 1 right).
  const mirrorGlass = [0, 1].map(() =>
    keep(
      std('#dfe8ee', 0.05, { metalness: 1, emissive: new Color('#ffffff'), emissiveIntensity: 0 }),
    ),
  );
  for (const [i, z] of [
    [0, -0.5],
    [1, 0.5],
  ] as const) {
    const m = new Mesh(new RoundedBoxGeometry(0.1, 0.11, 0.17, 2, 0.04), paint);
    m.position.set(0.36, 0.74, z * 1.12);
    const g = new Mesh(new PlaneGeometry(0.13, 0.08), mirrorGlass[i]);
    g.position.set(0.305, 0.74, z * 1.12);
    g.rotation.y = -Math.PI / 2;
    shell.add(m, g);
  }

  // L plates, front and back: red on white, always.
  const lMat = keep(
    new MeshStandardMaterial({ map: lPlateTexture(), roughness: 0.5, transparent: true }),
  );
  const lFront = new Mesh(new PlaneGeometry(0.24, 0.24), lMat);
  lFront.position.set(1.125, 0.36, -0.2);
  lFront.rotation.y = Math.PI / 2;
  const lBack = new Mesh(new PlaneGeometry(0.24, 0.24), lMat);
  lBack.position.set(-1.105, 0.44, 0.22);
  lBack.rotation.y = -Math.PI / 2;
  shell.add(lFront, lBack);

  // Roof sign: a trapezoid box running front to back, the name on both sides.
  const SIGN = { len: 0.66, base: 0.5, top: 0.18, h: 0.27, x: -0.36, y: 1.1 };
  const signShape = new Shape();
  signShape.moveTo(-SIGN.base / 2, 0);
  signShape.lineTo(SIGN.base / 2, 0);
  signShape.lineTo(SIGN.top / 2, SIGN.h);
  signShape.lineTo(-SIGN.top / 2, SIGN.h);
  signShape.closePath();
  const signGeo = new ExtrudeGeometry(signShape, {
    depth: SIGN.len,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 2,
  });
  signGeo.translate(0, 0, -SIGN.len / 2);
  const signBody = new Mesh(signGeo, accent);
  signBody.rotation.y = Math.PI / 2;
  signBody.position.set(SIGN.x, SIGN.y, 0);
  let signColour = opts.accent;
  let signName = opts.name;
  const signMat = keep(
    new MeshStandardMaterial({
      map: signTexture(signName, opts.font, signColour),
      roughness: 0.45,
    }),
  );
  const run = (SIGN.base - SIGN.top) / 2;
  const slant = Math.hypot(run, SIGN.h);
  const tilt = Math.atan2(run, SIGN.h);
  for (const s of [1, -1]) {
    const f = new Mesh(new PlaneGeometry(SIGN.len - 0.02, slant - 0.03), signMat);
    // Face outward on each side, readable left to right from that side.
    f.rotation.set(0, s === 1 ? 0 : Math.PI, 0);
    f.rotateX(-tilt);
    f.position.set(SIGN.x, SIGN.y + SIGN.h / 2, (s * (SIGN.base + SIGN.top)) / 4);
    f.translateZ(0.018);
    shell.add(f);
  }
  shell.add(signBody);

  // Wheels: front pair steer.
  const wheels: Group[] = [];
  const steer: Group[] = [];
  for (const x of [0.64, -0.62])
    for (const z of [0.45, -0.45]) {
      const pivot = new Group();
      const w = new Group();
      const t = new Mesh(new CylinderGeometry(0.22, 0.22, 0.18, opts.mobile ? 16 : 24), tyre);
      t.rotation.x = Math.PI / 2;
      const hb = new Mesh(new CylinderGeometry(0.12, 0.12, 0.19, 12), hub);
      hb.rotation.x = Math.PI / 2;
      const spoke = new Mesh(new BoxGeometry(0.2, 0.04, 0.195), hub);
      w.add(t, hb, spoke);
      pivot.add(w);
      pivot.position.set(x, 0.22, z);
      group.add(pivot);
      wheels.push(w);
      if (x > 0) steer.push(pivot);
    }

  // Soft contact shadow (the only car shadow on phones)
  const blobTex = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    r.addColorStop(0, 'rgba(20,24,28,0.5)');
    r.addColorStop(1, 'rgba(20,24,28,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  const blob = new Mesh(
    new PlaneGeometry(2.6, 1.5),
    keep(new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.03;
  group.add(blob);

  const interior = opts.interior ? buildInterior(keep, opts) : undefined;
  if (interior) body.add(interior.group);

  group.scale.setScalar(0.95);

  return {
    group,
    body,
    shell,
    wheels,
    steer,
    blob,
    indL,
    indR,
    head,
    tail,
    reverse,
    mirrorGlass,
    interior,
    setName(name: string) {
      signName = name;
      signMat.map?.dispose();
      signMat.map = signTexture(signName, opts.font, signColour);
      signMat.needsUpdate = true;
    },
    setAccent(colour: string) {
      signColour = colour;
      accent.color.set(colour);
      this.setName(signName);
    },
  };
}

// The inside of the car, for the cutaway: each part can lift out on its own.
// Right-hand drive: the driver sits on the car's right, +z. Parts are a touch
// chunkier than life so they read at a glance, like a toy kit.
function buildInterior(keep: Keep, opts: CarOpts) {
  const group = new Group();
  const cabin = keep(std('#6b737b', 0.75));
  const seatM = keep(std('#ece6d8', 0.8));
  const piping = keep(std(opts.accent, 0.5));
  const dark = keep(std('#23272b', 0.5));
  const chrome = keep(std('#cfd4d8', 0.25, { metalness: 0.8 }));
  const amberM = keep(std(AMBER, 0.4, { emissive: new Color(AMBER), emissiveIntensity: 0.35 }));
  const glassM = keep(std('#dfe8ee', 0.05, { metalness: 1 }));
  const DRIVER = 0.24;

  // Floor pan, sills and a slim dashboard: they stay put.
  const base = new Group();
  const floor = new Mesh(new RoundedBoxGeometry(1.9, 0.08, 0.92, 2, 0.035), cabin);
  floor.position.set(0, 0.3, 0);
  for (const z of [-0.43, 0.43]) {
    const sill = new Mesh(new RoundedBoxGeometry(1.5, 0.1, 0.06, 2, 0.025), cabin);
    sill.position.set(-0.05, 0.37, z);
    base.add(sill);
  }
  const dash = new Mesh(new RoundedBoxGeometry(0.16, 0.1, 0.86, 3, 0.045), dark);
  dash.position.set(0.56, 0.66, 0);
  const tunnel = new Mesh(new RoundedBoxGeometry(0.62, 0.08, 0.14, 2, 0.035), cabin);
  tunnel.position.set(0.02, 0.37, 0);
  const passenger = seat();
  passenger.position.set(-0.2, 0.34, -DRIVER);
  const rear = new Mesh(new RoundedBoxGeometry(0.3, 0.16, 0.82, 3, 0.06), seatM);
  rear.position.set(-0.72, 0.43, 0);
  const rearBack = new Mesh(new RoundedBoxGeometry(0.08, 0.3, 0.82, 3, 0.035), seatM);
  rearBack.position.set(-0.86, 0.62, 0);
  base.add(floor, dash, tunnel, passenger, rear, rearBack);
  group.add(base);

  function seat() {
    const g = new Group();
    const cushion = new Mesh(new RoundedBoxGeometry(0.36, 0.1, 0.32, 3, 0.045), seatM);
    cushion.position.set(0, 0.07, 0);
    const back = new Mesh(new RoundedBoxGeometry(0.1, 0.44, 0.32, 3, 0.045), seatM);
    back.position.set(-0.19, 0.3, 0);
    back.rotation.z = 0.18;
    const stripe = new Mesh(new BoxGeometry(0.105, 0.3, 0.05), piping);
    stripe.position.set(-0.185, 0.3, 0);
    stripe.rotation.z = 0.18;
    const rest = new Mesh(new RoundedBoxGeometry(0.08, 0.11, 0.2, 2, 0.035), seatM);
    rest.position.set(-0.27, 0.59, 0);
    rest.rotation.z = 0.18;
    g.add(cushion, back, stripe, rest);
    return g;
  }

  // Each part: id, the group, its home and its "lifted out" offset.
  const parts: {
    id: string;
    obj: Group;
    home: [number, number, number];
    out: [number, number, number];
  }[] = [];
  const part = (
    id: string,
    obj: Group,
    home: [number, number, number],
    out: [number, number, number],
  ) => {
    obj.position.set(...home);
    group.add(obj);
    parts.push({ id, obj, home, out });
  };

  // Interior mirror, high on the windscreen.
  {
    const g = new Group();
    const back = new Mesh(new RoundedBoxGeometry(0.06, 0.09, 0.3, 2, 0.03), dark);
    const face = new Mesh(new PlaneGeometry(0.27, 0.065), glassM);
    face.rotation.y = -Math.PI / 2;
    face.position.x = -0.032;
    const stem = new Mesh(new CylinderGeometry(0.012, 0.012, 0.1, 6), dark);
    stem.position.set(0.02, 0.08, 0);
    g.add(back, face, stem);
    part('mirrors', g, [0.36, 0.94, 0], [1.45, 1.2, -0.2]);
  }
  // Steering wheel on its column, facing the driver.
  {
    const g = new Group();
    const rim = new Mesh(new TorusGeometry(0.19, 0.032, 12, opts.mobile ? 24 : 40), dark);
    rim.rotation.y = Math.PI / 2;
    const bar = new Mesh(new BoxGeometry(0.025, 0.035, 0.36), dark);
    const boss = new Mesh(new CylinderGeometry(0.065, 0.065, 0.05, 20), piping);
    boss.rotation.z = Math.PI / 2;
    const column = new Mesh(new CylinderGeometry(0.03, 0.035, 0.26, 10), dark);
    column.rotation.z = Math.PI / 2;
    column.position.x = 0.14;
    g.add(rim, bar, boss, column);
    g.rotation.z = -0.4;
    part('wheel', g, [0.3, 0.72, DRIVER], [0.15, 1.3, 0.8]);
  }
  // Indicator stalk, beside the wheel.
  {
    const g = new Group();
    const stalk = new Mesh(new CylinderGeometry(0.016, 0.016, 0.2, 8), dark);
    stalk.rotation.x = Math.PI / 2;
    const tip = new Mesh(new CylinderGeometry(0.03, 0.03, 0.06, 12), amberM);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = -0.12;
    g.add(stalk, tip);
    part('stalks', g, [0.4, 0.7, DRIVER - 0.13], [0.7, 1.05, -0.45]);
  }
  // Pedals: three for a manual, two for an automatic.
  const pedals = new Group();
  const pedal = (z: number, w = 0.075) => {
    const p = new Group();
    const arm = new Mesh(new BoxGeometry(0.025, 0.2, 0.02), dark);
    arm.position.y = 0.1;
    const pad = new Mesh(new RoundedBoxGeometry(0.03, 0.09, w, 2, 0.01), chrome);
    p.add(arm, pad);
    p.rotation.z = -0.35;
    p.position.z = z;
    return p;
  };
  const manualPedals = new Group();
  manualPedals.add(pedal(-0.11), pedal(0), pedal(0.11, 0.055));
  const autoPedals = new Group();
  autoPedals.add(pedal(-0.05, 0.13), pedal(0.11, 0.055));
  pedals.add(manualPedals, autoPedals);
  part('pedals', pedals, [0.52, 0.36, DRIVER], [1.6, 0.62, 0.75]);
  // Gear stick or automatic selector, on the tunnel.
  const gear = new Group();
  const manualGear = new Group();
  {
    const boot = new Mesh(new ConeGeometry(0.085, 0.1, 18), dark);
    boot.position.y = 0.05;
    const stick = new Mesh(new CylinderGeometry(0.015, 0.015, 0.26, 8), chrome);
    stick.position.y = 0.15;
    const knob = new Mesh(new SphereGeometry(0.055, 18, 14), piping);
    knob.position.y = 0.29;
    manualGear.add(boot, stick, knob);
  }
  const autoGear = new Group();
  {
    const plate = new Mesh(
      new PlaneGeometry(0.13, 0.26),
      keep(new MeshStandardMaterial({ map: prndTexture(), roughness: 0.5 })),
    );
    plate.rotation.x = -Math.PI / 2;
    plate.rotation.z = Math.PI / 2;
    plate.position.y = 0.012;
    const lever = new Mesh(new RoundedBoxGeometry(0.075, 0.17, 0.05, 2, 0.02), piping);
    lever.position.set(-0.07, 0.1, 0.012);
    const button = new Mesh(new BoxGeometry(0.025, 0.025, 0.025), chrome);
    button.position.set(-0.04, 0.16, 0.012);
    autoGear.add(plate, lever, button);
  }
  gear.add(manualGear, autoGear);
  part('gear', gear, [0.08, 0.41, 0], [0.25, 1.0, -0.75]);
  // Driver's seat.
  part('seat', seat(), [-0.2, 0.34, DRIVER], [-0.95, 0.55, 0.9]);
  autoPedals.visible = false;
  autoGear.visible = false;
  return {
    group,
    parts,
    setGearbox(kind: 'manual' | 'auto') {
      manualPedals.visible = kind === 'manual';
      manualGear.visible = kind === 'manual';
      autoPedals.visible = kind === 'auto';
      autoGear.visible = kind === 'auto';
    },
  };
}
