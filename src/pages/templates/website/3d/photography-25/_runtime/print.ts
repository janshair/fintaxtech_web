// Engraved and painted lettering, drawn to canvases once and laid on the parts.
import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type BufferAttribute,
} from 'three';
import { type Corner, type Outline, sweep } from './shape';

const FACE = "600 {}px 'Familjen Grotesk', 'Helvetica Neue', Arial, sans-serif";
export function sheet(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, c: canvas.getContext('2d')! };
}
export function ink(canvas: HTMLCanvasElement, metalness = 0) {
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 0.6,
    metalness,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
}
export function arc(from: number, to: number, segments = 48): Outline {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / segments;
    return { x: 0, y: 0, nx: Math.cos(a), ny: Math.sin(a), s: i / segments };
  });
}
export type Mark = { at: number; text: string; color?: string; size?: number };
// Marks along a strip wrapped round a barrel. `at` runs 0 to 1 along the strip.
export function strip(
  outline: Outline,
  corners: Corner[],
  marks: Mark[],
  { width = 2048, height = 96, flip = false, color = '#e9e2d3', size = 58 } = {},
) {
  const { canvas, c } = sheet(width, height);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const m of marks) {
    c.fillStyle = m.color || color;
    if (m.text === '|') c.fillRect(m.at * width - 3, 0, 6, height);
    else {
      c.font = FACE.replace('{}', String(m.size || size));
      c.fillText(m.text, m.at * width, height / 2 + 2);
    }
  }
  const g = sweep(outline, corners, { around: 1 });
  const uv = g.getAttribute('uv') as BufferAttribute;
  let top = 0;
  for (let i = 0; i < uv.count; i++) top = Math.max(top, uv.getY(i));
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, flip ? 1 - uv.getX(i) : uv.getX(i), flip ? 1 - uv.getY(i) / top : uv.getY(i) / top);
  const mesh = new Mesh(g, ink(canvas));
  mesh.renderOrder = 1;
  return mesh;
}
export function label(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void,
  px = 128,
) {
  const { canvas, c } = sheet(Math.round(w * px), Math.round(h * px));
  draw(c, canvas.width, canvas.height);
  const mesh = new Mesh(new PlaneGeometry(w, h), ink(canvas));
  mesh.renderOrder = 1;
  return mesh;
}
