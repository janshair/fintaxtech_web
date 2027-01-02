// What this browser remembers between visits: a first name, clinic or video, and the
// time of day. Never contact details, never which joint was looked at, never what the
// visit was for. Nothing here is sent anywhere, and with storage blocked the page
// simply forgets.
import {
  places,
  times,
  type PlaceId,
  type TimeId,
} from '../../../../../../content/physio-demo';
import { tidy } from './plan';

export const KEY = 'physio-28-last';
export type Visit = { name: string; place: PlaceId; time: TimeId };

// Anything could be in storage, so only known choices come back out.
export function parse(raw: string | null): Visit | null {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object') return null;
    const name = typeof v.name === 'string' ? tidy(v.name) : '';
    const place = places.find((p) => p.id === v.place),
      time = times.find((t) => t.id === v.time);
    return name && place && time ? { name, place: place.id, time: time.id } : null;
  } catch {
    return null;
  }
}
export function recall() {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export function remember(visit: Visit | null) {
  try {
    if (!visit) return localStorage.removeItem(KEY);
    const { name, place, time } = visit;
    localStorage.setItem(KEY, JSON.stringify({ name, place, time }));
  } catch {
    /* Storage blocked: everything still works until the page is closed. */
  }
}
