// Four looks, plus golden hour. Each is a saturation and a tone curve per
// channel. The same numbers drive the SVG filter on the page's photos and the
// shader on the camera's rear screen, so both always match, and changing the
// look never downloads anything.
export type LookId = 'airy' | 'film' | 'moody' | 'clean';
type Curve = [number, number, number, number, number];
export type Look = {
  id: LookId;
  name: string;
  line: string;
  saturation: number;
  r: Curve;
  g: Curve;
  b: Curve;
};
export const looks: Look[] = [
  {
    id: 'airy',
    name: 'Bright and airy',
    line: 'Big windows, soft shadows, everyone looks well rested.',
    saturation: 0.9,
    r: [0.12, 0.44, 0.7, 0.9, 1],
    g: [0.12, 0.43, 0.69, 0.885, 0.99],
    b: [0.135, 0.43, 0.675, 0.87, 0.97],
  },
  {
    id: 'film',
    name: 'Warm film',
    line: 'Like the good photo in the biscuit tin. Soft blacks, honeyed whites.',
    saturation: 0.95,
    r: [0.075, 0.32, 0.61, 0.86, 0.99],
    g: [0.07, 0.285, 0.55, 0.795, 0.945],
    b: [0.11, 0.27, 0.485, 0.7, 0.87],
  },
  {
    id: 'moody',
    name: 'Moody',
    line: 'Low light, deep shadow. Good for rain, whisky and Mondays.',
    saturation: 0.7,
    r: [0.03, 0.17, 0.375, 0.6, 0.83],
    g: [0.032, 0.16, 0.35, 0.57, 0.79],
    b: [0.055, 0.175, 0.345, 0.55, 0.75],
  },
  {
    id: 'clean',
    name: 'Clean and crisp',
    line: 'True colours, sharp edges, nothing to hide behind.',
    saturation: 1.1,
    r: [0, 0.215, 0.53, 0.82, 1],
    g: [0, 0.22, 0.535, 0.825, 1],
    b: [0.005, 0.23, 0.545, 0.835, 1],
  },
];
// Rec. 709 saturation matrix, the one browsers use for saturate().
export function saturation(s: number) {
  const [r, g, b] = [0.213, 0.715, 0.072];
  return [
    r + (1 - r) * s,
    g - g * s,
    b - b * s,
    r - r * s,
    g + (1 - g) * s,
    b - b * s,
    r - r * s,
    g - g * s,
    b + (1 - b) * s,
  ];
}
// Golden hour warms whatever look is on: reds lift, blues sink.
export function grade(id: LookId, gold = false): Look {
  const look = looks.find((l) => l.id === id)!;
  if (!gold) return look;
  const bend = (c: Curve, by: Curve) =>
    c.map((v, i) => +Math.min(1, Math.max(0, v + by[i])).toFixed(3)) as Curve;
  return {
    ...look,
    saturation: look.saturation * 1.08,
    r: bend(look.r, [0.03, 0.06, 0.075, 0.06, 0.02]),
    g: bend(look.g, [0.01, 0.015, 0.01, 0, -0.03]),
    b: bend(look.b, [-0.02, -0.05, -0.095, -0.14, -0.19]),
  };
}
export function svgFilter(look: Look, id: string = look.id) {
  const m = saturation(look.saturation).map((v) => v.toFixed(4));
  const rows = [0, 3, 6].map((i) => `${m[i]} ${m[i + 1]} ${m[i + 2]} 0 0`).join(' ');
  const f = (c: string, t: Curve) => `<feFunc${c} type="table" tableValues="${t.join(' ')}"/>`;
  return `<filter id="look-${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${rows} 0 0 0 1 0"/><feComponentTransfer>${f('R', look.r)}${f('G', look.g)}${f('B', look.b)}</feComponentTransfer></filter>`;
}
