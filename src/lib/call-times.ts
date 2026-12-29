/** A place name and its IANA time zone. */
export type TimeZonePlace = [name: string, timeZone: string];

const hour = 60;
const day = 24 * hour;
// Our office hours, as in company.hours, in minutes after midnight.
const office = { from: 9 * hour, to: 18 * hour };
const ukZone = 'Europe/London';
// Midwinter and midsummer. Clock changes fall on different dates in each country,
// so these two show the usual differences, not the few weeks in between.
const seasons = { January: Date.UTC(2027, 0, 15), July: Date.UTC(2027, 6, 15) };

/** Minutes ahead of UTC, so half-hour zones such as Adelaide come out right. */
function offset(instant: number, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    })
      .formatToParts(instant)
      .map(({ type, value }) => [type, Number(value)]),
  );
  const local = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  return (local - instant) / 60_000;
}

const officeHoursIn = (instant: number, timeZone: string) => {
  const difference = offset(instant, timeZone) - offset(instant, ukZone);
  return [office.from, office.to].map((time) => (time + difference + day) % day);
};

function timeLabel(time: number) {
  if (time === 0) return 'midnight';
  if (time === 12 * hour) return 'midday';
  const minutes = time % hour ? `:${String(time % hour).padStart(2, '0')}` : '';
  return `${Math.floor(time / hour) % 12 || 12}${minutes}${time < 12 * hour ? 'am' : 'pm'}`;
}

/** Says what our office hours are in each place, by season if the difference changes. */
export function callTimes(places: TimeZonePlace[]) {
  const hoursIn = (instant: number, timeZone: string) =>
    officeHoursIn(instant, timeZone).map(timeLabel).join(' to ');
  const ours = hoursIn(seasons.January, ukZone);
  const converted = places.flatMap(([name, timeZone]) => {
    const winter = hoursIn(seasons.January, timeZone);
    const summer = hoursIn(seasons.July, timeZone);
    if (winter !== summer) return `In ${name}, that is ${winter} in January and ${summer} in July.`;
    return winter === ours ? [] : `In ${name}, that is ${winter}.`;
  });
  return [`We work Monday to Friday, ${ours} UK time.`, ...converted].join(' ');
}

/** Suggests how to talk, from how our office hours fall in the place’s own working day. */
export function callAdvice(timeZone: string) {
  const hours = Object.values(seasons).map((instant) => officeHoursIn(instant, timeZone));
  // The less convenient season for each end of the day.
  const start = Math.max(...hours.map(([from]) => from));
  const end = Math.min(...hours.map(([, to]) => to));
  if (hours.every(([from]) => from === office.from))
    return 'We keep the same working day, so calls can happen at any point in it.';
  if (start < office.from) {
    if (end > 11 * hour) return 'Your morning is the best time for a call.';
    if (end > office.from)
      return 'We share only the start of your day, so most details go by email or WhatsApp.';
    return 'Our day ends as yours begins, so most of the project runs by email and WhatsApp.';
  }
  if (start < office.to) return 'Calls fit best near the end of your working day.';
  if (start < 21 * hour) return 'Calls fall in your evening, so we put most decisions in writing.';
  return 'Calls would fall late in your evening, so most of the project runs by email and WhatsApp.';
}
