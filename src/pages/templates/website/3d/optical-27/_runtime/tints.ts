// What you would see through each lens: as worn, and as dark as it gets.
// Only light-reactive lenses change.
export type Tint = 'clear' | 'grey' | 'brown' | 'green' | 'reactive';
export const TINTS: Record<Tint, [string, string]> = {
  clear: ['#fdfefd', '#fdfefd'],
  grey: ['#5d5f65', '#5d5f65'],
  brown: ['#7a5233', '#7a5233'],
  green: ['#566b50', '#566b50'],
  reactive: ['#fbfcfa', '#64605c'],
};
