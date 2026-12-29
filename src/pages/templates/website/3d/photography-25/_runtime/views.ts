// Where the camera is seen from, for each lens and each part of the page.
// Distances are for a box about as wide as it is tall.
import type { LensId } from '../../../../../../content/photography-demo';
import { MOUNT } from './body';

export type View = {
  yaw: number;
  pitch: number;
  distance: number;
  target: [number, number, number];
};
export const ASPECT = 0.963;
export const FRONT: Record<LensId, View> = {
  portrait: { yaw: -0.5, pitch: 0.16, distance: 66, target: [0, -0.6, 1] },
  zoom: { yaw: -0.92, pitch: 0.2, distance: 80, target: [-3, -0.5, 2] },
  macro: { yaw: -0.74, pitch: 0.2, distance: 74, target: [-1.4, -0.5, 1.6] },
  wide: { yaw: -0.42, pitch: 0.15, distance: 64, target: [0, -0.6, 1] },
};
// Looking into the lens, to watch the blades move.
export const BLADES: View = { yaw: -0.2, pitch: 0.08, distance: 44, target: [-0.1, -0.7, 3] };
export const BACK: View = { yaw: 2.78, pitch: 0.13, distance: 64, target: [0, -0.7, 0] };
// Square on, so a photo can be laid over the screen when there is no 3D.
export const BACK_STILL: View = { yaw: Math.PI, pitch: 0.06, distance: 66, target: [0, -0.7, 0] };
export const APART = { yaw: -1.06, pitch: 0.2, distance: 60 };
// How far out from the lens axis each label's line lands.
export const EDGE = { front: 3.86, focus: 3.74, group: 3.05, iris: 3.5, rear: 2.35, mount: 3.3 };
export const ABOVE = ['front', 'group', 'rear'];

// A point `z` along the lens, in the studio, with the camera turned by `yaw`.
export function along(yaw: number, z: number): [number, number, number] {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  return [MOUNT.x * c + (MOUNT.z + z) * s, MOUNT.y, -MOUNT.x * s + (MOUNT.z + z) * c];
}
