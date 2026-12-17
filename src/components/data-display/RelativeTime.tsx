import { useNow } from '@/hooks/useNow';
import { formatRelativeTime } from '@/lib/utils/formatDate';
import { getLocale } from '@/lib/utils/getLocale';

interface RelativeTimeProps {
  /** An ISO timestamp. */
  value: string;
}

/** Shows how long ago something happened and stays current. Hover it for the exact time. */
export function RelativeTime({ value }: RelativeTimeProps) {
  const now = useNow();

  return (
    <time dateTime={value} title={new Date(value).toLocaleString(getLocale())}>
      {formatRelativeTime(value, now)}
    </time>
  );
}
