import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
  RepeatWrapping,
} from 'three';
import { unpack } from './unpack';

// One joint: its bones, and each band at every stored angle.
export async function loadJoint(url: string) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error('joint');
  const data = await new Response(
    response.body.pipeThrough(new DecompressionStream('deflate-raw')),
  ).arrayBuffer();
  const { meshes, bands } = unpack(data);
  const bones: Record<string, BufferGeometry> = {};
  for (const [name, m] of Object.entries(meshes)) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(m.position, 3));
    g.setAttribute('normal', new BufferAttribute(m.normal, 3, true));
    g.setAttribute('bake', new BufferAttribute(m.bake, 2, true));
    g.setIndex(new BufferAttribute(m.index, 1));
    g.computeBoundingSphere();
    bones[name] = g;
  }
  return { bones, bands };
}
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
