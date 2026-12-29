/** “Hawke’s Bay” gives hawkes-bay and “Manawatū” gives manawatu. */
export const locationSlug = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[\p{M}’']/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
