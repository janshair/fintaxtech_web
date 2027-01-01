// What each part of the page does with the glasses, for the 3D and the stills alike.
import type { FinishId, LensId, ServiceId, ShapeId } from '../../../../../../content/optical-demo';

export type Look = { shape: ShapeId; finish: FinishId; lens: LensId };
export const HOUSE: Look = { shape: 'round', finish: 'tortoise', lens: 'clear' };
export const PHRASE = 'See the difference';
// How a service leaves the glasses once it has shown what it does.
export const SERVICE_LOOKS: Record<ServiceId, Look & { fold: number }> = {
  exam: { ...HOUSE, fold: 0 },
  contacts: { ...HOUSE, fold: 1 },
  styling: { shape: 'cat-eye', finish: 'damson', lens: 'clear', fold: 0 },
  sun: { shape: 'pilot', finish: 'gold', lens: 'brown', fold: 0 },
  adjust: { ...HOUSE, fold: 0 },
  collect: { shape: 'square', finish: 'honey', lens: 'clear', fold: 0 },
};
