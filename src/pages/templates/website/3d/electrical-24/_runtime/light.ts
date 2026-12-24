// Loads the compressed textures and the studio lighting.
import {
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  Texture,
} from 'three';

async function image(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
export async function loadTexture(
  url: string,
  colour: boolean,
  repeat: [number, number],
  anisotropy: number,
) {
  const t = new Texture(await image(url));
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = colour ? SRGBColorSpace : LinearSRGBColorSpace;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}
// The studio is stored as a small LDR image: value = 16 * (byte / 255) ^ 2.2.
export async function loadStudio(url: string) {
  const img = await image(url);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.translate(0, img.height);
  context.scale(1, -1);
  context.drawImage(img, 0, 0);
  const { data } = context.getImageData(0, 0, img.width, img.height);
  const half = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++)
    half[i] = DataUtils.toHalfFloat(i % 4 === 3 ? 1 : 16 * Math.pow(data[i] / 255, 2.2));
  const t = new DataTexture(half, img.width, img.height, RGBAFormat, HalfFloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
// The fine spark-eroded grain on moulded plastic, as a small tiling relief.
export function grain(size = 128) {
  const h = new Float32Array(size * size);
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < h.length; i++) h[i] = random();
  const at = (a: Float32Array, x: number, y: number) =>
    a[((y + size) % size) * size + ((x + size) % size)];
  const soft = h.map((_, i) => {
    const x = i % size,
      y = Math.floor(i / size);
    let s = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += at(h, x + a, y + b);
    return s / 9;
  });
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      data[i] = 128 + (at(soft, x - 1, y) - at(soft, x + 1, y)) * 150;
      data[i + 1] = 128 + (at(soft, x, y - 1) - at(soft, x, y + 1)) * 150;
      data[i + 2] = 255;
      data[i + 3] = 255;
    }
  const t = new DataTexture(data, size, size, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
