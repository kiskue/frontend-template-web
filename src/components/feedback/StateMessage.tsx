import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils/cn';
import { handFocusOver } from '@/lib/utils/handFocusOver';

export interface StateMessageProps {
  title: string;
  description?: string;
  /** What to do next, usually a button. */
  action?: ReactNode;
  className?: string;
}

interface StateMessageLayoutProps extends StateMessageProps {
  icon: LucideIcon;
  iconClassName?: string;
  role?: 'alert';
}

/** The layout that EmptyState and ErrorState share. */
export function StateMessage({
  icon: Icon,
  iconClassName,
  title,
  description,
  action,
  role,
  className,
}: StateMessageLayoutProps) {
  return (
    <div
      ref={handFocusOver}
      role={role}
      className={cn(
        'flex min-h-48 flex-col items-center justify-center gap-1 px-4 py-10 text-center',
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn('mb-2 size-6', iconClassName)} />
      <p className="text-heading">{title}</p>
      {description && (
        <p className="max-w-prose text-sm text-pretty text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
