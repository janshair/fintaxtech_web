// The visit being booked, and everything that can be said about it. No DOM.
import {
  appointments,
  times,
  type AppointmentId,
  type TimeId,
} from '../../../../../../content/dental-demo';

export type Plan = {
  been: '' | 'new' | 'before';
  whom: '' | 'me' | 'child' | 'other';
  patient: string; // first name, when it isn't the person booking
  type: AppointmentId | '';
  nervous: boolean;
  time: TimeId | '';
  day: string; // yyyy-mm-dd
  slot: string;
  name: string;
  access: boolean;
};
export const empty = (): Plan => ({
  been: '',
  whom: '',
  patient: '',
  type: '',
  nervous: false,
  time: '',
  day: '',
  slot: '',
  name: '',
  access: false,
});
export const tidy = (raw: string, limit = 40) =>
  Array.from(raw.trim().replace(/\s+/g, ' ')).slice(0, limit).join('');
export const typeOf = (p: Pick<Plan, 'type'>) => appointments.find((a) => a.id === p.type);
// Who will be in the chair.
export const patientOf = (p: Plan) =>
  p.whom === 'child' || p.whom === 'other' ? p.patient : p.name;

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (day: string) => new Date(day + 'T12:00');
// The next days we're open at that time, from tomorrow. Fridays finish at five.
export function daysFor(time: TimeId, now = new Date(), count = time === 'saturday' ? 4 : 5) {
  const open = {
    morning: [1, 2, 3, 4, 5],
    afternoon: [1, 2, 3, 4, 5],
    evening: [1, 2, 3, 4],
    saturday: [6],
  };
  const out: string[] = [];
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  while (out.length < count) {
    d.setDate(d.getDate() + 1);
    if (open[time].includes(d.getDay())) out.push(iso(d));
  }
  return out;
}
// A few sample slots, different from day to day but the same each time you look.
export function slotsFor(time: TimeId, day: string) {
  const all = times.find((t) => t.id === time)!.slots;
  const gap = Number(day.slice(-2)) % all.length;
  return all.filter((_, i) => i !== gap);
}
// The first slot of the next day we're open, Saturdays included.
export function earliest(now = new Date()): Pick<Plan, 'time' | 'day' | 'slot'> {
  const [week] = daysFor('morning', now, 1),
    [sat] = daysFor('saturday', now, 1);
  const time: TimeId = sat < week ? 'saturday' : 'morning';
  const day = sat < week ? sat : week;
  return { time, day, slot: slotsFor(time, day)[0] };
}
export const dayParts = (day: string) => ({
  weekday: at(day).toLocaleDateString('en-GB', { weekday: 'short' }),
  date: at(day).toLocaleDateString('en-GB', { day: 'numeric' }),
  month: at(day).toLocaleDateString('en-GB', { month: 'short' }),
});
export const longDay = (day: string) =>
  at(day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
export const whenLine = (p: Plan) => (p.day && p.slot ? `${longDay(p.day)}, ${p.slot}` : '');

export const STEPS = ['Who', 'Appointment', 'Time', 'Details'];
// What still needs answering on a step, and where, or nothing when it's done.
export function missing(
  p: Plan,
  step: number,
  now = new Date(),
): { say: string; at: string } | null {
  const need = (say: string, where: string) => ({ say, at: where });
  if (step === 1) {
    if (!p.been) return need('Tell us if you’ve been before.', 'been');
    if (!p.whom) return need('Tell us who the visit is for.', 'whom');
    if (p.whom !== 'me' && !p.patient) return need('Add their first name.', 'patient');
  }
  if (step === 2 && !p.type) return need('Pick an appointment first.', 'type');
  if (step === 3) {
    if (!p.time) return need('Pick a time of day.', 'time');
    if (!p.day || !daysFor(p.time, now).includes(p.day)) return need('Pick a day.', 'day');
    if (!p.slot) return need('Pick a slot.', 'slot');
  }
  if (step === 4 && !p.name) return need('Add your first name.', 'name');
  return null;
}
