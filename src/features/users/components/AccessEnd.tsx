import { useNow } from '@/hooks/useNow';
import { toCalendarDate } from '@/lib/utils/formatDate';

import type { User } from '../types/user.types';

import { FormattedDate } from './FormattedDate';

/** The last day on which someone has access. */
export function AccessEnd({ date }: { date: User['accessExpiresOn'] }) {
  const today = toCalendarDate(useNow());
  if (date === null) return 'Never';

  return (
    <>
      {date < today && 'Ended '}
      <FormattedDate value={date} />
    </>
  );
}
