const pad = (value: number) => String(value).padStart(2, '0');

/** Groups ISO start times by calendar day (YYYY-MM-DD) in the visitor's time zone. */
export function groupByDay(slots: string[], timeZone: string) {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const days = new Map<string, string[]>();
  for (const slot of slots) {
    const parts = Object.fromEntries(
      format.formatToParts(new Date(slot)).map(({ type, value }) => [type, value]),
    );
    const day = `${parts.year}-${parts.month}-${parts.day}`;
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  return days;
}

/** The days of a month (YYYY-MM), after the blanks that make each week start on Monday. */
export function monthDays(month: string) {
  const [year, number] = month.split('-').map(Number);
  const blanks = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return {
    blanks,
    days: Array.from({ length }, (_, index) => `${month}-${pad(index + 1)}`),
  };
}

/** Names a calendar day or month, which has no time zone of its own. */
export function dayLabel(day: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${day.length === 7 ? day + '-01' : day}T12:00:00Z`).toLocaleDateString('en-GB', {
    ...options,
    timeZone: 'UTC',
  });
}

export function timeLabel(slot: string | number, timeZone: string) {
  return new Date(slot).toLocaleTimeString('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  });
}
