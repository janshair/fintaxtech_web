// "Book again": the last property, kept in this browser only. Nothing here is
// ever sent anywhere, and with storage blocked the page simply doesn't offer it.
import {
  ages,
  bedrooms,
  properties,
  services,
  yesNo,
} from '../../../../../../content/electrical-demo';

export const KEY = 'electrical-24-last';
const lists = { property: properties, landlord: yesNo, age: ages, job: services } as const;
type Known = keyof typeof lists;
export type Saved = Record<Known, string> & { bedrooms: string; postcode: string };

export const tidyPostcode = (raw: string) => {
  const v = raw.toUpperCase().replace(/\s+/g, '');
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(v) ? v.slice(0, -3) + ' ' + v.slice(-3) : '';
};
// Anything could be in storage, so only known choices come back out.
export function parse(raw: string | null): Saved | null {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object') return null;
    const postcode = typeof v.postcode === 'string' ? tidyPostcode(v.postcode.slice(0, 12)) : '';
    if (!postcode) return null;
    const out = {
      postcode,
      bedrooms: bedrooms.some((b) => b.id === v.bedrooms) ? v.bedrooms : '',
    } as Saved;
    for (const key of Object.keys(lists) as Known[]) {
      if (!lists[key].some((o) => o.id === v[key])) return null;
      out[key] = v[key];
    }
    return out;
  } catch {
    return null;
  }
}
export function recall(): Saved | null {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export function remember(b: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(b));
  } catch {
    /* Storage blocked: "Next time" still works until the page is closed. */
  }
}
export function forget() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* Nothing was stored. */
  }
}
