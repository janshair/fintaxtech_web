// Everything shown on a device screen is drawn here, on a 2D canvas that the
// 3D scene uses as a live texture: the lock screen with the business name,
// cracks, fault icons and the fixed tick. Nothing is downloaded.
export type ScreenShape = 'phone' | 'tablet' | 'laptop' | 'watch';
export type ScreenIcon =
  | 'battery'
  | 'plug'
  | 'camera'
  | 'drop'
  | 'heat'
  | 'spinner'
  | 'question'
  | 'typing';
export type ScreenState = {
  mode: 'lock' | 'off' | 'icon' | 'tick';
  icon: ScreenIcon;
  caption: string;
  crack: number;
  light: number;
  name: string;
  // Posters show a neutral mark instead of a name, so a personalised link never
  // shows the wrong business when WebGL is unavailable.
  neutral: boolean;
  spin: number;
};
export const INK = '#14181b';
export const WARM = '#ff6b3d';
const DISPLAY = 'Unbounded, system-ui, sans-serif';
const MONO = '"Martian Mono", ui-monospace, monospace';

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// A crack web from one impact point. `amount` 0..1 draws it outwards, so the
// loader and the fix can run it backwards.
export function drawCracks(
  ctx: CanvasRenderingContext2D,
  amount: number,
  at: [number, number] = [0.62, 0.36],
  light = true,
) {
  if (amount <= 0) return;
  const { width: w, height: h } = ctx.canvas;
  const u = Math.min(w, h);
  seed = 11;
  const cx = w * at[0],
    cy = h * at[1];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const rays = 12;
  const paths: [number, number][][] = [];
  for (let i = 0; i < rays; i++) {
    let a = (i / rays) * Math.PI * 2 + (rnd() - 0.5) * 0.45;
    const len = (0.4 + rnd() * 0.9) * Math.max(w, h);
    const pts: [number, number][] = [[cx, cy]];
    let x = cx,
      y = cy;
    for (let s = 1; s <= 10; s++) {
      a += (rnd() - 0.5) * 0.55;
      const step = (len / 10) * (0.6 + rnd() * 0.8);
      x += Math.cos(a) * step;
      y += Math.sin(a) * step;
      pts.push([x, y]);
    }
    paths.push(pts);
  }
  const stroke = (pts: [number, number][], n: number, width: number, colour: string) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    const whole = Math.floor(n);
    for (let k = 1; k <= whole && k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    // Partial last segment, so the crack grows smoothly.
    const f = n - whole;
    if (f > 0 && whole + 1 < pts.length) {
      const [x0, y0] = pts[whole],
        [x1, y1] = pts[whole + 1];
      ctx.lineTo(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f);
    }
    ctx.stroke();
  };
  const reach = amount * 10;
  for (const pts of paths) {
    stroke(pts, reach, u * 0.014, 'rgba(0,0,0,.45)');
    stroke(pts, reach, u * 0.0055, light ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.7)');
  }
  // Short splinters off each ray make it read as glass, not a star.
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = u * 0.003;
  for (let ring = 2; ring <= 7; ring += 1) {
    if (ring > reach) break;
    for (let i = 0; i < rays; i++) {
      if (rnd() < 0.45) continue;
      const p = paths[i][ring],
        q = paths[(i + 1) % rays][Math.min(10, ring + (rnd() < 0.5 ? 0 : 1))];
      const m = 0.35 + rnd() * 0.3;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.quadraticCurveTo(
        p[0] + (q[0] - p[0]) * m + (rnd() - 0.5) * u * 0.05,
        p[1] + (q[1] - p[1]) * m + (rnd() - 0.5) * u * 0.05,
        q[0],
        q[1],
      );
      ctx.stroke();
    }
  }
  ctx.fillStyle = `rgba(255,255,255,${0.75 * Math.min(1, amount * 2)})`;
  ctx.beginPath();
  ctx.arc(cx, cy, u * 0.028, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: string,
  size: number,
  family: string,
  max: number,
) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > max && s > 8) {
    s *= 0.94;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

function wallpaper(ctx: CanvasRenderingContext2D, accent: string, shape: ScreenShape) {
  const { width: w, height: h } = ctx.canvas;
  const g = ctx.createLinearGradient(0, 0, w * 0.5, h);
  g.addColorStop(0, '#101c6b');
  g.addColorStop(0.5, accent);
  g.addColorStop(1, WARM);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Quiet arcs from the lower right corner: this template's own wallpaper.
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.strokeStyle = '#ffffff';
  const u = Math.min(w, h);
  ctx.lineWidth = u * 0.012;
  const big = shape === 'phone' ? 0.32 : 0.2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(w * 1.04, h * 1.02, Math.max(w, h) * (big + i * 0.11), Math.PI, Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function mark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  // The shop mark: a spudger in a rounded square, drawn rather than typed.
  ctx.save();
  ctx.translate(x - s / 2, y - s / 2);
  ctx.scale(s / 32, s / 32);
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath();
  ctx.roundRect(1, 1, 30, 30, 9);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9.5, 22.5);
  ctx.lineTo(20.5, 11.5);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(18.6, 9.6);
  ctx.lineTo(23.6, 8.4);
  ctx.lineTo(22.4, 13.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function clock() {
  const now = new Date();
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const date = now
    .toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(',', '')
    .toUpperCase();
  return { time, date };
}

function lock(ctx: CanvasRenderingContext2D, s: ScreenState, shape: ScreenShape, accent: string) {
  const { width: w, height: h } = ctx.canvas;
  const u = Math.min(w, h);
  wallpaper(ctx, accent, shape);
  const { time, date } = s.neutral ? { time: '09:30', date: 'MONDAY 1 JUNE' } : clock();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (shape === 'watch') {
    ctx.font = `600 ${u * 0.075}px ${MONO}`;
    ctx.fillText(date.split(' ').slice(0, 2).join(' '), w / 2, h * 0.27);
    fitFont(ctx, time, '800', u * 0.3, DISPLAY, w * 0.8);
    ctx.fillText(time, w / 2, h * 0.53);
    if (s.neutral) mark(ctx, w / 2, h * 0.72, u * 0.16);
    else {
      fitFont(ctx, s.name, '800', u * 0.085, DISPLAY, w * 0.74);
      ctx.fillText(s.name, w / 2, h * 0.74);
    }
    return;
  }
  const portrait = shape === 'phone';
  ctx.font = `600 ${u * (portrait ? 0.048 : 0.04)}px ${MONO}`;
  ctx.fillText(date, w / 2, h * (portrait ? 0.15 : 0.2));
  fitFont(ctx, time, '800', u * (portrait ? 0.21 : 0.22), DISPLAY, w * 0.8);
  ctx.fillText(time, w / 2, h * (portrait ? 0.29 : 0.43));
  // A lock-screen card with the business name.
  const bw = Math.min(w * 0.84, u * (portrait ? 0.86 : 0.95)),
    bh = u * (portrait ? 0.27 : 0.2),
    bx = (w - bw) / 2,
    by = h * (portrait ? 0.71 : 0.62);
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, u * 0.05);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  if (s.neutral) mark(ctx, w / 2, by + bh * 0.45, bh * 0.46);
  else {
    fitFont(ctx, s.name, '800', u * (portrait ? 0.082 : 0.062), DISPLAY, bw * 0.86);
    ctx.fillText(s.name, w / 2, by + bh * 0.5);
  }
  ctx.font = `400 ${u * (portrait ? 0.036 : 0.03)}px ${MONO}`;
  ctx.fillText(s.neutral ? 'Bench 1' : 'On the bench today', w / 2, by + bh * 0.8);
}

function icon(ctx: CanvasRenderingContext2D, kind: ScreenIcon, x: number, y: number, s: number, spin: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 100, s / 100);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  const path = (d: string) => ctx.stroke(new Path2D(d));
  switch (kind) {
    case 'battery':
      ctx.beginPath();
      ctx.roundRect(-40, -22, 72, 44, 9);
      ctx.stroke();
      ctx.fillRect(34, -9, 8, 18);
      ctx.fillStyle = WARM;
      ctx.beginPath();
      ctx.roundRect(-32, -14, 9, 28, 3);
      ctx.fill();
      break;
    case 'plug':
      path('M-14-40v22M14-40v22M-26-18h52v14c0 16-12 26-26 26s-26-10-26-26zM0 22v20');
      ctx.strokeStyle = WARM;
      path('M24 18l22 22M46 18 24 40');
      break;
    case 'camera':
      ctx.beginPath();
      ctx.roundRect(-42, -24, 84, 56, 12);
      ctx.stroke();
      path('M-16-24l6-12h20l6 12');
      ctx.beginPath();
      ctx.arc(0, 4, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = WARM;
      path('M-46 40 46-40');
      break;
    case 'drop':
      path('M0-44C14-24 28-8 28 10a28 28 0 0 1-56 0C-28-8-14-24 0-44z');
      path('M-12 12a12 12 0 0 0 10 12');
      break;
    case 'heat':
      path('M-8-38a8 8 0 0 1 16 0v40a18 18 0 1 1-16 0z');
      ctx.fillStyle = WARM;
      ctx.beginPath();
      ctx.arc(0, 18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-3, -20, 6, 36);
      path('M24-30h14M24-16h10M24-2h14');
      break;
    case 'spinner':
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + spin;
        ctx.globalAlpha = 0.15 + (i / 12) * 0.85;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
        ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
        ctx.stroke();
      }
      break;
    case 'question':
      path('M-18-20c0-14 10-22 20-22s20 8 20 20c0 16-20 16-20 32');
      ctx.beginPath();
      ctx.arc(2, 34, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'typing':
      break;
  }
  ctx.restore();
}

export function drawScreen(
  ctx: CanvasRenderingContext2D,
  s: ScreenState,
  shape: ScreenShape,
  accent: string,
) {
  const { width: w, height: h } = ctx.canvas;
  const u = Math.min(w, h);
  ctx.save();
  ctx.fillStyle = '#050607';
  ctx.fillRect(0, 0, w, h);
  if (s.mode !== 'off' && s.light > 0) {
    ctx.globalAlpha = s.light;
    if (s.mode === 'lock') lock(ctx, s, shape, accent);
    else if (s.mode === 'tick') {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = u * 0.06;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const t = u * 0.22;
      ctx.beginPath();
      ctx.moveTo(w / 2 - t, h * 0.44);
      ctx.lineTo(w / 2 - t * 0.25, h * 0.44 + t * 0.72);
      ctx.lineTo(w / 2 + t, h * 0.44 - t * 0.72);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      fitFont(ctx, 'Fixed', '800', u * 0.11, DISPLAY, w * 0.8);
      ctx.fillText('Fixed', w / 2, h * 0.78);
      if (!s.neutral) {
        ctx.font = `400 ${u * 0.045}px ${MONO}`;
        const n = s.name.length > 22 ? s.name.slice(0, 21) + '…' : s.name;
        ctx.fillText(n, w / 2, h * 0.86);
      }
    } else {
      // Fault screens: dark, one clear icon, one short line.
      ctx.fillStyle = '#0d1013';
      ctx.fillRect(0, 0, w, h);
      if (s.icon === 'typing') {
        ctx.fillStyle = '#e9ece6';
        ctx.textAlign = 'left';
        ctx.font = `400 ${u * 0.06}px ${MONO}`;
        const line = 'hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh';
        for (let i = 0; i < 4; i++) ctx.fillText(line, w * 0.08, h * (0.22 + i * 0.1));
        ctx.fillStyle = WARM;
        ctx.fillRect(w * 0.08, h * 0.58, u * 0.012, u * 0.07);
      } else icon(ctx, s.icon, w / 2, h * 0.44, u * (shape === 'watch' ? 0.52 : 0.4), s.spin);
      if (s.caption) {
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        fitFont(ctx, s.caption, '600', u * (shape === 'watch' ? 0.08 : 0.06), MONO, w * 0.86);
        ctx.fillText(s.caption, w / 2, h * (shape === 'watch' ? 0.8 : 0.72));
      }
    }
  }
  ctx.globalAlpha = 1;
  drawCracks(ctx, s.crack, shape === 'watch' ? [0.6, 0.38] : shape === 'phone' ? [0.62, 0.36] : [0.64, 0.4]);
  ctx.restore();
}
