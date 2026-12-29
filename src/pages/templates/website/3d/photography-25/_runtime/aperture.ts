// A working iris. Nine curved blades each turn about their own pin. When a
// blade turns by `angle` its inner edge, an arc of radius `inner`, moves off
// centre by 2 * pin * sin(angle / 2), so the hole is the overlap of nine discs:
// exactly how a real diaphragm closes. The blades climb like a spiral stair so
// each one always lies over the next, at every opening.
import { BufferAttribute, BufferGeometry, InstancedMesh, Material, Object3D } from 'three';

export const BLADES = 9;
export type Iris = ReturnType<typeof irisShape>;
export function irisShape(housing: number) {
  const inner = housing * 0.6,
    outer = housing * 0.965,
    pin = (inner + outer) / 2;
  const span = 2.75, // radians of blade beyond the pin
    tail = 0.16,
    rise = 0.045; // climb per radian
  const smallest = inner * 0.045;
  // Blade angle for a hole of the given radius.
  const angle = (hole: number) =>
    2 * Math.asin(Math.min(1, (inner - Math.max(smallest, Math.min(inner, hole))) / (2 * pin)));
  return { inner, outer, pin, span, tail, rise, smallest, angle };
}
// Width of the blade narrows towards its rounded tip.
export function bladeOuter(shape: Iris, a: number) {
  const { inner, outer, span } = shape;
  const t = Math.max(0, (a - (span - 0.55)) / 0.55);
  return inner + (outer - inner) * Math.sqrt(Math.max(0, 1 - t * t * 0.985));
}
export function bladeGeometry(shape: Iris) {
  const { inner, pin, span, tail, rise } = shape;
  const along = 44;
  // The first strip is a polished bevel that catches the light along the hole.
  const rows = [0, 0.045, 0.3, 0.65, 1];
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = [];
  const m = rows.length;
  for (const side of [1, -1]) {
    const base = position.length / 3;
    for (let i = 0; i <= along; i++) {
      const a = -tail + ((span + tail) * i) / along;
      const o = bladeOuter(shape, a);
      rows.forEach((w, j) => {
        const r = inner + (o - inner) * w;
        // Pin at the origin.
        position.push(Math.cos(a) * r - pin, Math.sin(a) * r, a * rise + side * 0.001);
        const lean = j === 0 ? -0.75 : j === 1 ? -0.12 : 0.05 * w;
        const l = Math.hypot(1, lean);
        normal.push((Math.cos(a) * lean) / l, (Math.sin(a) * lean) / l, side / l);
      });
    }
    for (let i = 0; i < along; i++)
      for (let j = 0; j < m - 1; j++) {
        const a = base + i * m + j,
          b = a + 1,
          c = a + m,
          d = c + 1;
        if (side > 0) index.push(a, b, c, b, d, c);
        else index.push(a, c, b, b, c, d);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setIndex(index);
  return g;
}
export function createIris(housing: number, material: Material) {
  const shape = irisShape(housing);
  const mesh = new InstancedMesh(bladeGeometry(shape), material, BLADES);
  mesh.frustumCulled = false;
  const o = new Object3D();
  function open(amount: number) {
    // 0 is the smallest pinhole, 1 is wide open.
    const hole = shape.smallest + (shape.inner - shape.smallest) * Math.max(0, Math.min(1, amount));
    const turn = shape.angle(hole);
    for (let i = 0; i < BLADES; i++) {
      const a = (i / BLADES) * Math.PI * 2;
      o.position.set(Math.cos(a) * shape.pin, Math.sin(a) * shape.pin, 0);
      o.rotation.set(0, 0, a + turn);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  open(1);
  return { mesh, open, shape };
}
