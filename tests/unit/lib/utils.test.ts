import { afterEach, describe, expect, it, vi } from 'vitest';

import { getErrorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils/cn';
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
  toCalendarDate,
} from '@/lib/utils/formatDate';
import { getInitials } from '@/lib/utils/getInitials';
import { getLocale } from '@/lib/utils/getLocale';
import { pluralize } from '@/lib/utils/pluralize';
import { isInternalPath, isSafeExternalUrl } from '@/lib/utils/url';

describe('formatDate', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['medium', 'Mar 1, 2026'],
    ['long', 'March 1, 2026'],
    ['iso', '2026-03-01'],
  ] as const)('writes a date in the %s format', (format, expected) => {
    expect(formatDate('2026-03-01', format, 'en-US')).toBe(expected);
  });

  it('keeps the day of a calendar date in every time zone', () => {
    expect(toCalendarDate(new Date(2026, 2, 1, 0, 30))).toBe('2026-03-01');
    expect(formatDate('2026-03-01', 'iso')).toBe('2026-03-01');
  });

  it('creates one formatter for a whole table, because that is the slow part', () => {
    const create = vi.spyOn(Intl, 'DateTimeFormat');

    const dates = ['2026-03-01', '2026-03-02', '2026-03-03'].map((date) =>
      formatDate(date, 'medium', 'en-AU'),
    );

    expect(dates).toEqual(['1 Mar 2026', '2 Mar 2026', '3 Mar 2026']);
    expect(create).toHaveBeenCalledOnce();
  });

  it('follows somebody who travels while the app is open', () => {
    const landing = '2026-03-01T20:00:00Z';
    vi.stubEnv('TZ', 'America/New_York');
    expect(formatDate(landing, 'medium', 'en-US')).toBe('Mar 1, 2026');

    vi.stubEnv('TZ', 'Asia/Tokyo');

    expect(formatDate(landing, 'medium', 'en-US')).toBe('Mar 2, 2026');
    expect(formatDate('2026-03-01', 'medium', 'en-US')).toBe('Mar 1, 2026');
  });
});

describe('formatDateTime', () => {
  it.each([
    ['medium', /^Mar 1, 2026, 2:05:09\sPM$/],
    ['long', /^March 1, 2026 at 2:05:09\sPM$/],
    ['iso', /^2026-03-01 14:05:09$/],
  ] as const)('writes the time to the second in the %s format', (format, expected) => {
    const value = new Date(2026, 2, 1, 14, 5, 9).toISOString();

    expect(formatDateTime(value, format, 'en-US')).toMatch(expected);
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2026-03-10T12:00:00Z');

  it.each([
    ['2026-03-10T11:59:40Z', 'now'],
    ['2026-03-10T11:55:00Z', '5 minutes ago'],
    ['2026-03-10T09:10:00Z', '2 hours ago'],
    ['2026-03-09T13:00:00Z', '23 hours ago'],
    ['2026-03-09T11:00:00Z', 'yesterday'],
    ['2026-03-08T13:00:00Z', '2 days ago'],
    ['2026-02-25T12:00:00Z', '1 week ago'],
    ['2026-01-11T12:00:00Z', '1 month ago'],
    ['2024-03-20T12:00:00Z', '1 year ago'],
    ['2026-03-12T12:00:00Z', 'in 2 days'],
  ])('describes %s as "%s"', (value, expected) => {
    expect(formatRelativeTime(value, now, 'en-US')).toBe(expected);
  });
});

describe('the language of dates and numbers', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [['en-US'], 'Mar 1, 2026', '1,200 users'],
    [['de-DE', 'en-GB', 'en'], '1 Mar 2026', '1,200 users'],
    [['de-DE', 'de'], 'Mar 1, 2026', '1,200 users'],
  ])('fits the English texts when someone prefers %j', (languages, date, count) => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);

    expect(formatDate('2026-03-01')).toBe(date);
    expect(pluralize(1200, 'user')).toBe(count);
  });

  it.each([
    [['fil-PH', 'fi-FI'], 'fi-FI'],
    [['fil-PH', 'fi'], 'fi'],
    [['fil-PH'], 'fi'],
  ])('is not Filipino on a Finnish page when someone prefers %j', (languages, locale) => {
    vi.spyOn(document.documentElement, 'lang', 'get').mockReturnValue('fi');
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);

    expect(getLocale()).toBe(locale);
  });
});

describe('getInitials', () => {
  it.each([
    ['Ada Lovelace', 'AL'],
    ['  Juan Carlos de la Cruz ', 'JC'],
    ['Élodie', 'É'],
    ['', ''],
  ])('turns "%s" into "%s"', (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });
});

describe('pluralize', () => {
  it('matches the noun to the count', () => {
    expect(pluralize(1, 'user')).toBe('1 user');
    expect(pluralize(0, 'user')).toBe('0 users');
    expect(pluralize(2, 'person', 'people')).toBe('2 people');
  });
});

describe('isInternalPath', () => {
  it.each(['/', '/dashboard', '/dashboard/users?page=2#top'])('accepts %s', (path) => {
    expect(isInternalPath(path)).toBe(true);
  });

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'dashboard',
    '',
    // These are no addresses at all.
    '//[',
    '//%',
  ])('rejects %s', (path) => {
    expect(isInternalPath(path)).toBe(false);
  });
});

describe('isSafeExternalUrl', () => {
  it('accepts web addresses only', () => {
    expect(isSafeExternalUrl('https://example.com/a?b=c')).toBe(true);
    expect(isSafeExternalUrl(['javascript', 'alert(1)'].join(':'))).toBe(false);
    expect(isSafeExternalUrl('data:text/html,hi')).toBe(false);
    expect(isSafeExternalUrl('example.com')).toBe(false);
  });
});

describe('cn', () => {
  it('lets later utilities win and skips empty values', () => {
    expect(cn('px-2 text-sm', undefined, { 'font-bold': false }, 'px-4')).toBe('text-sm px-4');
  });

  it('knows that the custom text sizes are not colors', () => {
    expect(cn('text-title text-muted-foreground')).toBe('text-title text-muted-foreground');
    expect(cn('text-title', 'text-caption')).toBe('text-caption');
  });
});

describe('getErrorMessage', () => {
  it('does not show the text of an unknown error', () => {
    expect(
      getErrorMessage(new TypeError("Cannot read properties of undefined (reading 'id')")),
    ).toBe('Something unexpected happened. Reload the page and try again.');
  });
});
