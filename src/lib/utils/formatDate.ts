import { getLocale } from './getLocale';

export const DATE_FORMATS = ['medium', 'long', 'iso'] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];

const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const formatters = new Map<string, Intl.DateTimeFormat>();

/**
 * Creating a formatter takes many times longer than using it, and a table needs the same one in
 * every row. A formatter keeps its time zone, so somebody who travels needs a new one.
 */
function getFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, options, new Date().getTimezoneOffset()]);
  const formatter = formatters.get(key) ?? new Intl.DateTimeFormat(locale, options);
  formatters.set(key, formatter);

  return formatter;
}

/**
 * A calendar date ("2026-03-01") is the same day everywhere. JavaScript reads it as midnight UTC,
 * which would show the day before in the Americas, so the time is added to keep it local.
 */
function parseDate(value: string): Date {
  return new Date(CALENDAR_DATE_PATTERN.test(value) ? `${value}T00:00:00` : value);
}

/** Returns a date as YYYY-MM-DD in the local time zone, the format of <input type="date">. */
export function toCalendarDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}

/** Formats an ISO date or timestamp, for example "Mar 1, 2026", "March 1, 2026" or "2026-03-01". */
export function formatDate(
  value: string,
  format: DateFormat = 'medium',
  locale = getLocale(),
): string {
  const date = parseDate(value);

  if (format === 'iso') return toCalendarDate(date);

  return getFormatter(locale, { dateStyle: format }).format(date);
}

/** Formats a timestamp to the second, for lists in which the order of events matters. */
export function formatDateTime(
  value: string,
  format: DateFormat = 'medium',
  locale = getLocale(),
): string {
  const date = new Date(value);

  if (format === 'iso') return `${toCalendarDate(date)} ${date.toTimeString().slice(0, 8)}`;

  return getFormatter(locale, { dateStyle: format, timeStyle: 'medium' }).format(date);
}

const MINUTE_S = 60;
const HOUR_S = 60 * MINUTE_S;
const DAY_S = 24 * HOUR_S;

/** Counts the days of the local calendar, so that a difference ignores the time of day. */
function getDayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / (DAY_S * 1000);
}

function getDistance(date: Date, now: Date): [number, Intl.RelativeTimeFormatUnit] {
  const seconds = (date.getTime() - now.getTime()) / 1000;
  const days = getDayNumber(date) - getDayNumber(now);

  if (Math.abs(seconds) < MINUTE_S) return [0, 'second'];
  if (Math.abs(seconds) < HOUR_S) return [Math.trunc(seconds / MINUTE_S), 'minute'];
  if (Math.abs(seconds) < DAY_S) return [Math.trunc(seconds / HOUR_S), 'hour'];
  if (Math.abs(days) < 7) return [days, 'day'];
  if (Math.abs(days) < 30) return [Math.trunc(days / 7), 'week'];
  if (Math.abs(days) < 365) return [Math.trunc(days / 30), 'month'];

  return [Math.trunc(days / 365), 'year'];
}

/** Formats a timestamp as distance from now, for example "5 minutes ago" or "yesterday". */
export function formatRelativeTime(value: string, now: Date, locale = getLocale()): string {
  const [distance, unit] = getDistance(parseDate(value), now);
  // Words like "yesterday" are exact. "Last week" is not: 8 days ago can be the week before that.
  const numeric = unit === 'second' || unit === 'day' ? 'auto' : 'always';

  return new Intl.RelativeTimeFormat(locale, { numeric }).format(distance, unit);
}
