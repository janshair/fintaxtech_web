// The mini brief: fills the HTML card and draws the same thing to a PNG in
// the browser for "Download this brief". Nothing is uploaded or sent.
import { bizInfo, palettes, personalityWords, typeStyles, type Brand } from './brand';
import { drawLockup, mixHex, wrap } from './paint';
import type { Studio } from './studio';

export type Chat = { need: string; day: string; time: string; way: string; note: string };

const kindLabel: Record<Brand['video']['kind'], string> = {
  reel: 'Social reel',
  youtube: 'Long-form video',
  promo: 'Advert or promo',
  logo: 'Logo animation',
  event: 'Event highlights',
};
const ratioLabel = { '9:16': '9:16 vertical', '1:1': '1:1 square', '16:9': '16:9 widescreen' };
export const paceWord = (v: number) => (v < 0.35 ? 'Calm' : v > 0.65 ? 'Punchy' : 'Steady');
export function videoLine(b: Brand, skipped: boolean) {
  if (skipped) return 'Skipped: design only for now';
  const v = b.video;
  return `${kindLabel[v.kind]} · ${ratioLabel[v.ratio]} · ${paceWord(v.pace)} pace · captions ${v.captions ? 'on' : 'off'} · ${v.mood} mood (no sound)`;
}
export function brandAlt(b: Brand) {
  const p = palettes[b.palette];
  const words = personalityWords(b);
  return `A brand for ${b.name}: a ${words.join(', ')} mark in the ${p.name} palette (${p.main.name.toLowerCase()}, ${p.second.name.toLowerCase()} and ${p.pop.name.toLowerCase()}) with ${typeStyles[b.type].label.toLowerCase()} type, shown on a ${bizInfo[b.biz].signLabel.toLowerCase()} and ${bizInfo[b.biz].packLabel.toLowerCase()}.`;
}

function dial(v: number, word: string) {
  const a = Math.PI * (1 - v);
  const x = (28 + Math.cos(a) * 22).toFixed(1),
    y = (30 - Math.sin(a) * 22).toFixed(1);
  return `<span class="dial"><svg viewBox="0 0 56 34" aria-hidden="true"><path d="M6 30a22 22 0 0 1 44 0" class="track"/><path d="M6 30A22 22 0 0 1 ${x} ${y}" class="value"/><circle cx="${x}" cy="${y}" r="4"/></svg>${word}</span>`;
}

export function fillBrief(card: HTMLElement, studio: Studio, chat: Chat, skipped: boolean) {
  const b = studio.brand;
  const p = palettes[b.palette];
  const $ = (sel: string) => card.querySelector<HTMLElement>(sel)!;
  const logo = $('[data-brief-logo]') as unknown as HTMLCanvasElement;
  const ctx = logo.getContext('2d')!;
  ctx.fillStyle = p.bg.hex;
  ctx.fillRect(0, 0, logo.width, logo.height);
  drawLockup(
    ctx,
    b,
    studio.mark,
    logo.width / 2,
    logo.height / 2,
    logo.width * 0.74,
    logo.height * 0.64,
    p.ink.hex,
  );
  logo.setAttribute('aria-label', brandAlt(b));
  $('[data-brief-name]').textContent = b.name;
  $('[data-brief-biz]').textContent = bizInfo[b.biz].label;
  $('[data-brief-need]').textContent = chat.need;
  const words = personalityWords(b);
  $('[data-brief-dials]').innerHTML = [b.serious, b.calm, b.modern]
    .map((v, i) => dial(v, words[i]))
    .join('');
  $('[data-brief-swatches]').innerHTML = [p.main, p.second, p.pop, p.ink, p.bg]
    .map((s) => `<i style="background:${s.hex}" title="${s.name} ${s.hex}"></i>`)
    .join('');
  $('[data-brief-palette]').textContent =
    `${p.name}: ${[p.main, p.second, p.pop].map((s) => s.name).join(', ')}`;
  const type = $('[data-brief-type]');
  type.textContent = typeStyles[b.type].label;
  type.style.fontFamily = `"${typeStyles[b.type].family}", var(--text)`;
  const still = $('[data-brief-still]') as unknown as HTMLCanvasElement;
  const sctx = still.getContext('2d')!;
  sctx.clearRect(0, 0, still.width, still.height);
  const r = b.video.ratio === '9:16' ? 9 / 16 : b.video.ratio === '1:1' ? 1 : 16 / 9;
  const w = r >= 1 ? still.width : still.height * r,
    h = r >= 1 ? still.width / r : still.height;
  sctx.save();
  sctx.translate((still.width - w) / 2, (still.height - h) / 2);
  if (skipped) {
    sctx.fillStyle = mixHex(p.bg.hex, p.ink.hex, 0.08);
    sctx.fillRect(0, 0, w, h);
  } else studio.frameAt(sctx, Math.round(w), Math.round(h));
  sctx.restore();
  still.setAttribute(
    'aria-label',
    skipped ? 'No video chosen.' : 'A still frame from the sample clip.',
  );
  $('[data-brief-video]').textContent = videoLine(b, skipped);
  $('[data-brief-chat]').textContent = `${chat.day} at ${chat.time} · ${chat.way}`;
  $('[data-brief-note]').textContent = chat.note || 'No note';
}

// The PNG: a screen-sized sheet laid out like the card.
export async function briefPNG(studio: Studio, chat: Chat, skipped: boolean, designer: string) {
  const W = 1200,
    H = 1500,
    M = 72;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const b = studio.brand;
  const p = palettes[b.palette];
  const ink = '#121212',
    muted = '#5b5b56',
    rule = '#d5d5cf',
    red = '#f2361d';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = red;
  ctx.fillRect(0, 0, W, 10);
  const label = (text: string, x: number, y: number) => {
    ctx.fillStyle = muted;
    ctx.font = '500 22px Geist, system-ui, sans-serif';
    ctx.fillText(text, x, y);
  };
  const value = (text: string, x: number, y: number, maxW: number, size = 30) => {
    ctx.fillStyle = ink;
    ctx.font = `500 ${size}px Geist, system-ui, sans-serif`;
    const lines = wrap(ctx, text, maxW, 3);
    lines.forEach((line, i) => ctx.fillText(line, x, y + i * size * 1.3));
    return lines.length * size * 1.3;
  };
  ctx.textBaseline = 'alphabetic';
  label('Mini brief for', M, M + 30);
  ctx.fillStyle = ink;
  ctx.font = '800 64px Syne, system-ui, sans-serif';
  ctx.fillText(wrap(ctx, b.name, W - M * 2, 1)[0], M, M + 104);
  label(`Prepared by ${designer} · demo, nothing is booked or sent`, M, M + 146);
  // Logo panel
  const top = M + 186;
  ctx.fillStyle = p.bg.hex;
  ctx.fillRect(M, top, 480, 480);
  drawLockup(ctx, b, studio.mark, M + 240, top + 240, 360, 310, p.ink.hex);
  // Right column
  const x = M + 540,
    cw = W - x - M;
  let y = top + 24;
  label('Business', x, y);
  value(bizInfo[b.biz].label, x, y + 40, cw);
  y += 110;
  label('Personality', x, y);
  value(personalityWords(b).join(' · '), x, y + 40, cw);
  y += 110;
  label(`Colour · ${p.name}`, x, y);
  [p.main, p.second, p.pop, p.ink, p.bg].forEach((s, i) => {
    ctx.fillStyle = s.hex;
    ctx.fillRect(x + i * 92, y + 18, 80, 80);
    ctx.strokeStyle = rule;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + i * 92, y + 18, 80, 80);
  });
  y += 140;
  label('Type style', x, y);
  ctx.fillStyle = ink;
  ctx.font = `${44 * typeStyles[b.type].scale}px "${typeStyles[b.type].family}", system-ui`;
  ctx.fillText(typeStyles[b.type].label, x, y + 52);
  // Lower half
  y = top + 540;
  ctx.fillStyle = rule;
  ctx.fillRect(M, y, W - M * 2, 2);
  y += 56;
  label('Video', M, y);
  const sw = 220;
  const r = b.video.ratio === '9:16' ? 9 / 16 : b.video.ratio === '1:1' ? 1 : 16 / 9;
  const fw = r >= 1 ? sw : sw * r,
    fh = r >= 1 ? sw / r : sw;
  ctx.save();
  ctx.translate(M, y + 24);
  if (skipped) {
    ctx.fillStyle = mixHex(p.bg.hex, p.ink.hex, 0.08);
    ctx.fillRect(0, 0, fw, fh);
  } else studio.frameAt(ctx, Math.round(fw), Math.round(fh));
  ctx.restore();
  value(videoLine(b, skipped), M + sw + 40, y + 40, W - M * 2 - sw - 40, 28);
  y += Math.max(fh, 100) + 110;
  label('What you need first', M, y);
  value(chat.need, M, y + 40, 480);
  label('Creative chat', x, y);
  value(`${chat.day} at ${chat.time} · ${chat.way}`, x, y + 40, cw);
  y += 120;
  label('Note', M, y);
  value(chat.note || 'No note', M, y + 40, W - M * 2);
  // Footer
  ctx.fillStyle = ink;
  ctx.fillRect(0, H - 96, W, 96);
  ctx.fillStyle = '#f3f3f0';
  ctx.font = '500 24px Geist, system-ui, sans-serif';
  ctx.fillText(
    'Demo: nothing is booked or sent. The mark and clip are samples, not finished work.',
    M,
    H - 40,
  );
  return new Promise<Blob | null>((resolve) => c.toBlob(resolve, 'image/png'));
}
