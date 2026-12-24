// Everything printed or handwritten on the board shares one texture sheet.
// Each print is a small flat piece with its own window into the sheet, and can
// be redrawn when the business name changes.
import { CanvasTexture, PlaneGeometry, SRGBColorSpace } from 'three';

export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export function createPrints(size: number, anisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d')!;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  let x = 2,
    y = 2,
    row = 0;
  // `ppu`: sheet pixels per unit, at a 2048 sheet.
  function print(w: number, h: number, ppu: number, draw: Draw) {
    const k = (ppu * size) / 2048;
    const pw = Math.ceil(w * k),
      ph = Math.ceil(h * k);
    if (x + pw + 2 > size) {
      x = 2;
      y += row + 4;
      row = 0;
    }
    const [px, py] = [x, y];
    if (py + ph > size) throw new Error('print sheet is full');
    x += pw + 4;
    row = Math.max(row, ph);
    const g = new PlaneGeometry(w, h);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (px + uv.getX(i) * pw) / size, 1 - (py + (1 - uv.getY(i)) * ph) / size);
    const redraw = (fn: Draw = draw) => {
      c.save();
      c.beginPath();
      c.rect(px, py, pw, ph);
      c.clip();
      c.clearRect(px, py, pw, ph);
      c.translate(px, py);
      c.scale(k, k);
      fn(c, w, h);
      c.restore();
      texture.needsUpdate = true;
    };
    redraw();
    return { geometry: g, redraw };
  }
  return { texture, print };
}
export const FACE = '"Special Gothic Condensed One"';
export const HAND = '"Patrick Hand"';
export function words(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  colour: string,
  {
    font = FACE,
    align = 'center',
    max = 0,
  }: { font?: string; align?: CanvasTextAlign; max?: number } = {},
) {
  // Canvas text needs whole-pixel sizes, so draw big and scale down.
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.font = `100px ${font}, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = colour;
  const wide = c.measureText(text).width;
  if (max && (wide * size) / 100 > max) {
    const s = (max * 100) / (wide * size);
    c.scale(s, s);
  }
  c.fillText(text, 0, 0);
  c.restore();
}
