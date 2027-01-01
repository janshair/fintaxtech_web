// Loads the sculpted tooth (made by _checks/sculpt.mjs) and the studio light.
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
} from 'three';
import { unpack } from './unpack';

export const PARTS = [
  'enamel',
  'dentine',
  'root',
  'pulp',
  'gum',
  'bone',
  'gumHealed',
  'boneHealed',
  'aligner',
  'cavity',
  'chip',
] as const;
export type Part = (typeof PARTS)[number];

export async function loadTooth(url: string) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error('tooth');
  const data = await new Response(
    response.body.pipeThrough(new DecompressionStream('deflate-raw')),
  ).arrayBuffer();
  const meshes = unpack(data);
  const made = {} as Record<Part, BufferGeometry>;
  for (const name of PARTS) {
    const m = meshes[name];
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.position, 3));
    g.setAttribute('normal', new BufferAttribute(m.normal, 3, true));
    g.setAttribute('bake', new BufferAttribute(m.bake, 2, true));
    g.setIndex(new BufferAttribute(m.index, 1));
    g.computeBoundingSphere();
    made[name] = g;
  }
  return made;
}

// Studio light: a small image where value = 16 * (byte / 255) ^ 2.2.
// Made from "Studio Kontrast 04" by Poly Haven (polyhaven.com/a/studio_kontrast_04),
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
    half[i] = DataUtils.toHalfFloat(i % 4 === 3 ? 1 : 16 * Math.pow(data[i] / 255, 2.2));
  const t = new DataTexture(half, image.width, image.height, RGBAFormat, HalfFloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
