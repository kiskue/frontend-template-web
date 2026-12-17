import { getLocale } from './getLocale';

/** Joins a count and a noun: pluralize(1, 'user') is "1 user", pluralize(3, 'user') is "3 users". */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${new Intl.NumberFormat(getLocale()).format(count)} ${count === 1 ? singular : plural}`;
}
