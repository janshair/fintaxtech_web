// The visitor's dog as a quick line drawing: for the tag, the "same again"
// cards and wherever 3D is off. Size, coat, colour and ribbon all show.
import { colours, ribbons } from '../../../../../../content/grooming-demo';
import type { CoatType, ColourId } from './fur';
import type { Size } from './dog';

export type Drawn = {
  size: Size;
  coat: CoatType;
  colour: ColourId;
  wear: 'bandana' | 'bow' | 'none';
  ribbon: string;
};
type P = [number, number];

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
// A closed, evenly stepped curve through a few points.
function around(points: P[], step = 1.6) {
  const n = points.length,
    raw: P[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    for (let j = 0; j < 24; j++) {
      const t = j / 24;
      raw.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
        ) as P,
      );
    }
  }
  const out: P[] = [];
  let last = raw[raw.length - 1];
  for (const p of raw) if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= step) out.push((last = p));
  return out;
}
// Hair along the edge: none, tufts, curls or whiskers.
const EDGE: Record<CoatType, (at: number, r: () => number) => number> = {
  smooth: () => 0,
  double: (at) => 4.6 * Math.pow(1 - ((at / 10) % 1), 1.5),
  curly: (at) => 5 * Math.abs(Math.sin(at / 3.7)),
  wiry: (at, r) => (Math.floor(at / 2.6) % 2 ? 1 + r() * 7 : 0),
};
function hairy(points: P[], coat: CoatType, amount: number, seed: number) {
  const line = around(points),
    r = seeded(seed);
  let area = 0;
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length];
    area += p[0] * q[1] - q[0] * p[1];
  });
  const out = Math.sign(area);
  return (
    line
      .map((p, i) => {
        const a = line[(i - 1 + line.length) % line.length],
          b = line[(i + 1) % line.length];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const h = EDGE[coat](i * 1.6, r) * amount;
        return `${i ? 'L' : 'M'}${(p[0] + ((b[1] - a[1]) / l) * out * h).toFixed(1)} ${(p[1] - ((b[0] - a[0]) / l) * out * h).toFixed(1)}`;
      })
      .join('') + 'Z'
  );
}
const oval = (x: number, y: number, rx: number, ry: number, turn = 0): P[] =>
  Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2,
      c = Math.cos(a) * rx,
      s = Math.sin(a) * ry;
    return [
      x + c * Math.cos(turn) - s * Math.sin(turn),
      y + c * Math.sin(turn) + s * Math.cos(turn),
    ];
  });

const BUILD: Record<Size, { leg: number; long: number; deep: number; head: number; nose: number }> =
  {
    small: { leg: 18, long: 31, deep: 20, head: 27, nose: 8 },
    medium: { leg: 30, long: 39, deep: 21, head: 25, nose: 11 },
    large: { leg: 44, long: 45, deep: 22, head: 23, nose: 14 },
  };

export function sketch({ size, coat, colour, wear, ribbon }: Drawn) {
  const b = BUILD[size],
    [main, second] = colours.find((c) => c.id === colour)!.swatch,
    cloth = ribbons.find((r) => r.id === ribbon)!.hex;
  const floor = 150,
    by = floor - b.leg - b.deep * 0.8,
    bx = 84;
  const hx = bx + b.long + 9,
    hy = by - b.deep - b.head * 0.72;
  const H = b.head;
  const leg = (x: number): P[] => [
    [x - 8, by],
    [x + 8, by],
    [x + 8, floor - 9],
    [x + 13, floor - 5],
    [x + 11, floor],
    [x - 8, floor],
  ];
  const tail: P[] = [
    [bx - b.long + 4, by - 8],
    [bx - b.long - 12, by - 22],
    [bx - b.long - 9, by - 46],
    [bx - b.long + 3, by - 50],
    [bx - b.long + 1, by - 30],
    [bx - b.long + 12, by - 14],
  ];
  const parts: [P[], string, number][] = [
    [tail, second, 1.1],
    [leg(bx - b.long * 0.62), main, 0.55],
    [leg(bx + b.long * 0.72), main, 0.55],
    [oval(bx, by, b.long + 6, b.deep), main, 1],
    [oval(bx + b.long * 0.8, by - b.deep * 0.75, 17, 21, 0.5), main, 1],
    [oval(hx, hy, H * 1.04, H * 0.95), main, 0.8],
    [oval(hx + H * 0.72, hy + H * 0.34, H * 0.42 + b.nose * 0.5, H * 0.36), main, 0.5],
  ];
  const paths = parts.map(([p, fill, amount], i) => [hairy(p, coat, amount, 31 + i * 7), fill]);
  // One outline round the whole dog: ink under everything, then the colours.
  let s = paths.map(([d]) => `<path class="ink" d="${d}"/>`).join('');
  s += paths.map(([d, fill]) => `<path d="${d}" fill="${fill}"/>`).join('');
  s += `<path d="${hairy(oval(bx - b.long * 0.25, by - b.deep * 0.5, b.long * 0.5, b.deep * 0.5), coat, 0.5, 5)}" fill="${second}"/>`;
  if (wear === 'bandana') {
    const x = bx + b.long * 0.86,
      y = by - b.deep * 1.1;
    s += `<path class="line" fill="${cloth}" d="M${x - 14} ${y - 5}Q${x + 4} ${y + 9} ${x + 23} ${y + 1}Q${x + 17} ${y + 23} ${x + 11} ${y + 33}Q${x - 6} ${y + 18} ${x - 14} ${y - 5}Z"/>`;
  }
  s += `<path class="line" fill="${second}" d="${hairy(oval(hx - H * 0.42, hy + H * 0.3, H * 0.36, H * 0.78, 0.18), coat, 0.7, 77)}"/>`;
  const nx = hx + H * 1.02 + b.nose * 0.5;
  s += `<ellipse class="dot" cx="${nx}" cy="${hy + H * 0.18}" rx="5" ry="4"/>`;
  s += `<circle class="dot" cx="${hx + H * 0.36}" cy="${hy - H * 0.06}" r="3.4"/><circle cx="${hx + H * 0.36 - 1}" cy="${hy - H * 0.06 - 1.2}" r="1.1" fill="#fff"/>`;
  s += `<path class="line" fill="none" d="M${nx - 3} ${hy + H * 0.44}Q${nx - 12} ${hy + H * 0.62} ${nx - 20} ${hy + H * 0.44}"/>`;
  if (wear === 'bow') {
    const x = hx + 3,
      y = hy - H * 0.98;
    s += `<g class="line" fill="${cloth}"><path d="M${x} ${y}q-17-13-18 0t18 0M${x} ${y}q17-13 18 0t-18 0"/><circle cx="${x}" cy="${y}" r="3.500"/></g>`;
  }
  return `<svg viewBox="0 0 190 158" class="drawn" aria-hidden="true"><path class="floor" d="M22 151q70 5 142 0"/>${s}</svg>`;
}
