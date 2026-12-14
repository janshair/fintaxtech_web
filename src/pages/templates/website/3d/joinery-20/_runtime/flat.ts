// A front elevation of the piece, drawn in lines with its rough sizes: the
// MAKE IT picture when 3D is off, and the drawing on the job ticket.
import type { PieceId } from '../../../../../../content/joinery-demo';

export type Drawing = {
  piece: PieceId;
  width: number; // cm
  height: number; // cm (the table: its width front to back)
  option: string;
  handle: string;
  fill: string; // timber or paint colour
};

const r = (n: number) => Math.round(n * 10) / 10;

export function elevation(d: Drawing, opts: { pencil?: boolean } = {}) {
  const lines: string[] = [];
  const fills: string[] = [];
  const box = (x: number, y: number, w: number, h: number, cls = '') =>
    lines.push(`<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"${cls ? ` class="${cls}"` : ''}/>`);
  const line = (x1: number, y1: number, x2: number, y2: number, cls = '') =>
    lines.push(`<path d="M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}"${cls ? ` class="${cls}"` : ''}/>`);
  const solid = (x: number, y: number, w: number, h: number) =>
    fills.push(`<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"/>`);
  const knob = (x: number, y: number) => {
    if (d.handle === 'knob') lines.push(`<circle cx="${r(x)}" cy="${r(y)}" r="1.6" class="h"/>`);
    if (d.handle === 'bar') line(x, y - 6, x, y + 6, 'h');
    if (d.handle === 'cutout') line(x, y - 4, x, y + 4, 'h');
  };
  const W = d.width;
  // Height of the drawing in cm (y grows down from the top).
  let H = d.height;
  let label = `${W} × ${d.height} cm`;
  if (d.piece === 'alcove') {
    const HC = 84;
    H = d.height;
    const top = H - HC;
    solid(0, top, W, HC);
    box(0, top, W, HC);
    line(0, top + 2.2, W, top + 2.2);
    line(2, H - 8, W - 2, H - 8);
    const dw = (W - 4) / 2;
    box(2.2, top + 2.6, dw - 0.4, HC - 12.6, 'd');
    box(W / 2 + 0.2, top + 2.6, dw - 0.4, HC - 12.6, 'd');
    knob(W / 2 - 5, top + 30);
    knob(W / 2 + 5, top + 30);
    const n = Number(d.option) || 3;
    const gap = top / n;
    for (let i = 1; i <= n; i++) {
      const y = top - gap * i + 4.4;
      solid(0, y - 4.4, W, 4.4);
      box(0, y - 4.4, W, 4.4);
    }
    // The alcove walls, dashed.
    line(-0.6, -8, -0.6, H, 'wall');
    line(W + 0.6, -8, W + 0.6, H, 'wall');
  } else if (d.piece === 'wardrobe') {
    const rows = Number(d.option) || 0;
    solid(0, 0, W, H);
    box(0, 0, W, H);
    line(0, 2.2, W, 2.2);
    line(2, H - 8, W - 2, H - 8);
    const y0 = H - 8 - 1.8 - rows * 21 - (rows ? 1.8 : 0);
    const dw = (W - 4) / 2;
    // Over 150 cm: two pairs of doors either side of a centre post.
    const bays = W > 150 ? 2 : 1;
    const ow = (W - 4 - (bays - 1) * 4) / bays;
    for (let b = 0; b < bays; b++) {
      const x = 2 + b * (ow + 4);
      box(x + 0.2, 2.6, ow / 2 - 0.4, y0 - 3, 'd');
      box(x + ow / 2 + 0.2, 2.6, ow / 2 - 0.4, y0 - 3, 'd');
      knob(x + ow / 2 - 5, H - 105);
      knob(x + ow / 2 + 5, H - 105);
    }
    for (let i = 0; i < rows; i++) {
      const y = H - 8 - 1.8 - (i + 1) * 21;
      box(2.6, y + 0.3, dw - 1, 20.4, 'd');
      box(W / 2 + 0.6, y + 0.3, dw - 1, 20.4, 'd');
      knob(2 + dw / 2, y + 10.5);
      knob(W / 2 + dw / 2, y + 10.5);
    }
    line(-0.6, -6, -0.6, H, 'wall');
    line(W + 0.6, -6, W + 0.6, H, 'wall');
    line(-14, -0.4, W + 14, -0.4, 'wall');
  } else if (d.piece === 'table') {
    H = 75;
    label = `${W} × ${d.height} cm, 75 high`;
    const legs = 7,
      inset = 4;
    solid(0, 0, W, 3.2);
    box(0, 0, W, 3.2);
    solid(inset, 3.2, legs, H - 3.2);
    solid(W - inset - legs, 3.2, legs, H - 3.2);
    box(inset, 3.2, legs, H - 3.2);
    box(W - inset - legs, 3.2, legs, H - 3.2);
    solid(inset + legs, 3.7, W - 2 * (inset + legs), 10);
    box(inset + legs, 3.7, W - 2 * (inset + legs), 10);
    if (d.option === 'round') lines.push(`<path d="M0 3.2Q0 0 1.4 0M${W} 3.2Q${W} 0 ${W - 1.4} 0" class="h"/>`);
  } else if (d.piece === 'seat') {
    const lidT = 2.6;
    const n = Math.max(2, Math.round((W - 4) / 42));
    solid(-1, 0, W + 2, lidT);
    box(-1, 0, W + 2, lidT);
    solid(0, lidT, W, H - lidT);
    box(0, lidT, W, H - lidT);
    const pw = (W - 4) / n;
    for (let i = 0; i < n; i++) box(2 + i * pw + 4.5, lidT + 6, pw - 9, H - lidT - 16, 'd');
    knob(W / 2, lidT / 2);
    if (d.option === 'yes') {
      lines.push(`<rect x="1" y="-6.5" width="${r(W - 2)}" height="6.5" rx="2.6" class="cushion"/>`);
    }
    // The window above, dashed.
    box(6, -132, W - 12, 120, 'wall');
    line(W / 2, -132, W / 2, -12, 'wall');
    line(6, -72, W - 6, -72, 'wall');
  } else {
    const n = Number(d.option) || 4;
    solid(0, 0, W, H);
    box(0, 0, W, H);
    line(2, 2.2, W - 2, 2.2);
    line(2, H - 7, W - 2, H - 7);
    const S = H - 2.2 - 7 - 2;
    const count = Math.max(1, Math.min(n, Math.floor(S / 24) - 1));
    const g = (S - count * 2) / (count + 1);
    lines.push(`<rect x="2" y="2.2" width="${r(W - 4)}" height="${r(H - 9.2)}" class="inside"/>`);
    for (let i = 1; i <= count; i++) {
      const y = H - 7 - 2 - i * g - (i - 1) * 2 - 2;
      box(2, y, W - 4, 2);
    }
    box(2, H - 9, W - 4, 2);
  }
  const top = d.piece === 'seat' ? -134 : d.piece === 'alcove' ? -10 : -8;
  const pad = 16;
  const vb = [-pad - 10, top - 4, W + pad * 2 + 20, H - top + pad + 18];
  // Dimension lines, in pencil.
  const dim = [
    `<path class="dim" d="M0 ${r(H + 9)}H${W}M0 ${r(H + 5)}v8M${W} ${r(H + 5)}v8"/>`,
    `<text class="dim-t" x="${r(W / 2)}" y="${r(H + 19)}" text-anchor="middle">${W} cm</text>`,
  ];
  if (d.piece !== 'table') {
    dim.push(`<path class="dim" d="M${r(W + 9)} 0V${r(H)}M${r(W + 5)} 0h8M${r(W + 5)} ${r(H)}h8"/>`);
    dim.push(
      `<text class="dim-t" x="${r(W + 13)}" y="${r(H / 2)}" transform="rotate(90 ${r(W + 13)} ${r(H / 2)})" text-anchor="middle">${d.height} cm</text>`,
    );
  } else {
    dim.push(`<path class="dim" d="M${r(W + 9)} 0V${H}M${r(W + 5)} 0h8M${r(W + 5)} ${H}h8"/>`);
    dim.push(`<text class="dim-t" x="${r(W + 13)}" y="${r(H / 2)}" transform="rotate(90 ${r(W + 13)} ${r(H / 2)})" text-anchor="middle">75 cm</text>`);
  }
  return {
    label,
    svg: `<svg viewBox="${vb.map(r).join(' ')}" class="elevation${opts.pencil ? ' pencil' : ''}" aria-hidden="true" focusable="false"><g class="fill" style="fill:${d.fill}">${fills.join('')}</g><g class="ink">${lines.join('')}</g><g class="dims">${dim.join('')}</g></svg>`,
  };
}
