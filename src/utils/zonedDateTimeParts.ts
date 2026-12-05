/** Account-zone calendar fields without assuming Hermes implements formatToParts. */
export interface ZonedDateTimeParts { year: number; month: number; day: number; hour: number; minute: number }

function validate(year: number, month: number, day: number, hour: number, minute: number, period?: string): ZonedDateTimeParts {
  if (period) {
    if (!['AM', 'PM'].includes(period) || hour < 1 || hour > 12) throw new Error('Unavailable account date/time');
    hour = hour % 12 + (period === 'PM' ? 12 : 0);
  } else if (hour === 24) hour = 0; // Intl's h24 midnight belongs to the formatted calendar date.
  const fields = [year, month, day, hour, minute];
  if (!fields.every(Number.isInteger) || year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 ||
      hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new Error('Unavailable account date/time');
  const check = new Date(0);
  check.setUTCFullYear(year, month - 1, day);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) {
    throw new Error('Unavailable account date/time');
  }
  return { year, month, day, hour, minute };
}

/** Invalid zones/formats fail closed; never substitute the device's timezone. */
export function zonedDateTimeParts(date: Date, timeZone: string): ZonedDateTimeParts {
  if (!timeZone || !Number.isFinite(date.getTime())) throw new Error('Unavailable account date/time');
  const formatter = new Intl.DateTimeFormat('en-US', { timeZone, calendar: 'gregory', numberingSystem: 'latn',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, hourCycle: 'h23' });
  try {
    if (typeof formatter.formatToParts === 'function') {
      const parts = formatter.formatToParts(date);
      const value = (key: string) => {
        const matches = parts.filter(part => part.type === key);
        return matches.length === 1 && /^\d+$/.test(matches[0].value) ? Number(matches[0].value) : NaN;
      };
      return validate(value('year'), value('month'), value('day'), value('hour'), value('minute'),
        parts.find(part => part.type === 'dayPeriod')?.value.toUpperCase());
    }
  } catch { /* iOS Hermes may lack parts; format() is the supported API. */ }
  // en-US + Gregorian/Latin options fix field order. Accept only that complete
  // numeric shape, including optional OS 12-hour suffix, never infer a date.
  const formatted = formatter.format(date).replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{1,4}),?\s+(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/.exec(formatted);
  if (!match) throw new Error('Unavailable account date/time');
  return validate(Number(match[3]), Number(match[1]), Number(match[2]), Number(match[4]), Number(match[5]), match[6]);
}
