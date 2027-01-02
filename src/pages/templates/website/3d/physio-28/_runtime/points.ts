// Where each layer's label points to on the knee: a piece, and a spot on it in
// centimetres. Used by the scroll scene and by the still picture of the layers.
import type { Layer } from './joints';
export const LAYER_POINTS: Record<Exclude<Layer, 'discs'>, [string, [number, number, number]]> = {
  bone: ['tibia', [3.6, -6.8, -1.5]],
  cartilage: ['femurCartilage', [3.2, 0.5, -2.1]],
  meniscus: ['meniscus', [3.5, -3.1, -1.5]],
  ligaments: ['mcl', [-4.1, -2, 0.4]],
  muscles: ['biceps', [2.2, 7, -2.6]],
};
