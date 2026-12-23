// Camera positions, and the still pictures that stand in for the 3D. The page,
// the live scene and the still renderer all read this one list, so a still
// always shows the same thing from the same place.
import type { Fault, RoofKind, Weather } from './scene';

export type View = {
  yaw: number;
  pitch: number;
  distance: number;
  target: [number, number, number];
};
export type ViewName =
  | 'whole'
  | 'flat'
  | 'slip'
  | 'gutter'
  | 'flashing'
  | 'moss'
  | 'window'
  | 'chimney'
  | 'ridge'
  | 'ceiling'
  | 'tap'
  | 'layers'
  | 'layersFlat';
export const VIEWS: Record<ViewName, View> = {
  whole: { yaw: -0.74, pitch: 0.27, distance: 7.35, target: [0, 0.93, 0.02] },
  flat: { yaw: -0.62, pitch: 0.36, distance: 6.5, target: [0, 0.7, 0] },
  slip: { yaw: -0.6, pitch: 0.34, distance: 5.3, target: [-0.36, 0.98, -0.02] },
  gutter: { yaw: -0.42, pitch: 0.4, distance: 4.7, target: [-0.42, 0.5, 0.55] },
  flashing: { yaw: 0.66, pitch: 0.34, distance: 5, target: [0.52, 1.1, 0.04] },
  moss: { yaw: -0.5, pitch: 0.46, distance: 4.8, target: [-0.36, 1.0, 0.2] },
  window: { yaw: -0.42, pitch: 0.4, distance: 5.1, target: [-0.15, 1.12, 0.05] },
  chimney: { yaw: -0.5, pitch: 0.3, distance: 4.3, target: [0.35, 1.45, 0] },
  ridge: { yaw: -0.75, pitch: 0.34, distance: 4.6, target: [-0.3, 1.45, -0.3] },
  ceiling: { yaw: -1.2, pitch: 0.06, distance: 5, target: [-0.6, 0.82, -0.02] },
  // Everything a visitor might point at is in this one.
  tap: { yaw: -0.74, pitch: 0.34, distance: 6.7, target: [-0.02, 0.98, 0] },
  layers: { yaw: -0.6, pitch: 0.2, distance: 9, target: [0, 1.45, 0.05] },
  layersFlat: { yaw: -0.6, pitch: 0.2, distance: 7.5, target: [0, 1.0, 0.05] },
};

export type Still = {
  kind: RoofKind;
  view: ViewName;
  weather: Weather;
  faults?: Fault[];
  window?: boolean;
  explode?: number;
};
// One file per entry: <name>.webp, 1200 x 900, transparent.
export const STILLS = {
  hero: { kind: 'slate', view: 'whole', weather: 'rain', faults: ['slip'] },
  'slate-rain': { kind: 'slate', view: 'whole', weather: 'rain' },
  'slate-sun': { kind: 'slate', view: 'whole', weather: 'sun' },
  'tile-rain': { kind: 'tile', view: 'whole', weather: 'rain' },
  'tile-sun': { kind: 'tile', view: 'whole', weather: 'sun' },
  'flat-rain': { kind: 'flat', view: 'flat', weather: 'rain' },
  'flat-sun': { kind: 'flat', view: 'flat', weather: 'sun' },
  'slip-before': { kind: 'slate', view: 'slip', weather: 'rain', faults: ['slip'] },
  'slip-after': { kind: 'slate', view: 'slip', weather: 'rain' },
  'gutter-before': { kind: 'slate', view: 'gutter', weather: 'rain', faults: ['gutter'] },
  'gutter-after': { kind: 'slate', view: 'gutter', weather: 'rain' },
  'flashing-before': { kind: 'slate', view: 'flashing', weather: 'rain', faults: ['flashing'] },
  'flashing-after': { kind: 'slate', view: 'flashing', weather: 'rain' },
  'moss-before': { kind: 'slate', view: 'moss', weather: 'sun', faults: ['moss'] },
  'moss-after': { kind: 'slate', view: 'moss', weather: 'sun' },
  window: { kind: 'slate', view: 'window', weather: 'rain', window: true },
  'layers-slate': { kind: 'slate', view: 'layers', weather: 'sun', explode: 1 },
  'layers-tile': { kind: 'tile', view: 'layers', weather: 'sun', explode: 1 },
  'layers-flat': { kind: 'flat', view: 'layersFlat', weather: 'sun', explode: 1 },
} satisfies Record<string, Still>;
export type StillName = keyof typeof STILLS;
