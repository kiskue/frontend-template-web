import { useDateFormatter } from '@/hooks/useDateFormatter';

/** A date in the format that the person chose in the settings. */
export function FormattedDate({ value }: { value: string }) {
  const formatDate = useDateFormatter();

  return <time dateTime={value}>{formatDate(value)}</time>;
}
