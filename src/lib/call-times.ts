/** A place name and its IANA time zone. */
export type TimeZonePlace = [name: string, timeZone: string];

// Our office hours, as in company.hours.
const office = { from: 9, to: 18 };
const ukZone = 'Europe/London';
// Midwinter and midsummer. Clock changes fall on different dates in each country,
// so these two show the usual differences, not the few weeks in between.
const seasons = { January: Date.UTC(2027, 0, 15), July: Date.UTC(2027, 6, 15) };

const hourIn = (instant: number, timeZone: string) =>
  Number(
    new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(
      instant,
    ),
  );

const hourLabel = (hour: number) => {
  if (hour === 0) return 'midnight';
  if (hour === 12) return 'midday';
  return `${hour % 12}${hour < 12 ? 'am' : 'pm'}`;
};

function officeHoursIn(day: number, timeZone: string) {
  const difference = hourIn(day, timeZone) - hourIn(day, ukZone);
  return [office.from, office.to]
    .map((hour) => hourLabel((hour + difference + 24) % 24))
    .join(' to ');
}

/** Says what our office hours are in each place, by season if the difference changes. */
export function callTimes(places: TimeZonePlace[]) {
  const ours = officeHoursIn(seasons.January, ukZone);
  const converted = places.flatMap(([name, timeZone]) => {
    const winter = officeHoursIn(seasons.January, timeZone);
    const summer = officeHoursIn(seasons.July, timeZone);
    if (winter !== summer) return `In ${name}, that is ${winter} in January and ${summer} in July.`;
    return winter === ours ? [] : `In ${name}, that is ${winter}.`;
  });
  return [`We work Monday to Friday, ${ours} UK time.`, ...converted].join(' ');
}
