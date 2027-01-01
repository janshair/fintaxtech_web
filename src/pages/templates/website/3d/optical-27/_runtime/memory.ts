// What this browser remembers between visits: a first name, the appointment, the
// time of day and up to three frame picks. Contact details are never kept, nothing
// here is ever sent anywhere, and with storage blocked the page simply forgets.
import {
  appointments,
  finishes,
  lensChoices,
  shapes,
  times,
  type AppointmentId,
  type FinishId,
  type LensId,
  type ShapeId,
  type TimeId,
} from '../../../../../../content/optical-demo';
import type { Look } from './looks';
import { tidy } from './plan';

export const KEY = 'optical-27-last';
export const MOST = 3;
export type Visit = { name: string; type: AppointmentId; time: TimeId };
export type Memory = { visit: Visit | null; picks: Look[] };

const allFinishes = [...finishes.acetate, ...finishes.metal];
export const sameLook = (a: Look, b: Look) =>
  a.shape === b.shape && a.finish === b.finish && a.lens === b.lens;
function pick(raw: unknown): Look | null {
  if (!Array.isArray(raw)) return null;
  const known =
    shapes.some((s) => s.id === raw[0]) &&
    allFinishes.some((f) => f.id === raw[1]) &&
    lensChoices.some((l) => l.id === raw[2]);
  return known
    ? { shape: raw[0] as ShapeId, finish: raw[1] as FinishId, lens: raw[2] as LensId }
    : null;
}
// Anything could be in storage, so only known choices come back out.
export function parse(raw: string | null): Memory {
  const nothing: Memory = { visit: null, picks: [] };
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object') return nothing;
    const name = typeof v.name === 'string' ? tidy(v.name) : '';
    const type = appointments.find((a) => a.id === v.type);
    const time = times.find((t) => t.id === v.time);
    const picks = (Array.isArray(v.picks) ? v.picks : [])
      .map(pick)
      .filter((p: Look | null): p is Look => !!p)
      .slice(0, MOST);
    return { visit: name && type && time ? { name, type: type.id, time: time.id } : null, picks };
  } catch {
    return nothing;
  }
}
export function recall(): Memory {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return parse(null);
  }
}
export function remember({ visit, picks }: Memory) {
  try {
    if (!visit && !picks.length) return localStorage.removeItem(KEY);
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...(visit && { name: visit.name, type: visit.type, time: visit.time }),
        picks: picks.map((p) => [p.shape, p.finish, p.lens]),
      }),
    );
  } catch {
    /* Storage blocked: everything still works until the page is closed. */
  }
}
