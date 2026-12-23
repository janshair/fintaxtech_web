// The roof as the roofer would chalk it on a slate: a few quick lines, and a
// cross where the visitor pointed.
import type { Hit, RoofKind } from './scene';
import { rand } from './parts';

export function sketch(kind: RoofKind, hit: Hit | null) {
  const r = rand(kind.length * 31 + 7);
  const j = (n: number) => n + (r() - 0.5) * 2.4;
  // Nobody draws a straight line on a slate: every one bows a little.
  const line = (x0: number, y0: number, x1: number, y1: number, w = 1) =>
    `<path stroke-width="${2.4 * w}" d="M${j(x0).toFixed(1)} ${j(y0).toFixed(1)}Q${j((x0 + x1) / 2).toFixed(1)} ${(j((y0 + y1) / 2) + 1).toFixed(1)} ${j(x1).toFixed(1)} ${j(y1).toFixed(1)}"/>`;
  let s = '';
  // Where the cross goes: x along the eaves, up by height on the real roof.
  let x = 150,
    y = 80;
  if (kind === 'flat') {
    s += line(40, 18, 40, 142) + line(40, 18, 58, 18) + line(58, 18, 58, 66);
    s += line(58, 66, 262, 74, 1.4) + line(262, 74, 262, 86, 1.2) + line(58, 80, 262, 88);
    s += line(248, 88, 248, 142) + line(40, 142, 262, 142);
    if (hit) {
      x = hit.area === 'gutter' ? 260 : hit.area === 'ceiling' ? 150 : 160 + hit.p[0] * 70;
      y = hit.area === 'gutter' ? 78 : hit.area === 'ceiling' ? 96 : 68;
    }
  } else {
    const L = (t: number) => 62 - 34 * t,
      R = (t: number) => 238 + 34 * t,
      Y = (t: number) => 36 + 72 * t;
    s +=
      line(L(0), Y(0), R(0), Y(0), 1.5) +
      line(L(1), Y(1), R(1), Y(1), 1.3) +
      line(L(0), Y(0), L(1), Y(1)) +
      line(R(0), Y(0), R(1), Y(1));
    const rows = 5;
    for (let i = 1; i < rows; i++) {
      const t = i / rows;
      s += line(L(t), Y(t), R(t), Y(t), 0.6);
    }
    for (let i = 0; i < rows; i++)
      for (let k = 1; k < 8; k++) {
        const u = (k + (i % 2) / 2) / 8,
          a = i / rows,
          b = (i + 1) / rows;
        if (u < 0.98) s += line(mix(L(a), R(a), u), Y(a), mix(L(b), R(b), u), Y(b), 0.45);
      }
    // Chimney, gutter, wall.
    s +=
      line(196, 42, 196, 8) +
      line(222, 42, 222, 8) +
      line(190, 8, 228, 8, 1.3) +
      line(196, 42, 222, 46);
    s +=
      line(22, 113, 278, 113, 1.6) +
      line(40, 116, 40, 148) +
      line(48, 118, 48, 146, 0.7) +
      line(252, 116, 252, 146, 0.7);
    if (hit) {
      // Slope distance from the eaves, 0 to 1, read off the height.
      const up = Math.min(1, Math.max(0, (hit.p[1] - 0.76) / 0.96));
      const t = 1 - up;
      x = mix(L(t), R(t), Math.min(0.97, Math.max(0.03, (hit.p[0] + 1) / 2)));
      y = Y(t);
      if (hit.area === 'ridge') y = 36;
      if (hit.area === 'gutter') y = 112;
      if (hit.area === 'chimney') [x, y] = [209, 26];
      if (hit.area === 'ceiling') [x, y] = [90, 132];
      if (hit.still && hit.area === 'slope') [x, y] = [mix(L(0.5), R(0.5), 0.36), Y(0.5)];
    }
  }
  if (hit)
    s += `<g class="x">${line(x - 11, y - 10, x + 11, y + 10, 2)}${line(x + 11, y - 11, x - 10, y + 11, 2)}</g>`;
  return `<svg viewBox="0 0 300 156" role="img" aria-label="A chalk sketch of the roof${hit ? ' with a cross where you pointed' : ''}.">${s}</svg>`;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
