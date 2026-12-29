// The shoot being planned, and everything that can be said about it. No DOM.
import {
  photos,
  shoots,
  times,
  type Choice,
  type PhotoId,
} from '../../../../../../content/photography-demo';
import { looks, type LookId } from './looks';

export type Plan = {
  shoot: string;
  look: LookId | '';
  answers: Record<string, string>; // question id to choice id
  date: string; // yyyy-mm-dd
  flexible: boolean;
  time: string;
  place: string;
  client: string;
  note: string;
};
export const empty = (): Plan => ({
  shoot: '',
  look: '',
  answers: {},
  date: '',
  flexible: false,
  time: '',
  place: '',
  client: '',
  note: '',
});
export const shootOf = (p: Plan) => shoots.find((s) => s.id === p.shoot);
export const lookOf = (p: Plan) => looks.find((l) => l.id === p.look);
export const tidy = (raw: string, limit: number) =>
  Array.from(raw.trim().replace(/\s+/g, ' ')).slice(0, limit).join('');

export function chosen(p: Plan): Choice[] {
  return (shootOf(p)?.questions ?? []).flatMap(
    (q) => q.choices.find((o) => o.id === p.answers[q.id]) ?? [],
  );
}
// Golden hour is offered when any of the shoot is outside.
export const outdoors = (p: Plan) =>
  p.answers.side === 'out' || p.answers.venue === 'outdoors' || p.answers.where === 'location';
export const golden = (p: Plan) => p.time === 'golden';

// The sample photo for the camera's screen: the last answer that has one, else
// the shoot's own.
export function photoFor(p: Plan, latest?: Choice): PhotoId | undefined {
  return latest?.photo ?? chosen(p).findLast((o) => o.photo)?.photo ?? shootOf(p)?.photos[0];
}
// Four frames for the contact sheet, the picked photo second. Shoots with fewer
// photos repeat one, cropped closer, the way a photographer moves in.
export function frames(p: Plan): { id: PhotoId; close: boolean }[] {
  const own: PhotoId[] = [...(shootOf(p)?.photos ?? [])];
  const best = photoFor(p) ?? own[0];
  const rest = own.filter((id) => id !== best);
  const list = [rest[0] ?? best, best, rest[1] ?? best, rest[2] ?? rest[0] ?? best];
  return list.map((id, i) => ({ id, close: list.indexOf(id) !== i }));
}

const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
export function shootLine(p: Plan) {
  const s = shootOf(p);
  if (!s) return '';
  const more = s.questions
    .filter((q) => !['where', 'side', 'venue'].includes(q.id))
    .flatMap((q) => {
      const o = q.choices.find((x) => x.id === p.answers[q.id]);
      if (!o) return [];
      if (q.id === 'people') return o.id === '1' ? 'just one person' : `${lower(o.label)} people`;
      if (q.id === 'items')
        return o.id === '1'
          ? 'just one item'
          : o.id === 'more'
            ? 'a whole shelf'
            : `${o.label} items`;
      if (q.id === 'rooms') return `${lower(o.label)} rooms or areas`;
      return lower(o.label);
    });
  return [s.name, ...more].join(', ');
}
export function lookLine(p: Plan) {
  return (lookOf(p)?.name ?? '') + (golden(p) ? ', in golden hour light' : '');
}
export function whereLine(p: Plan) {
  const place = chosenIn(p, 'where') ?? chosenIn(p, 'venue');
  const side = p.answers.where === 'location' ? undefined : chosenIn(p, 'side');
  return [place, side && lower(side), p.place].filter(Boolean).join(', ');
}
const chosenIn = (p: Plan, q: string) =>
  shootOf(p)
    ?.questions.find((x) => x.id === q)
    ?.choices.find((o) => o.id === p.answers[q])?.label;
export function whenLine(p: Plan) {
  const day = p.flexible
    ? 'Flexible'
    : new Date(p.date + 'T12:00').toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
  const time = times.find((t) => t.id === p.time)?.label;
  return [day, time && lower(time)].filter(Boolean).join(', ');
}
// Today, in the visitor's own time zone.
export const today = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

// What still needs answering on a step, in words, or '' when it's done.
export function missing(p: Plan, step: number): string {
  if (step === 1) return p.shoot ? '' : 'Pick a kind of shoot first.';
  if (step === 2) return p.look ? '' : 'Pick the look you like best.';
  if (step === 3) {
    const left = shootOf(p)?.questions.find((q) => !p.answers[q.id]);
    return left ? `One more: ${lower(left.label)}` : '';
  }
  if (!p.flexible && !p.date) return 'Pick a date, or tap “I’m flexible”.';
  if (!p.flexible && (!/^\d{4}-\d\d-\d\d$/.test(p.date) || p.date < today()))
    return 'That date has been and gone. Pick one that hasn’t.';
  if (!p.time) return 'Pick a time of day.';
  if (!p.place) return 'Add the area or postcode, so I know where to point the car.';
  if (!p.client) return 'Add your first name, so I know who to shout for.';
  return '';
}
export const cropOf = (id: PhotoId) => Number(/ (\d+)%/.exec(photos[id].at)![1]) / 100;
