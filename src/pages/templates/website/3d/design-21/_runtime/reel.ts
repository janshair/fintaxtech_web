// The video face: a tiny edit engine. planEdit() turns the visitor's video
// choices into a timeline of clips cut on the beat, with caption cues and a
// waveform; drawFrame() renders any moment of it to a 2D canvas. No video
// files, no audio: the "music" is only a tempo and a picture of a waveform.
import {
  BODY,
  bizInfo,
  contrast,
  onColour,
  palettes,
  typeStyles,
  type Brand,
  type Mark,
} from './brand';
import { MONO, appear, balance, drawLockup, easeOut, fit, mixHex, wrap } from './paint';

export type ClipKind =
  | 'hook'
  | 'orbit'
  | 'bars'
  | 'tiles'
  | 'roll'
  | 'sting'
  | 'end'
  | 'title'
  | 'lower'
  | 'date'
  | 'offer';
export type Clip = { kind: ClipKind; start: number; end: number; label: string };
export type Cue = { start: number; end: number; words: string[] };
export type Edit = {
  duration: number;
  beat: number;
  clips: Clip[];
  cues: Cue[];
  dissolve: number; // seconds; 0 = hard cuts
  wave: number[]; // 0 to 1, for the timeline's waveform
};

const labels: Record<ClipKind, string> = {
  hook: 'Hook',
  orbit: 'B-roll',
  bars: 'B-roll',
  tiles: 'B-roll',
  roll: 'B-roll',
  sting: 'Logo',
  end: 'End card',
  title: 'Title',
  lower: 'Lower third',
  date: 'Date',
  offer: 'Offer',
};
// The running order for each kind of video. The planner walks it, repeating
// the middle when there is time, and always lands on the end card.
const running: Record<Brand['video']['kind'], ClipKind[]> = {
  reel: ['hook', 'orbit', 'bars', 'tiles', 'roll'],
  youtube: ['title', 'lower', 'orbit', 'bars'],
  promo: ['roll', 'hook', 'offer', 'bars'],
  logo: ['sting'],
  event: ['date', 'tiles', 'bars', 'roll', 'orbit'],
};
// Shots that carry their own words: no captions over them.
// The lower third carries the name, so captions wait for the next shot.
const textLed: ClipKind[] = ['hook', 'offer', 'sting', 'end', 'title', 'date', 'lower'];
const bpm: Record<Brand['video']['mood'], number> = { chilled: 88, upbeat: 120, cinematic: 72 };

export function planEdit(b: Brand): Edit {
  const v = b.video;
  const beat = 60 / bpm[v.mood];
  // 5 to 8 seconds, in whole beats, so the loop always lands on the beat.
  const beats = Math.max(
    Math.ceil(5 / beat),
    Math.min(Math.floor(8 / beat), Math.round(6.4 / beat)),
  );
  const clips: Clip[] = [];
  if (v.kind === 'logo') {
    const sting = Math.round(beats * 0.7);
    clips.push({ kind: 'sting', start: 0, end: sting * beat, label: labels.sting });
    clips.push({ kind: 'end', start: sting * beat, end: beats * beat, label: labels.end });
  } else {
    // Calm: 4 beats a shot. Punchy: alternating 1 and 2.
    const per = v.pace < 0.25 ? [4] : v.pace < 0.5 ? [3, 2] : v.pace < 0.78 ? [2] : [1, 2, 1];
    const endBeats = v.pace < 0.5 ? 3 : 2;
    const order = running[v.kind];
    let at = 0,
      i = 0;
    while (at < beats - endBeats) {
      const len = Math.min(per[i % per.length], beats - endBeats - at);
      const kind = order[i < order.length ? i : 1 + ((i - 1) % (order.length - 1))];
      clips.push({ kind, start: at * beat, end: (at + len) * beat, label: labels[kind] });
      at += len;
      i++;
    }
    clips.push({ kind: 'end', start: at * beat, end: beats * beat, label: labels.end });
  }
  const duration = beats * beat;
  // Captions sit on the picture-led shots only (never on a logo or over
  // kinetic type). Each line takes a run of those shots, and its timing
  // follows the shots, so cues always start and end on a cut.
  const cues: Cue[] = [];
  const talk = clips.filter((c) => !textLed.includes(c.kind));
  const lines = bizInfo[b.biz].captions.slice(0, Math.max(1, talk.length));
  talk.forEach((c, j) => {
    const words = lines[Math.floor((j * lines.length) / talk.length)].split(' ');
    const last = cues.at(-1);
    if (
      last &&
      last.words.join(' ') === words.join(' ') &&
      Math.abs(last.end + 0.05 - c.start) < 1e-6
    )
      last.end = c.end - 0.05;
    else cues.push({ start: c.start, end: c.end - 0.05, words });
  });
  // Waveform: chilled is low and smooth, upbeat thumps on the beat, cinematic swells.
  const wave = Array.from({ length: 64 }, (_, k) => {
    const time = (k / 64) * duration;
    const onBeat = 1 - (time % beat) / beat;
    const n = (Math.sin(k * 12.9898) * 43758.5453) % 1;
    const noise = Math.abs(n);
    if (v.mood === 'chilled') return 0.25 + 0.2 * Math.sin(k * 0.45) ** 2 + noise * 0.15;
    if (v.mood === 'upbeat') return 0.2 + 0.6 * onBeat ** 3 + noise * 0.2;
    return 0.12 + 0.6 * (k / 64) ** 1.5 + noise * 0.18;
  });
  return {
    duration,
    beat,
    clips,
    cues,
    dissolve: v.pace < 0.4 ? Math.min(0.45, beat * 0.5) : 0,
    wave,
  };
}

// ------------------------------------------------------------------ drawing
type Ctx = CanvasRenderingContext2D;
type Env = {
  b: Brand;
  mark: Mark;
  w: number;
  h: number;
  u: number; // short side
  sx: number; // safe margin x
  top: number; // safe top
  bottom: number; // safe bottom (captions sit above this)
};
const clamp = (v: number, a = 0, c = 1) => Math.min(c, Math.max(a, v));
const fontOf = (family: string, size: number, weight = '') =>
  `${weight} ${size.toFixed(1)}px "${family}", system-ui, sans-serif`.trim();

function safeArea(w: number, h: number) {
  const u = Math.min(w, h);
  const tall = h / w > 1.3;
  return {
    u,
    sx: w * (tall ? 0.09 : 0.07),
    top: h * (tall ? 0.12 : 0.1),
    bottom: h * (tall ? 0.8 : 0.86),
  };
}

function drawClip(ctx: Ctx, kind: ClipKind, e: Env, lt: number, sec: number, index: number) {
  const p = palettes[e.b.palette];
  const style = typeStyles[e.b.type];
  const info = bizInfo[e.b.biz];
  const { w, h, u } = e;
  const fill = (c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, w, h);
  };
  // A slow push-in on every shot, like a gimbal drifting forward.
  const push = 1 + lt * (e.b.video.mood === 'cinematic' ? 0.08 : 0.04);
  ctx.save();
  switch (kind) {
    case 'hook': {
      fill(p.main.hex);
      const on = onColour(p.main.hex, p);
      const words = info.words;
      const maxW = w - e.sx * 2;
      const lineH = Math.min(h * 0.16, (e.bottom - e.top) / (words.length + 0.4));
      let size = lineH * 0.92 * style.scale;
      // Words scale in from 118 %, so they must fit at that size too.
      for (const word of words)
        size = Math.min(size, fit(ctx, word, style.family, maxW / 1.18, size));
      ctx.font = fontOf(style.family, size);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = on;
      words.forEach((word, i) => {
        const k = appear(lt + 0.14, (i / words.length) * 0.75, 0.12);
        if (k <= 0) return;
        const s = 1 + (1 - easeOut(k)) * 0.18;
        const y = e.top + lineH * (i + 1) - lineH * 0.12;
        ctx.save();
        ctx.translate(e.sx, y);
        ctx.scale(s, s);
        ctx.fillStyle = i === words.length - 1 ? onColour(p.main.hex, p) : on;
        ctx.fillText(word, 0, 0);
        ctx.restore();
      });
      // Underline swipe under the last word, in the pop colour.
      const k = easeOut(appear(lt, 0.8, 0.2));
      ctx.fillStyle = p.pop.hex === p.main.hex ? on : p.pop.hex;
      ctx.fillRect(
        e.sx,
        e.top + lineH * words.length + lineH * 0.04,
        maxW * 0.4 * k,
        Math.max(2, u * 0.018),
      );
      break;
    }
    case 'orbit':
    case 'lower': {
      fill(p.bg.hex);
      ctx.translate(w / 2, h * 0.46);
      ctx.scale(push, push);
      const R = u * 0.26;
      const cols = [p.main.hex, p.second.hex, p.pop.hex];
      ctx.strokeStyle = mixHex(p.bg.hex, p.ink.hex, 0.18);
      ctx.lineWidth = Math.max(1, u * 0.006);
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.stroke();
      cols.forEach((c, i) => {
        const a = sec * 1.4 + (i * Math.PI * 2) / 3;
        const r = u * (0.11 - i * 0.025);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * R, Math.sin(a) * R * 0.92, r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = p.ink.hex;
      ctx.beginPath();
      ctx.arc(0, 0, u * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      if (kind === 'lower') {
        // Lower third: name bar slides in from the left, safe-margin aligned.
        const k = easeOut(appear(lt, 0.1, 0.3));
        const bh = u * 0.13;
        const y = h * 0.72 - bh;
        const bw = (w - e.sx * 2) * 0.82;
        ctx.fillStyle = p.ink.hex;
        ctx.fillRect(e.sx - (1 - k) * bw, y, bw, bh);
        ctx.fillStyle = p.pop.hex;
        ctx.fillRect(e.sx - (1 - k) * bw, y, u * 0.016, bh);
        ctx.globalAlpha = easeOut(appear(lt, 0.25, 0.25));
        ctx.fillStyle = onColour(p.ink.hex, p);
        const ts = fit(ctx, e.b.name, style.family, bw * 0.84, bh * 0.42 * style.scale);
        ctx.font = fontOf(style.family, ts);
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(e.b.name, e.sx + u * 0.045, y + bh * 0.52);
        ctx.font = fontOf(BODY, bh * 0.22, '500');
        ctx.fillText('Behind the scenes', e.sx + u * 0.045, y + bh * 0.82);
      }
      break;
    }
    case 'bars': {
      fill(p.second.hex);
      const base = h * 0.78;
      const n = 5;
      const gap = u * 0.03;
      const bw = (w - e.sx * 2 - gap * (n - 1)) / n;
      const cols = [p.main.hex, p.ink.hex, p.pop.hex, p.main.hex, p.bg.hex];
      for (let i = 0; i < n; i++) {
        const k = 0.45 + 0.55 * easeOut(appear(lt, i * 0.08, 0.5));
        const target = (0.28 + 0.42 * Math.abs(Math.sin(i * 1.7 + 0.6))) * (h * 0.62);
        const bh = target * k;
        ctx.fillStyle = cols[i];
        ctx.beginPath();
        ctx.roundRect(e.sx + i * (bw + gap), base - bh, bw, bh, [bw * 0.5, bw * 0.5, 0, 0]);
        ctx.fill();
      }
      ctx.fillStyle = p.ink.hex;
      ctx.fillRect(e.sx * 0.6, base, w - e.sx * 1.2, Math.max(2, u * 0.008));
      break;
    }
    case 'tiles': {
      fill(p.ink.hex);
      const cols = h > w ? 3 : w > h * 1.3 ? 6 : 4;
      const rows = h > w ? 5 : w > h * 1.3 ? 3 : 4;
      const gap = u * 0.025;
      const tw = (w - e.sx * 2 - gap * (cols - 1)) / cols;
      const th = (h * 0.74 - gap * (rows - 1)) / rows;
      const ts = Math.min(tw, th);
      const ox = (w - (ts * cols + gap * (cols - 1))) / 2;
      const oy = (h - (ts * rows + gap * (rows - 1))) / 2 - h * 0.04;
      const fills = [p.main.hex, p.second.hex, p.pop.hex, p.bg.hex];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const k = easeOut(appear(lt + 0.3, ((r + c) / (rows + cols)) * 0.6, 0.35));
          const x = ox + c * (ts + gap) + ts / 2,
            y = oy + r * (ts + gap) + ts / 2;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(k, k);
          ctx.fillStyle = fills[(i + index) % fills.length];
          ctx.beginPath();
          const shape = (i * 7 + index) % 3;
          if (shape === 0) ctx.arc(0, 0, ts * 0.42, 0, Math.PI * 2);
          else if (shape === 1)
            ctx.roundRect(-ts * 0.42, -ts * 0.42, ts * 0.84, ts * 0.84, ts * 0.1);
          else {
            ctx.moveTo(-ts * 0.42, ts * 0.42);
            ctx.lineTo(-ts * 0.42, -ts * 0.42);
            ctx.ellipse(-ts * 0.42, ts * 0.42, ts * 0.84, ts * 0.84, 0, -Math.PI / 2, 0);
            ctx.closePath();
          }
          ctx.fill();
          ctx.restore();
        }
      break;
    }
    case 'roll': {
      fill(mixHex(p.bg.hex, p.second.hex, 0.4));
      const ground = h * 0.7;
      ctx.fillStyle = p.ink.hex;
      ctx.fillRect(0, ground, w, Math.max(2, u * 0.008));
      const r = u * 0.16;
      const x = w * 0.18 + w * 0.7 * easeOut(clamp(lt * 1.1));
      ctx.save();
      ctx.translate(x, ground - r);
      ctx.rotate((x / r) % (Math.PI * 2));
      ctx.fillStyle = p.main.hex;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.pop.hex;
      ctx.beginPath();
      ctx.arc(r * 0.45, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // A square tumbles in behind it and lands on the line.
      const k = easeOut(appear(lt, 0.3, 0.5));
      const s = u * 0.2;
      ctx.save();
      ctx.translate(w * 0.24, ground - s / 2 - (1 - k) * h * 0.4);
      ctx.rotate((1 - k) * 1.2);
      ctx.fillStyle = p.ink.hex;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.restore();
      break;
    }
    case 'sting': {
      fill(p.bg.hex);
      const k = easeOut(clamp(lt * 1.25));
      const s = 1.06 - 0.06 * k;
      ctx.translate(w / 2, h / 2);
      ctx.scale(s, s);
      ctx.translate(-w / 2, -h / 2);
      const box = Math.min(w * 0.76, h * 0.56);
      drawLockup(
        ctx,
        e.b,
        { ...e.mark, lockup: 'stacked' },
        w / 2,
        h / 2,
        box,
        box,
        p.ink.hex,
        clamp(lt * 1.3),
      );
      break;
    }
    case 'end': {
      fill(p.bg.hex);
      const box = Math.min(w * 0.6, h * 0.36);
      const k = easeOut(clamp(lt * 3));
      drawLockup(
        ctx,
        e.b,
        { ...e.mark, lockup: 'stacked' },
        w / 2,
        h * 0.4,
        box,
        box,
        p.ink.hex,
        1,
      );
      // Call to action pill
      ctx.globalAlpha = k;
      const ps = Math.min(u * 0.055, h * 0.05);
      ctx.font = fontOf(BODY, ps, '500');
      const tw = Math.min(w - e.sx * 2, ctx.measureText(info.cta).width + ps * 2.4);
      const py = Math.min(e.bottom - ps * 2.2, h * 0.4 + box / 2 + ps * 1.2);
      ctx.fillStyle = p.main.hex;
      ctx.beginPath();
      ctx.roundRect(w / 2 - tw / 2, py, tw, ps * 2.2, ps * 1.1);
      ctx.fill();
      ctx.fillStyle = onColour(p.main.hex, p);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.cta, w / 2, py + ps * 1.12, w - e.sx * 2 - ps);
      break;
    }
    case 'title': {
      fill(p.ink.hex);
      const on = onColour(p.ink.hex, p);
      ctx.fillStyle = contrast(p.pop.hex, p.ink.hex) >= 4.5 ? p.pop.hex : on;
      ctx.font = fontOf(MONO, u * 0.045, '500');
      ctx.textBaseline = 'alphabetic';
      // Shots open part-built, so a cut never lands on an empty frame.
      const k = easeOut(appear(lt + 0.15, 0, 0.35));
      ctx.globalAlpha = k;
      ctx.fillText('Episode 03', e.sx, h * 0.34);
      ctx.fillStyle = on;
      const size = Math.min(u * 0.13 * style.scale, h * 0.14);
      ctx.font = fontOf(style.family, size);
      const lines = balance(ctx, info.headline, w - e.sx * 2);
      lines.slice(0, 3).forEach((line, i) => {
        const kk = easeOut(appear(lt + 0.15, 0.12 + i * 0.1, 0.35));
        ctx.globalAlpha = kk;
        ctx.fillText(line, e.sx, h * 0.34 + size * 1.15 * (i + 1) + (1 - kk) * size * 0.3);
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = p.main.hex;
      ctx.fillRect(e.sx, h * 0.78, (w - e.sx * 2) * easeOut(lt), Math.max(2, u * 0.012));
      break;
    }
    case 'date': {
      fill(p.pop.hex);
      const on = onColour(p.pop.hex, p);
      // Falling confetti squares, in the palette.
      const cols = [p.main.hex, p.second.hex, p.bg.hex, p.ink.hex];
      for (let i = 0; i < 26; i++) {
        const seed = Math.abs(Math.sin(i * 91.7)) % 1;
        const x = seed * w;
        const y = ((sec * (0.25 + seed * 0.3) + seed * 1.7) % 1.2) * h - h * 0.1;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(sec * (1 + seed * 2) + i);
        ctx.fillStyle = cols[i % cols.length];
        const s = u * (0.018 + seed * 0.02);
        ctx.fillRect(-s / 2, -s / 2, s, s * 0.6);
        ctx.restore();
      }
      const k = easeOut(appear(lt + 0.15, 0, 0.3));
      ctx.fillStyle = on;
      ctx.globalAlpha = k;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      const big = fit(ctx, 'SAT 14', style.family, w - e.sx * 2, h * 0.28 * style.scale);
      ctx.font = fontOf(style.family, big);
      ctx.fillText('SAT 14', w / 2, h * 0.5 + big * 0.3 * (1 + (1 - k) * 0.2));
      ctx.font = fontOf(BODY, Math.min(u * 0.06, h * 0.06), '500');
      ctx.fillText('Highlights', w / 2, h * 0.5 - big * 0.6);
      break;
    }
    case 'offer': {
      fill(p.second.hex);
      const on = onColour(p.second.hex, p);
      ctx.fillStyle = on;
      const size = Math.min(u * 0.15 * style.scale, h * 0.15);
      ctx.font = fontOf(style.family, size);
      ctx.textBaseline = 'alphabetic';
      const lines = wrap(ctx, info.cta, w - e.sx * 2 - u * 0.1, 3);
      const k = easeOut(appear(lt, 0, 0.35));
      lines.forEach((line, i) => {
        ctx.globalAlpha = easeOut(appear(lt, i * 0.1, 0.3));
        ctx.fillText(line, e.sx, e.top + size * (i + 1.3) + (1 - k) * size * 0.4);
      });
      ctx.globalAlpha = 1;
      // A sticker that spins on in the pop colour.
      const r = u * 0.13;
      const sk = easeOut(appear(lt, 0.35, 0.3));
      ctx.translate(w - e.sx - r, e.top + size * lines.length * 1.1 + r * 1.6);
      ctx.rotate((1 - sk) * -1.4 - 0.2);
      ctx.scale(sk, sk);
      ctx.fillStyle = p.pop.hex;
      ctx.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const rr = i % 2 ? r : r * 0.9;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.fill();
      ctx.fillStyle = onColour(p.pop.hex, p);
      ctx.font = fontOf(BODY, r * 0.3, '500');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('This', 0, -r * 0.17);
      ctx.fillText('week', 0, r * 0.2);
      break;
    }
  }
  ctx.restore();
}

// Big, readable captions inside the safe area. The word being said is in the
// pop colour; never shown over a logo shot.
function drawCaptions(ctx: Ctx, e: Env, edit: Edit, time: number, clip: Clip) {
  if (!e.b.video.captions || textLed.includes(clip.kind)) return;
  const cue = edit.cues.find((c) => time >= c.start && time < c.end);
  if (!cue) return;
  const p = palettes[e.b.palette];
  const style = typeStyles[e.b.type];
  const tall = e.h / e.w > 1.3;
  const maxW = e.w - e.sx * 2;
  let size = (tall ? e.w * 0.085 : e.u * 0.075) * style.scale;
  const text = cue.words.join(' ');
  ctx.font = fontOf(style.family, size);
  let lines = wrap(ctx, text, maxW - size, 4);
  while (lines.length > 2 && size > 8) {
    size *= 0.9;
    ctx.font = fontOf(style.family, size);
    lines = wrap(ctx, text, maxW - size, 4);
  }
  const lh = size * 1.18;
  const spoken = Math.floor(((time - cue.start) / (cue.end - cue.start)) * cue.words.length * 1.15);
  const pop = easeOut(clamp((time - cue.start) / 0.12));
  const boxH = lines.length * lh + size * 0.5;
  const y0 = e.bottom - boxH;
  ctx.save();
  ctx.globalAlpha = pop;
  ctx.textBaseline = 'middle';
  let word = 0;
  lines.forEach((line, i) => {
    const words = line.split(' ');
    const lw = ctx.measureText(line).width;
    const x0 = (e.w - lw) / 2;
    const y = y0 + size * 0.25 + lh * (i + 0.5);
    // Each line on its own tight ink box, like a pro caption template.
    ctx.fillStyle = p.ink.hex === '#f3eee4' ? '#111111' : p.ink.hex;
    ctx.beginPath();
    ctx.roundRect(x0 - size * 0.32, y - lh / 2, lw + size * 0.64, lh, size * 0.18);
    ctx.fill();
    let x = x0;
    for (const wd of words) {
      const ww = ctx.measureText(wd + ' ').width;
      ctx.fillStyle =
        word === spoken ? (p.id === 'night-shift' ? p.main.hex : p.second.hex) : '#ffffff';
      ctx.fillText(wd, x, y + size * 0.04);
      x += ww;
      word++;
    }
  });
  ctx.restore();
}

let buffer: OffscreenCanvas | HTMLCanvasElement | undefined;
function scratch(w: number, h: number) {
  if (!buffer)
    buffer =
      typeof OffscreenCanvas !== 'undefined'
        ? new OffscreenCanvas(w, h)
        : document.createElement('canvas');
  if (buffer.width !== w || buffer.height !== h) {
    buffer.width = w;
    buffer.height = h;
  }
  return buffer.getContext('2d') as unknown as Ctx;
}

export const clipAt = (edit: Edit, time: number) =>
  Math.max(
    0,
    edit.clips.findIndex((c) => time >= c.start && time < c.end),
  );

// Draw the frame at `time` (seconds, looped) into the rect.
export function drawFrame(
  ctx: Ctx,
  rect: { x: number; y: number; w: number; h: number; r: number },
  b: Brand,
  mark: Mark,
  edit: Edit,
  time: number,
) {
  const w = Math.round(rect.w),
    h = Math.round(rect.h);
  if (w < 4 || h < 4) return;
  time = ((time % edit.duration) + edit.duration) % edit.duration;
  const env: Env = { b, mark, w, h, ...safeArea(w, h) };
  const i = clipAt(edit, time);
  const clip = edit.clips[i];
  const lt = (time - clip.start) / (clip.end - clip.start);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, w, h, rect.r);
  ctx.clip();
  ctx.translate(rect.x, rect.y);
  drawClip(ctx, clip.kind, env, lt, time - clip.start, i);
  // Dissolve: the outgoing shot fades over the incoming one.
  const into = time - clip.start;
  if (edit.dissolve && i > 0 && into < edit.dissolve) {
    const prev = edit.clips[i - 1];
    const sctx = scratch(w, h);
    sctx.clearRect(0, 0, w, h);
    drawClip(sctx, prev.kind, env, 1, prev.end - prev.start, i - 1);
    ctx.globalAlpha = 1 - easeOut(into / edit.dissolve);
    ctx.drawImage(sctx.canvas, 0, 0);
    ctx.globalAlpha = 1;
  }
  // Cinematic widescreen gets letterbox bars.
  if (b.video.mood === 'cinematic' && w > h * 1.3) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h * 0.06);
    ctx.fillRect(0, h * 0.94, w, h * 0.06);
  }
  drawCaptions(ctx, env, edit, time, clip);
  ctx.restore();
}

// Still frame for the brief card and reduced motion: a moment that shows the
// hook (or the logo for logo animations) with a caption on.
export function stillTime(edit: Edit) {
  const words: ClipKind[] = ['hook', 'title', 'date', 'offer'];
  const c =
    edit.clips.find((k) => words.includes(k.kind)) ??
    edit.clips.find((k) => k.kind !== 'sting' && k.kind !== 'end') ??
    edit.clips[0];
  return c.start + (c.end - c.start) * 0.85;
}
