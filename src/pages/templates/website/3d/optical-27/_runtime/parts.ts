// The parts that do not change with the frame shape: temples, hinges with their
// screws, nose pads and the display block.
import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Shape as Outline,
  SphereGeometry,
  Vector2,
  type Material,
} from 'three';
import { pieceGeometry, sweep, type Point } from './shapes';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const TEMPLE = { length: 14.2, straight: 9.1, drop: 0.66, radius: 2.1 };

// Where the temple runs, measured from the hinge: straight back, then down
// behind the ear, leaning in a little at the end.
function templePath(from: number, steps: number): Point[] {
  const { length, straight, drop, radius } = TEMPLE;
  const arc = radius * drop;
  const at = (s: number): Point => {
    const lean = -0.28 * Math.pow(Math.max(0, s - 7) / 7, 2);
    if (s <= straight) return [lean, 0, -s];
    const a = Math.min(s - straight, arc) / radius;
    const rest = Math.max(0, s - straight - arc);
    return [
      lean,
      -(1 - Math.cos(a)) * radius - Math.sin(a) * rest,
      -straight - Math.sin(a) * radius - Math.cos(a) * rest,
    ];
  };
  return Array.from({ length: steps + 1 }, (_, i) => {
    // Closer together at both ends, where the section closes.
    const t = i / steps;
    const e = mix(t, t * t * (3 - 2 * t), 0.75);
    return at(mix(from, length, e));
  });
}
// The lowest point of an open temple, for working out how the glasses sit.
export const TIP: Point = templePath(0, 40)[39];

const rounded = (t: number, from: number, to: number) =>
  // Rounds the far end off, and eases the near end in a touch.
  Math.sqrt(Math.max(0.0004, 1 - Math.pow(smooth(0, 1, (t - to) / (1 - to)), 2))) *
  (t < from ? mix(0.86, 1, Math.sqrt(t / from)) : 1);

export function acetateTemple() {
  return pieceGeometry(
    sweep(
      templePath(0, 110),
      {
        hu: (t) => mix(0.165, 0.135, smooth(0, 0.6, t)) * rounded(t, 0.0022, 0.985),
        hv: (t) =>
          (0.242 - 0.05 * smooth(0, 0.55, t) + 0.085 * smooth(0.68, 0.93, t)) *
          rounded(t, 0.0022, 0.955),
        n: 3.6,
      },
      26,
      false,
      [0, 1, 0],
    ),
  );
}
export function metalTemple() {
  return pieceGeometry(
    sweep(
      templePath(0, 90),
      {
        hu: (t) => mix(0.05, 0.042, t),
        hv: (t) => mix(0.17, 0.085, smooth(0, 0.5, t)),
        n: 3.4,
      },
      16,
      false,
      [0, 1, 0],
    ),
  );
}
export function templeSleeve() {
  return pieceGeometry(
    sweep(
      templePath(8.6, 70),
      {
        hu: (t) => mix(0.085, 0.125, smooth(0, 0.3, t)) * rounded(t, 0.01, 0.97),
        hv: (t) => mix(0.125, 0.25, smooth(0.15, 0.85, t)) * rounded(t, 0.01, 0.93),
        n: 3,
      },
      34,
      false,
      [0, 1, 0],
    ),
  );
}

// A rounded plate lying in the x/y plane.
function plate(w: number, h: number, d: number, r: number) {
  const o = new Outline();
  const x = w / 2,
    y = h / 2;
  o.moveTo(-x + r, -y);
  o.lineTo(x - r, -y);
  o.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  o.lineTo(x, y - r);
  o.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  o.lineTo(-x + r, y);
  o.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  o.lineTo(-x, -y + r);
  o.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const bevel = Math.min(0.012, d / 3);
  const g = new ExtrudeGeometry(o, {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  g.translate(0, 0, -d / 2 + bevel);
  return g;
}
// A screw head, turned on a lathe, with a real slot cut across it.
function screwHead(r: number, h: number) {
  const g = new BufferGeometry();
  const p: number[] = [],
    n: number[] = [];
  const slot = r * 0.2,
    seg = 20;
  const tri = (a: number[], b: number[], c: number[]) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...m) || 1;
    for (const q of [a, b, c]) (p.push(...q), n.push(m[0] / l, m[1] / l, m[2] / l));
  };
  for (const side of [1, -1]) {
    const a0 = Math.asin(slot / r),
      rim: number[][] = [];
    for (let i = 0; i <= seg; i++) {
      const a = mix(a0, Math.PI - a0, i / seg);
      rim.push([Math.cos(a) * r * side, 0, Math.sin(a) * r * side]);
    }
    const up = (q: number[], y: number, k = 1) => [q[0] * k, y, q[2] * k];
    const mid = [0, h, slot * side];
    for (let i = 0; i < seg; i++) {
      const a = rim[i],
        b = rim[i + 1];
      tri(up(a, h * 0.7), up(a, 0), up(b, h * 0.7));
      tri(up(b, h * 0.7), up(a, 0), up(b, 0));
      const c = up(a, h, 0.86),
        d = up(b, h, 0.86);
      tri(c, up(a, h * 0.7), d);
      tri(d, up(a, h * 0.7), up(b, h * 0.7));
      tri(mid, c, d);
    }
    const f = rim[0],
      e = rim[seg];
    tri(up(f, h, 0.86), up(e, h, 0.86), up(f, h * 0.3, 0.86));
    tri(up(e, h, 0.86), up(e, h * 0.3, 0.86), up(f, h * 0.3, 0.86));
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  return g;
}

const R = 0.1;
function knuckle(height: number) {
  const e = 0.014,
    h = height / 2;
  return new LatheGeometry(
    [
      [0, -h],
      [R - e, -h],
      [R, -h + e],
      [R, h - e],
      [R - e, h],
      [0, h],
    ].map(([x, y]) => new Vector2(x, y)),
    28,
  );
}
// Five interlocking knuckles on one pin: three belong to the front, two to the temple.
export function hinge(metal: Material, dark: Material, side: 1 | -1, acetate: boolean) {
  const front = new Group(),
    temple = new Group(),
    screw = new Group();
  const add = (g: BufferGeometry, to: Group, m = metal) => {
    const mesh = new Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    to.add(mesh);
    return mesh;
  };
  const tall = acetate ? 0.1 : 0.075,
    gap = 0.008;
  for (let i = -2; i <= 2; i++)
    add(knuckle(tall - gap), i % 2 ? temple : front).position.y = i * tall;
  const height = tall * 5;
  if (acetate) {
    // Plate on the back of the front, with two rivets, and one along the temple.
    const a = add(plate(0.5, height * 0.8, 0.05, 0.05), front);
    a.position.set(-0.3 * side, 0, 0.085);
    for (const y of [-1, 1]) {
      const pin = add(new SphereGeometry(0.045, 14, 8), front);
      pin.scale.z = 0.5;
      pin.position.set(-0.4 * side, y * height * 0.2, 0.055);
    }
    const b = add(plate(0.85, height * 0.56, 0.05, 0.06), temple);
    b.rotation.y = Math.PI / 2;
    b.position.set(0.085 * side, 0, -0.45);
    for (const z of [-0.45, -0.72]) {
      const pin = add(new SphereGeometry(0.045, 14, 8), temple);
      pin.scale.x = 0.5;
      pin.position.set(0.055 * side, 0, z);
    }
  } else {
    const a = add(plate(0.16, height * 0.8, 0.05, 0.02), front);
    a.position.set(0.08 * side, 0, 0.05);
    const b = add(plate(0.5, height * 0.62, 0.045, 0.05), temple);
    b.rotation.y = Math.PI / 2;
    b.position.set(0.085 * side, 0, -0.26);
  }
  add(new CylinderGeometry(0.042, 0.042, height * 1.02, 16), screw, dark);
  const thread = new CylinderGeometry(0.05, 0.05, 0.012, 16);
  for (let i = 0; i < 9; i++) add(thread, screw, dark).position.y = -height * 0.46 + i * 0.026;
  const head = add(screwHead(0.078, 0.05), screw, dark);
  head.position.y = height / 2 - 0.004;
  head.rotation.y = 0.6;
  return { front, temple, screw };
}

// A soft, clear nose pad with its small metal mount inside.
export function padGeometry() {
  const g = new SphereGeometry(1, 36, 24);
  const p = g.attributes.position as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const wide = 0.25 - 0.045 * y;
    const sq = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e);
    p.setXYZ(
      i,
      sq(x, 0.9) * wide,
      sq(y, 0.95) * 0.44,
      sq(z, 0.72) * 0.085 + 0.05 * (x * x) + 0.03 * y * y,
    );
  }
  g.computeVertexNormals();
  return g;
}
export const padCore = () => plate(0.13, 0.22, 0.05, 0.05);
export function rivet() {
  return new LatheGeometry(
    Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * (Math.PI / 2);
      return new Vector2(Math.sin(a) * 0.062, Math.cos(a) * 0.022);
    })
      .concat(new Vector2(0.062, -0.03))
      .reverse(),
    24,
  );
}

// The display block: one honed slab with softened edges.
export function slabGeometry(w: number, h: number, d: number, r: number, soft: number) {
  const o = new Outline();
  const x = w / 2 - soft,
    y = d / 2 - soft;
  o.moveTo(-x + r, -y);
  o.lineTo(x - r, -y);
  o.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  o.lineTo(x, y - r);
  o.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  o.lineTo(-x + r, y);
  o.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  o.lineTo(-x, -y + r);
  o.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new ExtrudeGeometry(o, {
    depth: h - soft * 2,
    bevelEnabled: true,
    bevelSize: soft,
    bevelThickness: soft,
    bevelSegments: 8,
    curveSegments: 20,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, soft - h, 0);
  return g;
}
