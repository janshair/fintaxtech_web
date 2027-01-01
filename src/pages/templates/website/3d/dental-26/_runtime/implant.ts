// The implant post and the abutment that joins it to the crown, turned in code.
import { BufferAttribute, BufferGeometry, LatheGeometry, Vector2 } from 'three';

const plain = (g: BufferGeometry) => {
  const n = g.attributes.position.count;
  const bake = new Uint8Array(n * 2).fill(255);
  g.setAttribute('bake', new BufferAttribute(bake, 2, true));
  return g;
};
export const POST = { top: -0.3, bottom: -1.76, r: 0.33 };

export function postGeometry(around = 72, along = 220) {
  const pos: number[] = [],
    index: number[] = [];
  const length = POST.top - POST.bottom;
  for (let j = 0; j <= along; j++) {
    const t = j / along;
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      // A rounded thread that fades in below a smooth neck and out at the tip.
      const turn = t * 11 + i / around;
      const saw = turn - Math.floor(turn);
      const ridge = Math.pow(0.5 + 0.5 * Math.cos((saw - 0.5) * Math.PI * 2), 2.2);
      const on =
        Math.min(1, Math.max(0, (t - 0.1) / 0.05)) * Math.min(1, Math.max(0, (0.97 - t) / 0.08));
      const body =
        POST.r *
        (1 - 0.3 * t * t) *
        (t > 0.93 ? Math.sqrt(Math.max(0, 1 - ((t - 0.93) / 0.07) ** 2)) : 1);
      const r = body - 0.055 * on * (1 - ridge);
      pos.push(Math.cos(a) * r, POST.top - t * length, Math.sin(a) * r);
    }
  }
  const w = around + 1;
  for (let j = 0; j < along; j++)
    for (let i = 0; i < around; i++) {
      const a = j * w + i;
      index.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // Close the seam in the normals.
  const n = g.attributes.normal;
  for (let j = 0; j <= along; j++)
    n.setXYZ(j * w + around, n.getX(j * w), n.getY(j * w), n.getZ(j * w));
  return plain(g);
}
const turned = (points: [number, number][]) =>
  plain(
    new LatheGeometry(
      points.map(([r, y]) => new Vector2(r, y)),
      64,
    ),
  );
export const capGeometry = () =>
  turned([
    [0.13, -0.42],
    [0.13, -0.31],
    [0.15, -0.3],
    [0.31, -0.3],
    [0.33, -0.315],
  ]);
export const abutmentGeometry = () =>
  turned([
    [0, -0.7],
    [0.11, -0.7],
    [0.12, -0.3],
    [0.3, -0.298],
    [0.315, -0.27],
    [0.33, -0.2],
    [0.43, -0.04],
    [0.5, 0.03],
    [0.505, 0.06],
    [0.49, 0.075],
    [0.44, 0.08],
    [0.425, 0.1],
    [0.36, 0.68],
    [0.345, 0.72],
    [0.3, 0.745],
    [0.14, 0.75],
    [0.13, 0.735],
    [0.13, 0.6],
    [0, 0.6],
  ]);
