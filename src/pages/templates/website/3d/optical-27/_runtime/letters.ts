// The line of large letters behind the glasses, in two versions: one in focus and
// one out of it. The lenses pick the first, everywhere else shows the second.
// Both are decoration; the same words are always real text elsewhere on the page.
import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RedFormat,
} from 'three';
import { baseline, setLines } from './lines.js';

// An out-of-focus camera turns each point into a small disc, so the blur is a
// disc too. Running totals along each row keep it quick on a phone.
function defocus(src: Uint8ClampedArray, w: number, h: number, r: number) {
  const sum = new Float32Array((w + 1) * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      sum[y * (w + 1) + x + 1] = sum[y * (w + 1) + x] + src[(y * w + x) * 4];
  const spans: number[] = [];
  let area = 0;
  for (let dy = -r; dy <= r; dy++) {
    const s = Math.sqrt(r * r - dy * dy);
    spans.push(s);
    area += 2 * s + 1;
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let k = 0; k < spans.length; k++) {
        const yy = y + k - r;
        if (yy < 0 || yy >= h) continue;
        const a = Math.max(0, Math.round(x - spans[k])),
          b = Math.min(w, Math.round(x + spans[k]) + 1);
        v += sum[yy * (w + 1) + b] - sum[yy * (w + 1) + a];
      }
      out[y * w + x] = v / area;
    }
  // One light pass to soften the edge of the disc.
  const soft = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0,
        n = 0;
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const xx = x + i,
            yy = y + j;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          v += out[yy * w + xx];
          n++;
        }
      // Bottom row first, the way WebGL reads it.
      soft[(h - 1 - y) * w + x] = v / n;
    }
  return soft;
}

export type Letters = {
  sharp: CanvasTexture;
  near: DataTexture; // almost in focus
  soft: DataTexture;
  width: number; // of the whole picture, in letter heights
  height: number;
  lines: string[];
};
export function drawLetters(text: string, font: string, phone: boolean, blur = 0.085): Letters {
  const lines = setLines(text);
  const size = phone ? 260 : 460;
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  c.font = `${size}px ${font}`;
  const wide = Math.max(...lines.map((l) => c.measureText(l).width));
  const pad = size * 0.3;
  const em = size * Math.min(1, ((phone ? 2048 : 4096) - pad * 2) / wide);
  canvas.width = Math.ceil((wide * em) / size + pad * 2);
  canvas.height = Math.ceil(em * (1.55 + 0.98 * (lines.length - 1)));
  const paint = (to: CanvasRenderingContext2D, k: number) => {
    to.fillStyle = '#000';
    to.fillRect(0, 0, canvas.width, canvas.height);
    to.fillStyle = '#fff';
    to.font = `${em * k}px ${font}`;
    to.textBaseline = 'alphabetic';
    to.textAlign = 'center';
    lines.forEach((l, i) =>
      to.fillText(
        l,
        (canvas.width / 2) * k,
        (canvas.height / 2 + em * baseline(i, lines.length)) * k,
      ),
    );
  };
  paint(c, 1);
  const sharp = new CanvasTexture(canvas);
  sharp.minFilter = LinearMipmapLinearFilter;
  sharp.anisotropy = 4;
  const k = Math.min(1, 900 / canvas.width, 110 / em);
  const small = document.createElement('canvas');
  const w = (small.width = Math.ceil(canvas.width * k)),
    h = (small.height = Math.ceil(canvas.height * k));
  const s = small.getContext('2d', { willReadFrequently: true })!;
  paint(s, k);
  const pixels = s.getImageData(0, 0, w, h).data;
  const blurred = (by: number) => {
    const t = new DataTexture(
      defocus(pixels, w, h, Math.max(2, Math.round(em * k * by))),
      w,
      h,
      RedFormat,
    );
    t.minFilter = t.magFilter = LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    return t;
  };
  return {
    sharp,
    near: blurred(blur * 0.3),
    soft: blurred(blur),
    width: canvas.width / em,
    height: canvas.height / em,
    lines,
  };
}
