// "Same again": the last booking, kept in this browser only. Nothing here is
// ever sent anywhere, and with storage blocked the page simply doesn't offer it.
import {
  coats,
  colours,
  conditions,
  ribbons,
  services,
  sizes,
  visits,
  wears,
} from '../../../../../../content/grooming-demo';

export const KEY = 'grooming-23-last';
const lists = {
  size: sizes,
  visit: visits,
  coat: coats,
  colour: colours,
  condition: conditions,
  groom: services,
  wear: wears,
  ribbon: ribbons,
} as const;
export type Choice = keyof typeof lists;
export type Booking = Record<Choice, string> & {
  dog: string;
  cologne: boolean;
  nails: boolean;
  postcode: string;
  owner: string;
};
const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '';

// Anything could be in storage, so only known choices come back out.
export function parse(raw: string | null): Booking | null {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object') return null;
    const out = {
      dog: text(v.dog, 24),
      cologne: v.cologne === true,
      nails: v.nails === true,
      postcode: text(v.postcode, 9),
      owner: text(v.owner, 30),
    } as Booking;
    if (!out.dog) return null;
    for (const key of Object.keys(lists) as Choice[]) {
      if (!lists[key].some((o) => o.id === v[key])) return null;
      out[key] = v[key];
    }
    return out;
  } catch {
    return null;
  }
}
export function recall(): Booking | null {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export function remember(b: Booking) {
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
