// Flat drawings of every frame, cut from the same outlines as the 3D. Worked out
// while the page is built; none of this reaches the browser. One unit is 1 mm.
import { SHAPES, buildShape } from '../_runtime/shapes';

type XY = [number, number];
const round = (v: number) => Math.round(v * 10) / 10;
// Points a straight line would pass through anyway are left out.
function thin(points: XY[], slack: number): XY[] {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points[points.length - 1]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0,
    at = 0;
  points.forEach((p, i) => {
    const d = l
      ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l
      : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > far) ((far = d), (at = i));
  });
  if (far <= slack) return [a, b];
  return [...thin(points.slice(0, at + 1), slack).slice(0, -1), ...thin(points.slice(at), slack)];
}
const path = (points: XY[]) => 'M' + points.map((p) => p.map(round).join(' ')).join('L') + 'Z';
const pairs = (flat: Float64Array): XY[] =>
  Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] * 10, -flat[i * 2 + 1] * 10]);
const flip = (points: XY[]): XY[] => points.map(([x, y]): XY => [-x, y]).reverse();

export const drawings = SHAPES.map((id) => {
  const { flat, anchors } = buildShape(id);
  const ring = pairs(flat.lens);
  const half = ring.length >> 1;
  const lens = [
    ...thin(ring.slice(0, half + 1), 0.16).slice(0, -1),
    ...thin(ring.slice(half), 0.16),
  ];
  const edge = thin(pairs(flat.half), 0.16);
  const nose = Math.min(...ring.map(([x, y]) => (Math.abs(y + anchors.bridge * 10) < 3 ? x : 99)));
  const far = Math.max(...ring.map(([x, y]) => (Math.abs(y + anchors.hinge * 10) < 3 ? x : 0)));
  const by = round(-anchors.bridge * 10),
    hy = round(-anchors.hinge * 10);
  const arch = (y: number, rise: number) =>
    `M${round(-nose)} ${round(y)}Q0 ${round(y - rise)} ${round(nose)} ${round(y)}`;
  return {
    id,
    lenses: path(lens) + path(flip(lens)),
    front: path([...edge, ...flip(edge)]),
    wire:
      arch(id === 'pilot' ? by + 5 : by, 5) +
      (id === 'pilot' ? arch(by - 6, 1.5) : '') +
      `M${round(far)} ${hy}H69M${round(-far)} ${hy}H-69`,
  };
});
