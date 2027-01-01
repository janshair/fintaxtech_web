import {
  Data3DTexture,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
  RGFormat,
  RepeatWrapping,
} from 'three';

// Studio light: a small image where value = 32 * (byte / 255) ^ 2.4.
// Made from "Studio Small 08" by Poly Haven (polyhaven.com/a/studio_small_08),
// CC0. See CREDITS.md beside the page's assets.
export async function loadStudio(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.translate(0, image.height);
  context.scale(1, -1);
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, image.width, image.height);
  const half = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++)
    half[i] = DataUtils.toHalfFloat(i % 4 === 3 ? 1 : 32 * Math.pow(data[i] / 255, 2.4));
  const t = new DataTexture(half, image.width, image.height, RGBAFormat, HalfFloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

// A block of smooth noise that repeats on every side: the pattern inside the
// acetate is cut from it, the way a real front is cut from a patterned sheet.
export function patternBlock(size: number) {
  let seed = 20270;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const lattice = (cells: number) => Float32Array.from({ length: cells ** 3 }, random);
  const field = (cells: number) => {
    const v = lattice(cells);
    const weights = Array.from({ length: size }, (_, i) => {
      const f = (i / size) * cells,
        k = Math.floor(f),
        t = f - k;
      // Cubic B-spline weights: smooth in every direction.
      const w = [
        (1 - t) ** 3,
        3 * t ** 3 - 6 * t * t + 4,
        -3 * t ** 3 + 3 * t * t + 3 * t + 1,
        t ** 3,
      ];
      return { k: [-1, 0, 1, 2].map((d) => (k + d + cells) % cells), w: w.map((q) => q / 6) };
    });
    const out = new Float32Array(size ** 3);
    let low = Infinity,
      high = -Infinity;
    for (let z = 0; z < size; z++)
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const a = weights[x],
            b = weights[y],
            c = weights[z];
          let sum = 0;
          for (let q = 0; q < 4; q++)
            for (let p = 0; p < 4; p++) {
              const row = (c.k[q] * cells + b.k[p]) * cells,
                k = c.w[q] * b.w[p];
              sum +=
                k *
                (v[row + a.k[0]] * a.w[0] +
                  v[row + a.k[1]] * a.w[1] +
                  v[row + a.k[2]] * a.w[2] +
                  v[row + a.k[3]] * a.w[3]);
            }
          out[(z * size + y) * size + x] = sum;
          low = Math.min(low, sum);
          high = Math.max(high, sum);
        }
    return out.map((q) => (q - low) / (high - low));
  };
  const a = field(6),
    b = field(13);
  const data = new Uint8Array(size ** 3 * 2);
  for (let i = 0; i < a.length; i++) {
    data[i * 2] = a[i] * 255;
    data[i * 2 + 1] = b[i] * 255;
  }
  const t = new Data3DTexture(data, size, size, size);
  t.format = RGFormat;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
