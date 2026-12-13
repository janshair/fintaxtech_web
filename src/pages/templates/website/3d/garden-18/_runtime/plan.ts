// A top-down sketch of the planned garden, drawn as SVG from the visitor's
// choices. It goes on the back of the visit card, and stands in for the 3D
// plot in "Your garden" when WebGL is off. Only fixed shapes and colours from
// this file go into the markup: nothing the visitor typed.
import { LAYOUT, PATH } from './layout';

export type PlanState = {
  tidy: boolean; // any help chosen: the plot is cleared and cut
  mown: boolean;
  trimmed: boolean;
  weeded: boolean;
  features: string[];
  patio: string; // colours
  deck: string;
  fence: string; // closeboard | slatted | trellis
  flowers: string[];
};

const U = 20; // SVG units per plot unit
const p = (v: number) => +((v + 5.25) * U).toFixed(1);
const w = (a: number, b: number) => +((b - a) * U).toFixed(1);
const rect = (r: readonly number[], attrs: string) =>
  `<rect x="${p(r[0])}" y="${p(r[1])}" width="${w(r[0], r[2])}" height="${w(r[1], r[3])}" ${attrs}/>`;

export function planSVG(s: PlanState, id: string) {
  const out: string[] = [];
  const has = (f: string) => s.features.includes(f);
  out.push(
    `<defs><pattern id="${id}-shag" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#5d7c33"/><path d="M1 7l1.5-5M4.5 8l1-6M7 6.5l-1-4" stroke="#8aa94a" stroke-width="1.1" stroke-linecap="round"/></pattern>` +
      `<pattern id="${id}-soil" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#6b4a33"/><circle cx="1.5" cy="2" r=".8" fill="#5a3d2a"/><circle cx="4.5" cy="4.6" r=".7" fill="#7d5a3c"/></pattern></defs>`,
  );
  // The plot, soil first, then grass over it if nothing has been done yet.
  out.push(`<rect x="0" y="0" width="210" height="210" rx="10" fill="url(#${id}-soil)"/>`);
  if (!s.tidy)
    out.push(`<rect x="0" y="9" width="210" height="201" rx="10" fill="url(#${id}-shag)"/>`);

  // Lawn: stripes when mown (brighter when it's new turf), shaggy when not.
  const L = LAYOUT.lawn;
  if (s.tidy && (s.mown || has('lawn'))) {
    const [a, b] = has('lawn') ? ['#7cb24b', '#64a03b'] : ['#6ea442', '#58893a'];
    for (let x = L[0], i = 0; x < L[2]; x += 1.05, i++)
      out.push(rect([x, L[1], Math.min(x + 1.05, L[2]), L[3]], `fill="${i % 2 ? a : b}"`));
    out.push(rect(L, 'fill="none" stroke="#3a2a1c" stroke-width="1.2"'));
  } else if (s.tidy) out.push(rect(L, `fill="url(#${id}-shag)"`));

  // Paving: a new patio, or the old one.
  if (has('patio')) {
    out.push(rect(LAYOUT.patio, `fill="${s.patio}" stroke="#00000033" stroke-width="1"`));
    const [x0, z0, x1, z1] = LAYOUT.patio;
    for (let z = z0 + 0.75; z < z1; z += 0.75)
      out.push(`<path d="M${p(x0)} ${p(z)}H${p(x1)}" stroke="#0000002e" stroke-width="1.2"/>`);
    for (let x = x0 + 0.9; x < x1; x += 0.9)
      out.push(`<path d="M${p(x)} ${p(z0)}V${p(z1)}" stroke="#0000002e" stroke-width="1.2"/>`);
  } else {
    out.push(
      rect(
        LAYOUT.oldPatio,
        `fill="${s.tidy && s.weeded ? '#bdb19c' : '#8f8f6c'}" stroke="#00000030"`,
      ),
    );
  }
  if (has('decking')) {
    const [x0, z0, x1, z1] = LAYOUT.deck;
    out.push(rect(LAYOUT.deck, `fill="${s.deck}" stroke="#0000004d" stroke-width="1"`));
    for (let z = z0 + 0.245; z < z1; z += 0.245)
      out.push(`<path d="M${p(x0)} ${p(z)}H${p(x1)}" stroke="#00000033" stroke-width=".9"/>`);
  }

  // Beds: planted in the chosen colours, or bare soil.
  for (const bed of [LAYOUT.border, LAYOUT.backBed]) {
    out.push(rect(bed, `fill="url(#${id}-soil)" rx="3"`));
    if (has('planting')) {
      const [x0, z0, x1, z1] = bed;
      let i = 0;
      for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.42, i++) {
        const z = i % 2 ? z0 + 0.25 : z1 - 0.3;
        out.push(`<circle cx="${p(x)}" cy="${p(z)}" r="5.2" fill="#3f6f35"/>`);
        out.push(
          `<circle cx="${p(x)}" cy="${p(z)}" r="2.6" fill="${s.flowers[i % s.flowers.length]}"/>`,
        );
      }
    }
  }

  // Hedge: squared off, or shaggy round the edges.
  const H = LAYOUT.hedge;
  out.push(rect(H, `fill="#2f5a2f" rx="${s.tidy && s.trimmed ? 2 : 7}"`));
  if (!(s.tidy && s.trimmed))
    for (let z = H[1]; z < H[3]; z += 0.5)
      out.push(`<circle cx="${p(H[2]) - 2}" cy="${p(z)}" r="5" fill="#3d6d38"/>`);

  // Raised beds and the stepping-stone path.
  if (has('raised'))
    for (const bed of LAYOUT.raised) {
      out.push(rect(bed, 'fill="#3f2b1e" stroke="#7d5a3c" stroke-width="3" rx="2"'));
      const [x0, z0, x1, z1] = bed;
      for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.3)
        out.push(`<circle cx="${p(x)}" cy="${p((z0 + z1) / 2)}" r="2.4" fill="#6fae45"/>`);
    }
  if (has('path'))
    for (const [x, z] of PATH)
      out.push(
        `<ellipse cx="${p(x)}" cy="${p(z)}" rx="6.6" ry="5.8" fill="#d8cfbe" stroke="#9a8f7c" stroke-width=".8"/>`,
      );

  // The tree in the front corner.
  out.push(
    `<circle cx="${p(-4.15)}" cy="${p(4.45)}" r="20" fill="#00000022"/><circle cx="${p(-4.3)}" cy="${p(4.3)}" r="19" fill="#4a8a3e"/><circle cx="${p(-4.6)}" cy="${p(4.0)}" r="9" fill="#5a9a46"/>`,
  );

  // House along the back edge, with the back door.
  out.push(`<rect x="0" y="0" width="${p(1.05)}" height="9" rx="2" fill="#b25d3b"/>`);
  out.push(
    `<rect x="${p(-3.55)}" y="4" width="20" height="9" rx="1.5" fill="#2f5f73" stroke="#f6f1e6" stroke-width="1.5"/>`,
  );

  // Fence down the right and along the back right, with the gate.
  const fenceColour = has('fencing') ? (s.fence === 'slatted' ? '#6b5444' : '#b5875a') : '#8a6a4b';
  const dash = has('fencing') && s.fence === 'slatted' ? ' stroke-dasharray="7 2"' : '';
  const x = p(4.97);
  out.push(
    `<path d="M${p(1.05)} ${p(-4.97)}H${x}V${p(2.4)}M${x} ${p(3.8)}V${p(4.97)}" fill="none" stroke="${fenceColour}" stroke-width="5" stroke-linecap="round"${dash}/>`,
  );
  if (has('fencing') && s.fence === 'trellis')
    out.push(
      `<path d="M${p(1.05)} ${p(-4.97)}H${x}V${p(2.4)}M${x} ${p(3.8)}V${p(4.97)}" fill="none" stroke="#f3ead6" stroke-width="1.2" stroke-dasharray="2 4"/>`,
    );
  out.push(
    `<path d="M${x} ${p(2.45)}V${p(3.75)}" stroke="#3f6b4f" stroke-width="5" stroke-linecap="round"/>`,
  );
  return out.join('');
}
