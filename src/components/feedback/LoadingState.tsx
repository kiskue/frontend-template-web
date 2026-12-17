import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils/cn';

interface LoadingStateProps {
  /** Says what is loading, for example "Loading user". */
  label: string;
  className?: string;
}

/** Fills an area whose layout is not known yet. Prefer a skeleton when it is. */
export function LoadingState({ label, className }: LoadingStateProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex min-h-48 items-center justify-center gap-2.5 text-sm text-muted-foreground',
        className,
      )}
    >
      <Spinner />
      {label}
    </div>
  );
}
