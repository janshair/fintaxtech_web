// Three colourings for the 3D and the stills: letters, page and display block.
export const IVORY = '#f5efe3';
export type Setting = { ground: string; ink: string; slab: string };
export const settings = (brand: string, accent: string) => ({
  light: { ground: IVORY, ink: brand, slab: accent } as Setting,
  green: { ground: accent, ink: IVORY, slab: '#efe4d0' } as Setting,
  sand: { ground: '#ebe0cb', ink: brand, slab: accent } as Setting,
});
