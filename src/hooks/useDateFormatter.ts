import { formatDate } from '@/lib/utils/formatDate';
import { usePreferencesStore } from '@/stores/preferences.store';

/** Returns a function that writes dates in the format chosen under Settings. */
export function useDateFormatter(): (value: string) => string {
  const dateFormat = usePreferencesStore((state) => state.dateFormat);

  return (value) => formatDate(value, dateFormat);
}
