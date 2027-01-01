// The visit being booked, and everything that can be said about it. No DOM.
import {
  appointments,
  times,
  type AppointmentId,
  type TimeId,
} from '../../../../../../content/optical-demo';

export type Plan = {
  type: AppointmentId | '';
  been: '' | 'new' | 'before';
  whom: '' | 'me' | 'child' | 'other';
  person: string; // first name, when it isn't the one booking
  time: TimeId | '';
  day: string; // yyyy-mm-dd
  slot: string;
  name: string;
};
export const empty = (): Plan => ({
  type: '',
  been: '',
  whom: '',
  person: '',
  time: '',
  day: '',
  slot: '',
  name: '',
});
export const tidy = (raw: string, limit = 40) =>
  Array.from(raw.trim().replace(/\s+/g, ' ')).slice(0, limit).join('');
export const typeOf = (p: Pick<Plan, 'type'>) => appointments.find((a) => a.id === p.type);
// Who the visit is for.
export const visitor = (p: Plan) => (p.whom === 'child' || p.whom === 'other' ? p.person : p.name);

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (day: string) => new Date(day + 'T12:00');
// The next days the shop is open at that time, from tomorrow.
export function daysFor(time: TimeId, now = new Date(), count = time === 'saturday' ? 4 : 5) {
  const out: string[] = [];
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  while (out.length < count) {
    d.setDate(d.getDate() + 1);
    const week = d.getDay();
    if (time === 'saturday' ? week === 6 : week > 0 && week < 6) out.push(iso(d));
  }
  return out;
}
// A few sample times, different from day to day but the same each time you look.
export function slotsFor(time: TimeId, day: string) {
  const all = times.find((t) => t.id === time)!.slots;
  const gap = Number(day.slice(-2)) % all.length;
  return all.filter((_, i) => i !== gap);
}
export const dayParts = (day: string) => ({
  weekday: at(day).toLocaleDateString('en-GB', { weekday: 'short' }),
  date: at(day).toLocaleDateString('en-GB', { day: 'numeric' }),
  month: at(day).toLocaleDateString('en-GB', { month: 'short' }),
});
export const longDay = (day: string) =>
  at(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const whenLine = (p: Plan) => (p.day && p.slot ? `${longDay(p.day)}, ${p.slot}` : '');

export const STEPS = ['Appointment', 'Who', 'Time', 'Details'];
// What still needs answering on a step, and where, or nothing when it's done.
export function missing(
  p: Plan,
  step: number,
  now = new Date(),
): { say: string; at: string } | null {
  const need = (say: string, where: string) => ({ say, at: where });
  if (step === 1 && !p.type) return need('Pick an appointment first.', 'type');
  if (step === 2) {
    if (!p.been) return need('Tell us if you’ve been before.', 'been');
    if (!p.whom) return need('Tell us who the visit is for.', 'whom');
    if (p.whom !== 'me' && !p.person) return need('Add their first name.', 'person');
  }
  if (step === 3) {
    if (!p.time) return need('Pick a time of day.', 'time');
    if (!p.day || !daysFor(p.time, now).includes(p.day)) return need('Pick a day.', 'day');
    if (!p.slot) return need('Pick a time.', 'slot');
  }
  if (step === 4 && !p.name) return need('Add your first name.', 'name');
  return null;
}
