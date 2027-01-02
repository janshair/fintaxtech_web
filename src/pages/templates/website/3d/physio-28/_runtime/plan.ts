// The visit being booked, and everything that can be said about it. No DOM.
import {
  places,
  times,
  visits,
  type PlaceId,
  type TimeId,
  type VisitId,
} from '../../../../../../content/physio-demo';

export type Plan = {
  type: VisitId | '';
  place: PlaceId | '';
  been: '' | 'new' | 'before';
  whom: '' | 'me' | 'child' | 'other';
  time: TimeId | '';
  day: string; // yyyy-mm-dd
  slot: string;
  name: string;
  step: boolean; // needs step-free access
};
export const empty = (): Plan => ({
  ...{ type: '', place: '', been: '', whom: '', time: '', day: '', slot: '', name: '', step: false },
});
export const tidy = (raw: string, limit = 40) =>
  Array.from(raw.trim().replace(/\s+/g, ' ')).slice(0, limit).join('');
export const typeOf = (p: Pick<Plan, 'type'>) => visits.find((v) => v.id === p.type);
// A call needs no room, and a massage needs hands.
export const placesFor = (type: Plan['type']) =>
  type === 'call' ? [] : type === 'massage' ? places.slice(0, 1) : places;
export const placeName = (p: Pick<Plan, 'type' | 'place'>) =>
  p.type === 'call' ? 'By phone' : (places.find((q) => q.id === p.place)?.name ?? '');
// What "the next one" is: nobody has a first appointment twice.
export const nextType = (type: Plan['type']) =>
  (visits.find((v) => v.id === type)?.next ?? 'follow') as VisitId;

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (day: string) => new Date(day + 'T12:00');
const open = (time: TimeId, week: number) => {
  const t = times.find((q) => q.id === time)!;
  return week === 0 ? [] : week === 6 ? t.saturday : t.slots;
};
// The next days the clinic is open at that time, from tomorrow.
export function daysFor(time: TimeId, now = new Date(), count = 6) {
  const out: string[] = [];
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  while (out.length < count) {
    d.setDate(d.getDate() + 1);
    if (open(time, d.getDay()).length) out.push(iso(d));
  }
  return out;
}
// A few sample times, different from day to day but the same each time you look.
export function slotsFor(time: TimeId, day: string) {
  const all = open(time, at(day).getDay());
  const gap = Number(day.slice(-2)) % all.length;
  return all.filter((_, i) => i !== gap);
}
const say = (day: string, options: Intl.DateTimeFormatOptions) =>
  at(day).toLocaleDateString('en-GB', options);
export const dayParts = (day: string) => ({
  weekday: say(day, { weekday: 'short' }),
  date: say(day, { day: 'numeric' }),
  month: say(day, { month: 'short' }),
});
export const longDay = (day: string) =>
  say(day, { weekday: 'long', day: 'numeric', month: 'long' });
export const whenLine = (p: Plan) => (p.day && p.slot ? `${longDay(p.day)}, ${p.slot}` : '');

export const STEPS = ['Visit', 'Who', 'Time', 'Details'];
// What still needs answering on a step, and where, or nothing when it's done.
export function missing(
  p: Plan,
  step: number,
  now = new Date(),
): { say: string; at: string } | null {
  const need = (words: string, where: string) => ({ say: words, at: where });
  if (step === 1) {
    if (!p.type) return need('Pick a visit first.', 'type');
    if (p.type !== 'call' && !placesFor(p.type).some((q) => q.id === p.place))
      return need('Pick the clinic or a video call.', 'place');
  }
  if (step === 2) {
    if (!p.been) return need('Tell us if you’ve been before.', 'been');
    if (!p.whom) return need('Tell us who you’re booking for.', 'whom');
  }
  if (step === 3) {
    if (!p.time) return need('Pick a time of day.', 'time');
    if (!p.day || !daysFor(p.time, now).includes(p.day)) return need('Pick a day.', 'day');
    if (!p.slot) return need('Pick a time.', 'slot');
  }
  if (step === 4 && !p.name) return need('Add your first name.', 'name');
  return null;
}
