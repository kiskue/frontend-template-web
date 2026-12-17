import { InboxIcon, type LucideIcon } from 'lucide-react';

import { StateMessage, type StateMessageProps } from './StateMessage';

interface EmptyStateProps extends StateMessageProps {
  icon?: LucideIcon;
}

/** Shown when there is nothing to list. Say why, and offer the next step. */
export function EmptyState({ icon = InboxIcon, ...props }: EmptyStateProps) {
  return <StateMessage icon={icon} iconClassName="text-muted-foreground" {...props} />;
}
