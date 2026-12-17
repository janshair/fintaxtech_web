// Draws the brand block's faces on 2D canvases. The same canvases feed the 3D
// block (as textures) and the flat 2×3 fallback, so both always agree.
import {
  BODY,
  bizInfo,
  contrast,
  initial,
  onColour,
  palettes,
  swatches,
  typeStyles,
  type Brand,
  type Mark,
  type Palette,
  type Part,
} from './brand';

export type FaceId = 'logo' | 'palette' | 'type' | 'video' | 'sign' | 'pack';
export const faceOrder: FaceId[] = ['logo', 'video', 'palette', 'type', 'sign', 'pack'];
type Ctx = CanvasRenderingContext2D;

export const MONO = 'KC Geist Mono';
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
const easeBack = (t: number) => {
  const c = 1.4;
  t = clamp(t);
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
// 0 to 1 for an element that starts at `delay` (share of the redraw) and lasts `dur`.
export const appear = (t: number, delay = 0, dur = 0.5) => clamp((t - delay) / dur);

export function mixHex(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return (
    '#' +
    pa
      .map((v, i) =>
        Math.round(v + (pb[i] - v) * k)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
const font = (family: string, size: number, weight = '') =>
  `${weight} ${Math.round(size * 100) / 100}px "${family}", ui-sans-serif, system-ui, sans-serif`.trim();

const nativeSpacing =
  typeof CanvasRenderingContext2D !== 'undefined' &&
  'letterSpacing' in CanvasRenderingContext2D.prototype;
// Text with tracking. Canvas letterSpacing where the browser has it, otherwise
// glyph by glyph (good enough at display sizes).
export function trackedText(ctx: Ctx, text: string, x: number, y: number, track: number) {
  const size = parseFloat(ctx.font.match(/([\d.]+)px/)?.[1] ?? '16');
  const spacing = track * size;
  if (nativeSpacing) {
    ctx.letterSpacing = spacing + 'px';
    // letterSpacing adds space after the last glyph too: take it back so centred text stays centred.
    const shift =
      ctx.textAlign === 'center' ? spacing / 2 : ctx.textAlign === 'right' ? spacing : 0;
    ctx.fillText(text, x + shift, y);
    ctx.letterSpacing = '0px';
    return;
  }
  if (!spacing) return ctx.fillText(text, x, y);
  const chars = [...text];
  const width = measureTracked(ctx, text, track);
  const align = ctx.textAlign;
  let cx = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = align;
}
export function measureTracked(ctx: Ctx, text: string, track: number) {
  const size = parseFloat(ctx.font.match(/([\d.]+)px/)?.[1] ?? '16');
  return ctx.measureText(text).width + Math.max(0, [...text].length - 1) * track * size;
}
// Largest size (up to max) at which text fits the width.
export function fit(ctx: Ctx, text: string, family: string, maxW: number, max: number, track = 0) {
  ctx.font = font(family, 100);
  const w = measureTracked(ctx, text, track);
  return Math.min(max, (100 * maxW) / Math.max(1, w));
}
// Word wrap into at most `lines` lines.
export function wrap(ctx: Ctx, text: string, maxW: number, lines = 3) {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = word;
    } else line = test;
  }
  if (line) out.push(line);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = out[lines - 1].replace(/\s*\S*$/, '…');
  }
  return out;
}
// Avoid a lone word on the last line of a heading: rebalance two-line wraps.
export function balance(ctx: Ctx, text: string, maxW: number) {
  const lines = wrap(ctx, text, maxW, 4);
  if (lines.length !== 2) return lines;
  const words = text.split(/\s+/);
  let best = lines,
    worst = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '),
      b = words.slice(i).join(' ');
    const wa = ctx.measureText(a).width,
      wb = ctx.measureText(b).width;
    if (wa > maxW || wb > maxW) continue;
    const d = Math.abs(wa - wb);
    if (d < worst) {
      worst = d;
      best = [a, b];
    }
  }
  return best;
}

// --------------------------------------------------------------------- mark
// A part's colour on a given ground. On the brand's own paper it is full
// colour (any part too close to the paper falls back to the brand colour or
// ink); on any other ground the whole mark goes one colour, reversed out,
// the way a real identity handles a sleeve or a van.
function fillOf(p: Palette, f: Part['fill'], ground: string, mono?: string) {
  if (f === 'ground') return ground;
  if (mono) return mono;
  const c =
    f === 'ink' ? p.ink.hex : f === 'main' ? p.main.hex : f === 'second' ? p.second.hex : p.pop.hex;
  if (contrast(c, ground) >= 1.5) return c;
  return contrast(p.main.hex, ground) >= 1.5 ? p.main.hex : p.ink.hex;
}

function partPath(ctx: Ctx, part: Part, u: number, mark: Mark, inset: number) {
  const w = part.w * u - inset * 2,
    h = part.h * u - inset * 2;
  const x = -w / 2,
    y = -h / 2;
  ctx.beginPath();
  switch (part.prim) {
    case 'circle':
    case 'dot':
    case 'ring':
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'square': {
      const r = Math.min(w, h) * mark.radius;
      ctx.roundRect(x, y, w, h, r);
      break;
    }
    case 'bar': {
      const r = Math.min(Math.min(w, h) / 2, Math.min(w, h) * mark.radius * 1.4);
      ctx.roundRect(x, y, w, h, r);
      break;
    }
    case 'arch': {
      const r = w / 2;
      if (h <= r + 0.01) ctx.ellipse(0, y + h, r, h, 0, Math.PI, 0);
      else {
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, y + r);
        ctx.arc(0, y + r, r, Math.PI, 0);
        ctx.lineTo(x + w, y + h);
      }
      ctx.closePath();
      break;
    }
    case 'triangle': {
      const r = Math.min(w, h) * mark.radius * 0.5;
      ctx.moveTo(0, y);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, 0, y, r);
      ctx.arcTo(0, y, x + w, y + h, r);
      ctx.closePath();
      break;
    }
    case 'quarter':
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y);
      ctx.ellipse(x, y + h, w, h, 0, -Math.PI / 2, 0);
      ctx.closePath();
      break;
  }
}

// Draws the mark centred on (cx, cy), `size` px across. t animates the build.
// ground: the colour behind it. mono: draw it in one colour (reversed marks).
export function drawMark(
  ctx: Ctx,
  brand: Brand,
  mark: Mark,
  cx: number,
  cy: number,
  size: number,
  t = 1,
  ground?: string,
  mono?: string,
) {
  const p = palettes[brand.palette];
  const g = ground ?? p.bg.hex;
  const u = size / 12;
  const style = typeStyles[brand.type];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((mark.tilt * Math.PI) / 180);
  mark.parts.forEach((part, i) => {
    const k = appear(t, part.delay * 0.45, 0.55);
    if (k <= 0) return;
    const s = 0.55 + 0.45 * easeBack(k);
    ctx.save();
    ctx.globalAlpha = clamp(k * 2.5);
    ctx.translate(part.x * u, part.y * u + (1 - easeOut(k)) * u * 1.6);
    ctx.rotate((part.rot * Math.PI) / 180);
    ctx.scale(s, s);
    const colour = fillOf(p, part.fill, g, mono);
    const stroke = mark.stroke * u * 0.5;
    if (part.prim === 'ring') {
      const ring = part.outline ? stroke : Math.max(stroke * 1.4, part.w * u * 0.17);
      ctx.lineWidth = ring;
      ctx.strokeStyle = colour;
      partPath(ctx, part, u, mark, ring / 2);
      ctx.stroke();
    } else if (part.outline) {
      ctx.lineWidth = stroke;
      ctx.lineJoin = mark.radius > 0.15 ? 'round' : 'miter';
      ctx.strokeStyle = colour;
      partPath(ctx, part, u, mark, stroke / 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = colour;
      partPath(ctx, part, u, mark, 0);
      ctx.fill();
    }
    ctx.restore();
    // Overlap: the shared area takes the ink colour (knocked out to the ground
    // on a one-colour mark), so two shapes read as one.
    if (mark.construction === 'overlap' && i === 1 && !part.outline && k >= 1) {
      const a = mark.parts[0];
      ctx.save();
      ctx.translate(a.x * u, a.y * u);
      partPath(ctx, a, u, mark, 0);
      ctx.restore();
      ctx.save();
      ctx.clip();
      ctx.translate(part.x * u, part.y * u);
      ctx.fillStyle = mono ? g : contrast(p.ink.hex, g) >= 1.5 ? p.ink.hex : p.main.hex;
      partPath(ctx, part, u, mark, 0);
      ctx.fill();
      ctx.restore();
    }
  });
  if (mark.badge !== 'none') {
    const k = appear(t, 0.3, 0.5);
    const letter = initial(brand.name);
    ctx.globalAlpha = k;
    const badge = fillOf(p, mark.parts[0].fill, g, mono);
    ctx.fillStyle = mark.parts[0].outline ? badge : mono ? g : onColour(badge, p);
    ctx.font = font(style.family, size * 0.5 * style.scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(letter);
    const hgt = m.actualBoundingBoxAscent - m.actualBoundingBoxDescent;
    ctx.fillText(letter, 0, hgt / 2 + (1 - easeOut(k)) * u);
  }
  ctx.restore();
}

// How the name is set: capitals and tracking follow the personality.
export function wordStyle(brand: Brand, mark: Mark) {
  const style = typeStyles[brand.type];
  const caps = mark.caps && style.caps;
  return {
    text: caps ? brand.name.toUpperCase() : brand.name,
    track: caps ? mark.track + style.track : style.id === 'hand' ? 0 : mark.track * 0.4,
  };
}
// The business name in the chosen type style.
export function drawWordmark(
  ctx: Ctx,
  brand: Brand,
  mark: Mark,
  x: number,
  y: number,
  maxW: number,
  maxSize: number,
  colour: string,
  align: CanvasTextAlign = 'center',
  t = 1,
) {
  const style = typeStyles[brand.type];
  const { text, track } = wordStyle(brand, mark);
  const size = fit(ctx, text, style.family, maxW, maxSize * style.scale, track);
  const k = easeOut(appear(t, 0.35, 0.5));
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = colour;
  ctx.font = font(style.family, size);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  trackedText(ctx, text, x, y + (1 - k) * size * 0.4, track);
  ctx.restore();
  return size;
}

// Lockup: mark plus name, centred in a box.
export function drawLockup(
  ctx: Ctx,
  brand: Brand,
  mark: Mark,
  cx: number,
  cy: number,
  w: number,
  h: number,
  colour: string,
  t = 1,
  ground?: string,
  mono?: string,
) {
  if (mark.lockup === 'stacked') {
    const m = Math.min(w * 0.5, h * 0.58);
    drawMark(ctx, brand, mark, cx, cy - h * 0.14, m, t, ground, mono);
    drawWordmark(ctx, brand, mark, cx, cy + h * 0.33, w, h * 0.16, colour, 'center', t);
  } else {
    const m = Math.min(h * 0.62, w * 0.3);
    const style = typeStyles[brand.type];
    const { text, track } = wordStyle(brand, mark);
    const room = w - m * 1.28;
    const size = fit(ctx, text, style.family, room, h * 0.22 * style.scale, track);
    ctx.font = font(style.family, size);
    const tw = Math.min(room, measureTracked(ctx, text, track));
    const left = cx - (m * 1.28 + tw) / 2;
    drawMark(ctx, brand, mark, left + m / 2, cy, m, t, ground, mono);
    drawWordmark(
      ctx,
      brand,
      mark,
      left + m * 1.28,
      cy + size * 0.04,
      room,
      h * 0.22,
      colour,
      'left',
      t,
    );
  }
}

// ------------------------------------------------------------------- faces
function cropMarks(ctx: Ctx, S: number, colour: string) {
  const m = S * 0.07,
    l = S * 0.035;
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = Math.max(1, S / 512);
  for (const [x, y, dx, dy] of [
    [m, m, 1, 1],
    [S - m, m, -1, 1],
    [m, S - m, 1, -1],
    [S - m, S - m, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * l);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * l, y);
    ctx.stroke();
  }
  ctx.restore();
}
function caption(ctx: Ctx, S: number, left: string, right: string, colour: string) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.72;
  ctx.font = font(BODY, S * 0.024, '500');
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText(left, S * 0.1, S * 0.9);
  ctx.textAlign = 'right';
  ctx.font = font(MONO, S * 0.022, '500');
  ctx.fillText(right, S * 0.9, S * 0.9);
  ctx.restore();
}

function faceLogo(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number) {
  const p = palettes[b.palette];
  ctx.fillStyle = p.bg.hex;
  ctx.fillRect(0, 0, S, S);
  cropMarks(ctx, S, p.ink.hex);
  drawLockup(ctx, b, mark, S / 2, S * 0.48, S * 0.76, S * 0.62, p.ink.hex, t);
  caption(ctx, S, 'Primary mark', '01', p.ink.hex);
}

function facePalette(ctx: Ctx, S: number, b: Brand, t: number) {
  const p = palettes[b.palette];
  ctx.fillStyle = p.bg.hex;
  ctx.fillRect(0, 0, S, S);
  const m = S * 0.1,
    W = S - m * 2,
    gap = S * 0.018;
  const big = S * 0.44;
  const list = swatches(p);
  const cells = [
    { s: list[0], x: m, y: m, w: W, h: big },
    ...list.slice(1).map((s, i) => {
      const w = (W - gap * 3) / 4;
      return { s, x: m + i * (w + gap), y: m + big + gap, w, h: S * 0.34 };
    }),
  ];
  cells.forEach((c, i) => {
    const k = easeOut(appear(t, i * 0.09, 0.45));
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha = k;
    const grow = c.h * (0.4 + 0.6 * k);
    ctx.fillStyle = c.s.hex;
    ctx.beginPath();
    ctx.roundRect(c.x, c.y + c.h - grow, c.w, grow, S * 0.012);
    ctx.fill();
    if (c.s.hex === p.bg.hex) {
      ctx.strokeStyle = mixHex(p.bg.hex, p.ink.hex, 0.25);
      ctx.lineWidth = S / 400;
      ctx.stroke();
    }
    const on = onColour(c.s.hex, p);
    ctx.fillStyle = on;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const pad = S * 0.026;
    if (i === 0) {
      const style = typeStyles[b.type];
      ctx.font = font(style.family, S * 0.075 * style.scale);
      ctx.fillText(p.name, c.x + pad * 1.4, c.y + pad * 1.4 + S * 0.06);
      ctx.font = font(BODY, S * 0.026, '500');
      ctx.fillText(c.s.name, c.x + pad * 1.4, c.y + c.h - pad * 1.4 - S * 0.034);
      ctx.font = font(MONO, S * 0.022, '500');
      ctx.globalAlpha = k * 0.85;
      ctx.fillText(c.s.hex.toUpperCase(), c.x + pad * 1.4, c.y + c.h - pad * 1.4);
    } else {
      ctx.font = font(BODY, S * 0.022, '500');
      const lines = wrap(ctx, c.s.name, c.w - pad * 2, 2);
      lines.forEach((line, j) =>
        ctx.fillText(line, c.x + pad, c.y + pad + S * 0.024 + j * S * 0.028),
      );
      ctx.font = font(MONO, S * 0.019, '500');
      ctx.globalAlpha = k * 0.85;
      ctx.fillText(c.s.hex.toUpperCase(), c.x + pad, c.y + c.h - pad);
    }
    ctx.restore();
  });
  caption(ctx, S, 'Colour', '03', p.ink.hex);
}

function faceType(ctx: Ctx, S: number, b: Brand, t: number) {
  const p = palettes[b.palette];
  const style = typeStyles[b.type];
  const info = bizInfo[b.biz];
  const bg = p.main.hex,
    on = onColour(bg, p);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);
  const m = S * 0.1;
  let k = easeOut(appear(t, 0, 0.5));
  ctx.save();
  ctx.fillStyle = on;
  ctx.globalAlpha = k;
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(style.family, S * 0.36 * style.scale);
  ctx.fillText('Aa', m - S * 0.008, m + S * 0.3 + (1 - k) * S * 0.04);
  ctx.textAlign = 'right';
  ctx.font = font(BODY, S * 0.026, '500');
  ctx.fillText(style.label, S - m, m + S * 0.03);
  ctx.font = font(style.family, S * 0.05 * style.scale);
  ctx.globalAlpha = k * 0.85;
  ctx.fillText('Rr Gg 37 &?', S - m, m + S * 0.11);
  ctx.restore();
  // Rule
  k = easeOut(appear(t, 0.15, 0.5));
  ctx.fillStyle = on;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(m, S * 0.5, (S - m * 2) * k, Math.max(1, S / 512));
  ctx.globalAlpha = 1;
  // Headline + body
  k = easeOut(appear(t, 0.25, 0.5));
  ctx.save();
  ctx.globalAlpha = k;
  ctx.fillStyle = on;
  const hs = S * 0.074 * style.scale;
  ctx.font = font(style.family, hs);
  const lines = balance(ctx, info.headline, S - m * 2);
  lines.forEach((line, i) => ctx.fillText(line, m, S * 0.6 + i * hs * 1.05 + (1 - k) * S * 0.03));
  ctx.font = font(BODY, S * 0.028);
  ctx.globalAlpha = k * 0.88;
  wrap(ctx, info.body, S * 0.62, 3).forEach((line, i) =>
    ctx.fillText(line, m, S * 0.62 + lines.length * hs * 1.05 + i * S * 0.039),
  );
  ctx.restore();
  caption(ctx, S, 'Type', '04', on);
}

// The video face's frame: a phone-style screen; the clip is drawn in by reel.ts.
export function screenRect(S: number, ratio: Brand['video']['ratio'], morph?: number) {
  const r = morph ?? (ratio === '9:16' ? 9 / 16 : ratio === '1:1' ? 1 : 16 / 9);
  const maxW = S * 0.78,
    maxH = S * 0.74;
  let w = maxH * r,
    h = maxH;
  if (w > maxW) {
    w = maxW;
    h = maxW / r;
  }
  return { x: (S - w) / 2, y: S * 0.44 - h / 2, w, h, r: Math.min(w, h) * 0.07 };
}
export function faceVideoFrame(ctx: Ctx, S: number, b: Brand, ratio: number) {
  const p = palettes[b.palette];
  ctx.fillStyle = p.second.hex;
  ctx.fillRect(0, 0, S, S);
  const r = screenRect(S, b.video.ratio, ratio);
  const bezel = S * 0.016;
  ctx.fillStyle = mixHex(p.ink.hex, '#000000', 0.35);
  ctx.beginPath();
  ctx.roundRect(r.x - bezel, r.y - bezel, r.w + bezel * 2, r.h + bezel * 2, r.r + bezel);
  ctx.fill();
  return r;
}

function signFascia(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const m = S * 0.1,
    W = S - m * 2;
  const top = S * 0.15;
  // Wall
  ctx.fillStyle = mixHex(p.bg.hex, p.ink.hex, 0.06);
  ctx.fillRect(m, top, W, S * 0.67);
  // Fascia board
  const fh = S * 0.16;
  const k = easeOut(appear(t, 0, 0.5));
  ctx.fillStyle = p.main.hex;
  ctx.fillRect(m, top, W, fh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(m, top, W, fh);
  ctx.clip();
  drawLockupInline(
    ctx,
    b,
    mark,
    S / 2,
    top + fh / 2,
    W * 0.8,
    fh * 0.62,
    onColour(p.main.hex, p),
    t,
    p.main.hex,
  );
  ctx.restore();
  // Awning (scalloped stripes) for cafés, plain trim for others.
  const ay = top + fh;
  const stripes = 9,
    sw = W / stripes;
  const ah = S * 0.07 * k;
  if (b.biz === 'cafe') {
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? p.bg.hex : p.second.hex;
      ctx.beginPath();
      ctx.moveTo(m + i * sw, ay);
      ctx.lineTo(m + (i + 1) * sw, ay);
      ctx.lineTo(m + (i + 1) * sw, ay + ah);
      ctx.arc(m + i * sw + sw / 2, ay + ah, sw / 2, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = p.ink.hex;
    ctx.fillRect(m, ay, W, S * 0.012);
  }
  // Window and door
  const wy = ay + S * 0.12,
    wh = S * 0.37;
  ctx.fillStyle = p.ink.hex;
  ctx.fillRect(m + S * 0.04, wy - S * 0.012, W * 0.6 + S * 0.024, wh + S * 0.024);
  ctx.fillStyle = mixHex(p.second.hex, '#ffffff', 0.55);
  ctx.fillRect(m + S * 0.052, wy, W * 0.6, wh);
  // Window vinyl: the mark small, the opening line
  drawMark(
    ctx,
    b,
    mark,
    m + S * 0.052 + W * 0.3,
    wy + wh * 0.42,
    wh * 0.36,
    t,
    mixHex(p.second.hex, '#ffffff', 0.55),
  );
  ctx.fillStyle = p.ink.hex;
  ctx.font = font(BODY, S * 0.022, '500');
  ctx.textAlign = 'center';
  ctx.fillText(bizInfo[b.biz].phone, m + S * 0.052 + W * 0.3, wy + wh * 0.8);
  // Door
  const dx = m + W * 0.74,
    dw = W * 0.2;
  ctx.fillStyle = p.main.hex;
  ctx.fillRect(dx, wy - S * 0.012, dw, S * 0.82 - (wy - S * 0.012) - S * 0.0);
  ctx.fillStyle = mixHex(p.second.hex, '#ffffff', 0.55);
  ctx.fillRect(dx + dw * 0.18, wy + S * 0.02, dw * 0.64, wh * 0.45);
  ctx.fillStyle = p.pop.hex;
  ctx.beginPath();
  ctx.arc(dx + dw * 0.8, wy + wh * 0.66, S * 0.01, 0, Math.PI * 2);
  ctx.fill();
  // Pavement
  ctx.fillStyle = mixHex(p.bg.hex, p.ink.hex, 0.18);
  ctx.fillRect(m - S * 0.02, S * 0.82, W + S * 0.04, S * 0.014);
}
// A one-line lockup for long thin spaces (fascias, van sides).
function drawLockupInline(
  ctx: Ctx,
  b: Brand,
  mark: Mark,
  cx: number,
  cy: number,
  w: number,
  h: number,
  colour: string,
  t: number,
  ground: string,
) {
  drawLockup(ctx, b, { ...mark, lockup: 'side' }, cx, cy, w, h * 1.25, colour, t, ground, colour);
}

function signVan(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const x = S * 0.08,
    y = S * 0.28,
    w = S * 0.84,
    h = S * 0.4;
  const body = p.bg.hex === '#15171d' ? '#f3f1ec' : '#fbfbf8';
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(S / 2, y + h + S * 0.05, w * 0.48, S * 0.02, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: box with a sloped cab on the right
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x + S * 0.02, y);
  ctx.lineTo(x + w * 0.74, y);
  ctx.quadraticCurveTo(x + w * 0.8, y, x + w * 0.84, y + h * 0.12);
  ctx.lineTo(x + w * 0.95, y + h * 0.44);
  ctx.quadraticCurveTo(x + w, y + h * 0.5, x + w, y + h * 0.62);
  ctx.lineTo(x + w, y + h * 0.9);
  ctx.quadraticCurveTo(x + w, y + h, x + w * 0.97, y + h);
  ctx.lineTo(x + S * 0.02, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h * 0.92);
  ctx.lineTo(x, y + S * 0.02);
  ctx.quadraticCurveTo(x, y, x + S * 0.02, y);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = S / 500;
  ctx.stroke();
  // Livery band along the bottom, in the brand colour, cut at an angle.
  ctx.save();
  ctx.clip();
  const k = easeOut(appear(t, 0, 0.6));
  ctx.fillStyle = p.main.hex;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.7);
  ctx.lineTo(x + w * k, y + h * 0.7);
  ctx.lineTo(x + w * k - h * 0.25, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();
  ctx.fillStyle = p.pop.hex;
  ctx.fillRect(x, y + h * 0.66, w * 0.62 * k, h * 0.025);
  ctx.restore();
  // Cab window
  ctx.fillStyle = mixHex(p.ink.hex, '#9fb5c4', 0.55);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.78, y + h * 0.1);
  ctx.lineTo(x + w * 0.83, y + h * 0.12);
  ctx.lineTo(x + w * 0.92, y + h * 0.42);
  ctx.lineTo(x + w * 0.78, y + h * 0.42);
  ctx.closePath();
  ctx.fill();
  // Door line
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.76, y + h * 0.06);
  ctx.lineTo(x + w * 0.76, y + h * 0.95);
  ctx.stroke();
  // Livery: lockup on the side panel, line underneath
  drawLockup(
    ctx,
    b,
    { ...mark, lockup: 'side' },
    x + w * 0.37,
    y + h * 0.3,
    w * 0.6,
    h * 0.42,
    p.ink.hex,
    t,
    body,
  );
  ctx.fillStyle = onColour(p.main.hex, p);
  ctx.font = font(BODY, S * 0.024, '500');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(bizInfo[b.biz].phone, x + S * 0.035, y + h * 0.85);
  // Wheels
  for (const wx of [x + w * 0.2, x + w * 0.82]) {
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(wx, y + h, S * 0.062, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9c9c4';
    ctx.beginPath();
    ctx.arc(wx, y + h, S * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }
}

function signWindow(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const m = S * 0.1;
  // Frame and glass
  ctx.fillStyle = p.ink.hex;
  ctx.fillRect(m, m * 1.2, S - m * 2, S * 0.66);
  const gx = m + S * 0.022,
    gy = m * 1.2 + S * 0.022,
    gw = S - m * 2 - S * 0.044,
    gh = S * 0.66 - S * 0.044;
  const glass = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
  glass.addColorStop(0, mixHex(p.bg.hex, '#cfe0e6', 0.6));
  glass.addColorStop(1, mixHex(p.bg.hex, '#b9ccd4', 0.6));
  ctx.fillStyle = glass;
  ctx.fillRect(gx, gy, gw, gh);
  // Reflection
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(gx + gw * 0.62, gy);
  ctx.lineTo(gx + gw * 0.78, gy);
  ctx.lineTo(gx + gw * 0.5, gy + gh);
  ctx.lineTo(gx + gw * 0.34, gy + gh);
  ctx.fill();
  // Vinyl: lockup in ink (or main) on the glass
  drawLockup(
    ctx,
    b,
    mark,
    S / 2,
    gy + gh * 0.44,
    gw * 0.7,
    gh * 0.62,
    p.ink.hex,
    t,
    mixHex(p.bg.hex, '#cfe0e6', 0.6),
  );
  ctx.fillStyle = p.ink.hex;
  ctx.font = font(BODY, S * 0.024, '500');
  ctx.textAlign = 'center';
  ctx.fillText(bizInfo[b.biz].phone, S / 2, gy + gh * 0.88);
  // Sill
  ctx.fillStyle = mixHex(p.bg.hex, p.ink.hex, 0.2);
  ctx.fillRect(m - S * 0.02, m * 1.2 + S * 0.66, S - m * 2 + S * 0.04, S * 0.03);
}

function signPlaque(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  // Wall in brick-less flat colour, plaque with screws.
  const x = S * 0.16,
    y = S * 0.2,
    w = S * 0.68,
    h = S * 0.5;
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(x + S * 0.012, y + S * 0.016, w, h);
  ctx.fillStyle = p.bg.hex;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = mixHex(p.bg.hex, p.ink.hex, 0.2);
  ctx.lineWidth = S / 400;
  ctx.strokeRect(x + S * 0.02, y + S * 0.02, w - S * 0.04, h - S * 0.04);
  for (const [sx, sy] of [
    [x + S * 0.045, y + S * 0.045],
    [x + w - S * 0.045, y + S * 0.045],
    [x + S * 0.045, y + h - S * 0.045],
    [x + w - S * 0.045, y + h - S * 0.045],
  ]) {
    ctx.fillStyle = mixHex(p.bg.hex, p.ink.hex, 0.35);
    ctx.beginPath();
    ctx.arc(sx, sy, S * 0.009, 0, Math.PI * 2);
    ctx.fill();
  }
  drawLockup(ctx, b, mark, S / 2, y + h * 0.44, w * 0.72, h * 0.62, p.ink.hex, t);
  ctx.fillStyle = p.ink.hex;
  ctx.globalAlpha = 0.75;
  ctx.font = font(BODY, S * 0.024, '500');
  ctx.textAlign = 'center';
  ctx.fillText('Ground floor · ring and come up', S / 2, y + h * 0.86);
  ctx.globalAlpha = 1;
}

function faceSign(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number) {
  const p = palettes[b.palette];
  ctx.fillStyle = mixHex(p.bg.hex, p.second.hex, 0.35);
  ctx.fillRect(0, 0, S, S);
  const kind = bizInfo[b.biz].sign;
  if (kind === 'van') signVan(ctx, S, b, mark, t, p);
  else if (kind === 'window') signWindow(ctx, S, b, mark, t, p);
  else if (kind === 'plaque') signPlaque(ctx, S, b, mark, t, p);
  else signFascia(ctx, S, b, mark, t, p);
  caption(
    ctx,
    S,
    bizInfo[b.biz].signLabel,
    '05',
    onColour(mixHex(p.bg.hex, p.second.hex, 0.35), p),
  );
}

function packCup(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const cx = S / 2,
    top = S * 0.2,
    bot = S * 0.8;
  const rt = S * 0.2,
    rb = S * 0.15;
  const at = (y: number) => rt + (rb - rt) * ((y - top) / (bot - top));
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(cx, bot + S * 0.012, rb * 1.3, S * 0.022, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cup
  ctx.fillStyle = '#fbfaf7';
  ctx.beginPath();
  ctx.moveTo(cx - rt, top);
  ctx.lineTo(cx + rt, top);
  ctx.lineTo(cx + rb, bot);
  ctx.lineTo(cx - rb, bot);
  ctx.closePath();
  ctx.fill();
  // Sleeve
  const s0 = S * 0.38,
    s1 = S * 0.64;
  ctx.fillStyle = p.main.hex;
  ctx.beginPath();
  ctx.moveTo(cx - at(s0) - S * 0.004, s0);
  ctx.lineTo(cx + at(s0) + S * 0.004, s0);
  ctx.lineTo(cx + at(s1) + S * 0.004, s1);
  ctx.lineTo(cx - at(s1) - S * 0.004, s1);
  ctx.fill();
  drawMark(
    ctx,
    b,
    mark,
    cx,
    (s0 + s1) / 2,
    (s1 - s0) * 0.62,
    t,
    p.main.hex,
    onColour(p.main.hex, p),
  );
  // Lid
  ctx.fillStyle = p.ink.hex;
  ctx.beginPath();
  ctx.roundRect(cx - rt - S * 0.02, top - S * 0.045, (rt + S * 0.02) * 2, S * 0.05, S * 0.014);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(cx - rt * 0.8, top - S * 0.075, rt * 1.6, S * 0.036, S * 0.012);
  ctx.fill();
  // Name on the cup body
  drawWordmark(ctx, b, mark, cx, S * 0.72, rb * 1.6, S * 0.045, p.ink.hex, 'center', t);
}

function packCards(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const w = S * 0.56,
    h = w * (55 / 85);
  const draw = (cx: number, cy: number, rot: number, front: boolean, k: number) => {
    ctx.save();
    ctx.translate(cx, cy + (1 - k) * S * 0.05);
    ctx.rotate(rot);
    ctx.globalAlpha = clamp(k * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(-w / 2 + S * 0.01, -h / 2 + S * 0.014, w, h);
    ctx.fillStyle = front ? p.main.hex : p.bg.hex;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    if (front) {
      drawMark(ctx, b, mark, 0, 0, h * 0.62, t, p.main.hex, onColour(p.main.hex, p));
    } else {
      drawWordmark(
        ctx,
        b,
        mark,
        -w / 2 + w * 0.09,
        -h * 0.18,
        w * 0.8,
        h * 0.17,
        p.ink.hex,
        'left',
        t,
      );
      ctx.fillStyle = p.ink.hex;
      ctx.font = font(BODY, S * 0.02, '500');
      ctx.textAlign = 'left';
      ctx.globalAlpha = 0.8;
      ctx.fillText(bizInfo[b.biz].phone, -w / 2 + w * 0.09, h * 0.18);
      ctx.font = font(MONO, S * 0.018, '500');
      ctx.fillText('01632 960123', -w / 2 + w * 0.09, h * 0.3);
      ctx.fillStyle = p.pop.hex;
      ctx.globalAlpha = 1;
      ctx.fillRect(w / 2 - w * 0.09 - h * 0.12, h / 2 - h * 0.12 - h * 0.12, h * 0.12, h * 0.12);
    }
    ctx.restore();
  };
  draw(S * 0.44, S * 0.38, -0.08, true, easeOut(appear(t, 0, 0.5)));
  draw(S * 0.56, S * 0.6, 0.05, false, easeOut(appear(t, 0.15, 0.5)));
}

function packBottle(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const cx = S / 2,
    w = S * 0.3,
    top = S * 0.3,
    bot = S * 0.82;
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(cx, bot + S * 0.01, w * 0.6, S * 0.02, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cap and neck
  ctx.fillStyle = p.ink.hex;
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.2, S * 0.14, w * 0.4, S * 0.1, S * 0.01);
  ctx.fill();
  ctx.fillStyle = p.main.hex;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.16, S * 0.24);
  ctx.lineTo(cx + w * 0.16, S * 0.24);
  ctx.quadraticCurveTo(cx + w * 0.5, top - S * 0.01, cx + w * 0.5, top + S * 0.05);
  ctx.lineTo(cx + w * 0.5, bot - S * 0.03);
  ctx.quadraticCurveTo(cx + w * 0.5, bot, cx + w * 0.44, bot);
  ctx.lineTo(cx - w * 0.44, bot);
  ctx.quadraticCurveTo(cx - w * 0.5, bot, cx - w * 0.5, bot - S * 0.03);
  ctx.lineTo(cx - w * 0.5, top + S * 0.05);
  ctx.quadraticCurveTo(cx - w * 0.5, top - S * 0.01, cx - w * 0.16, S * 0.24);
  ctx.fill();
  // Label
  const ly = S * 0.43,
    lh = S * 0.3;
  ctx.fillStyle = p.bg.hex;
  ctx.fillRect(cx - w * 0.42, ly, w * 0.84, lh);
  drawMark(ctx, b, mark, cx, ly + lh * 0.3, lh * 0.34, t);
  drawWordmark(ctx, b, mark, cx, ly + lh * 0.64, w * 0.7, lh * 0.11, p.ink.hex, 'center', t);
  ctx.fillStyle = p.ink.hex;
  ctx.globalAlpha = 0.75;
  ctx.font = font(BODY, S * 0.017, '500');
  ctx.textAlign = 'center';
  ctx.fillText('Hair oil · 100 ml', cx, ly + lh * 0.86);
  ctx.globalAlpha = 1;
  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(cx - w * 0.38, top + S * 0.04, w * 0.06, bot - top - S * 0.1);
}

function packBag(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const cx = S / 2,
    top = S * 0.32,
    bot = S * 0.84,
    wt = S * 0.25,
    wb = S * 0.27;
  // Handles
  ctx.strokeStyle = p.ink.hex;
  ctx.lineWidth = S * 0.014;
  ctx.lineCap = 'round';
  for (const dx of [-wt * 0.45, wt * 0.45]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx, top, S * 0.06, S * 0.12, 0, Math.PI, 0);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.ellipse(cx, bot + S * 0.01, wb * 1.05, S * 0.02, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.main.hex;
  ctx.beginPath();
  ctx.moveTo(cx - wt, top);
  ctx.lineTo(cx + wt, top);
  ctx.lineTo(cx + wb, bot);
  ctx.lineTo(cx - wb, bot);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(cx - wt, top, wt * 2, S * 0.03);
  drawMark(ctx, b, mark, cx, S * 0.53, S * 0.2, t, p.main.hex, onColour(p.main.hex, p));
  drawWordmark(
    ctx,
    b,
    mark,
    cx,
    S * 0.72,
    wt * 1.6,
    S * 0.05,
    onColour(p.main.hex, p),
    'center',
    t,
  );
}

function packLetter(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number, p: Palette) {
  const w = S * 0.52,
    h = w * 1.414;
  ctx.save();
  ctx.translate(S * 0.46, S * 0.5);
  ctx.rotate(-0.04);
  const k = easeOut(appear(t, 0, 0.5));
  ctx.translate(0, (1 - k) * S * 0.04);
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.fillRect(-w / 2 + S * 0.012, -h / 2 + S * 0.016, w, h);
  ctx.fillStyle = '#fdfcf9';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  const m = w * 0.1;
  drawMark(ctx, b, mark, -w / 2 + m + w * 0.06, -h / 2 + m + w * 0.06, w * 0.12, t, '#fdfcf9');
  drawWordmark(
    ctx,
    b,
    mark,
    -w / 2 + m + w * 0.16,
    -h / 2 + m + w * 0.06,
    w * 0.6,
    w * 0.05,
    p.ink.hex,
    'left',
    t,
  );
  ctx.fillStyle = mixHex('#fdfcf9', p.ink.hex, 0.14);
  const rows = [0.62, 0.9, 0.86, 0.94, 0.5, 0, 0.88, 0.92, 0.7];
  rows.forEach((r, i) => {
    if (r) ctx.fillRect(-w / 2 + m, -h / 2 + w * 0.42 + i * w * 0.07, (w - m * 2) * r, w * 0.018);
  });
  ctx.fillStyle = p.main.hex;
  ctx.fillRect(-w / 2, h / 2 - w * 0.03, w, w * 0.03);
  ctx.restore();
  // Compliments slip / card on top
  ctx.save();
  ctx.translate(S * 0.68, S * 0.7);
  ctx.rotate(0.07);
  const k2 = easeOut(appear(t, 0.2, 0.5));
  ctx.globalAlpha = clamp(k2 * 2);
  const cw = S * 0.3,
    ch = cw * (55 / 85);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(-cw / 2 + S * 0.008, -ch / 2 + S * 0.012, cw, ch);
  ctx.fillStyle = p.main.hex;
  ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
  drawMark(ctx, b, mark, 0, 0, ch * 0.6, t, p.main.hex, onColour(p.main.hex, p));
  ctx.restore();
}

function facePack(ctx: Ctx, S: number, b: Brand, mark: Mark, t: number) {
  const p = palettes[b.palette];
  const bg =
    b.biz === 'trades' || b.biz === 'consultancy' || b.biz === 'other'
      ? p.second.hex
      : mixHex(p.bg.hex, p.pop.hex, 0.3);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);
  const kind = bizInfo[b.biz].pack;
  if (kind === 'cup') packCup(ctx, S, b, mark, t, p);
  else if (kind === 'cards') packCards(ctx, S, b, mark, t, p);
  else if (kind === 'bottle') packBottle(ctx, S, b, mark, t, p);
  else if (kind === 'bag') packBag(ctx, S, b, mark, t, p);
  else packLetter(ctx, S, b, mark, t, p);
  caption(ctx, S, bizInfo[b.biz].packLabel, '06', onColour(bg, p));
}

// Paint one face (not the video face, which reel.ts draws every frame).
export function paintFace(face: FaceId, ctx: Ctx, S: number, b: Brand, mark: Mark, t = 1) {
  ctx.save();
  ctx.clearRect(0, 0, S, S);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  if (face === 'logo') faceLogo(ctx, S, b, mark, t);
  else if (face === 'palette') facePalette(ctx, S, b, t);
  else if (face === 'type') faceType(ctx, S, b, t);
  else if (face === 'sign') faceSign(ctx, S, b, mark, t);
  else if (face === 'pack') facePack(ctx, S, b, mark, t);
  ctx.restore();
}
