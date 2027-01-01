// "Book again": first name, appointment and time of day, kept in this browser
// only. Contact details and the nervous switch are never kept, nothing here is
// ever sent anywhere, and with storage blocked the page simply doesn't offer it.
import { appointments, times } from '../../../../../../content/dental-demo';
import { empty, patientOf, tidy, type Plan } from './plan';

export const KEY = 'dental-26-last';

// Anything could be in storage, so only known choices come back out.
export function parse(raw: string | null): Plan | null {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object' || typeof v.name !== 'string') return null;
    const name = tidy(v.name);
    const type = appointments.find((a) => a.id === v.type);
    const time = times.find((t) => t.id === v.time);
    if (!name || !type || !time) return null;
    return { ...empty(), been: 'before', whom: 'me', name, type: type.id, time: time.id };
  } catch {
    return null;
  }
}
export function recall(): Plan | null {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export function remember(p: Plan) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ name: patientOf(p), type: p.type, time: p.time }));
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
