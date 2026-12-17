import { formatDateTime } from '@/lib/utils/formatDate';
import { usePreferencesStore } from '@/stores/preferences.store';

/** The exact time, because "2 hours ago" does not help when someone compares two events. */
export function EntryTime({ value }: { value: string }) {
  const dateFormat = usePreferencesStore((state) => state.dateFormat);

  return <time dateTime={value}>{formatDateTime(value, dateFormat)}</time>;
}
