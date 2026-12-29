// "Same again": the last booking, kept in this browser only. Nothing here is
// ever sent anywhere, and with storage blocked the page simply doesn't offer it.
import { shoots, times } from '../../../../../../content/photography-demo';
import { looks } from './looks';
import { empty, tidy, type Plan } from './plan';

export const KEY = 'photography-25-last';

// Anything could be in storage, so only known choices come back out. The date
// and the note belong to the last visit and are never kept.
export function parse(raw: string | null): Plan | null {
  try {
    const v = JSON.parse(raw ?? 'null');
    if (!v || typeof v !== 'object') return null;
    const text = (x: unknown) => (typeof x === 'string' ? tidy(x, 40) : '');
    const shoot = shoots.find((s) => s.id === v.shoot);
    const look = looks.find((l) => l.id === v.look);
    const client = text(v.client),
      place = text(v.place);
    if (!shoot || !look || !client || !place) return null;
    const plan: Plan = { ...empty(), shoot: shoot.id, look: look.id, client, place };
    for (const q of shoot.questions) {
      const id = v.answers?.[q.id];
      if (!q.choices.some((o) => o.id === id)) return null;
      plan.answers[q.id] = id;
    }
    if (times.some((t) => t.id === v.time)) plan.time = v.time;
    return plan;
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
export function remember({ shoot, look, answers, time, place, client }: Plan) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ shoot, look, answers, time, place, client }));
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
