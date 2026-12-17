import { CircleAlertIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { StateMessage, type StateMessageProps } from './StateMessage';

interface ErrorStateProps extends StateMessageProps {
  onRetry?: () => void;
  isRetrying?: boolean;
}

/** Replaces content that could not be loaded. */
export function ErrorState({ onRetry, isRetrying = false, action, ...props }: ErrorStateProps) {
  const retryButton = onRetry && (
    <Button variant="outline" onClick={onRetry} isInactive={isRetrying}>
      {isRetrying ? 'Trying again' : 'Try again'}
    </Button>
  );

  return (
    <StateMessage
      icon={CircleAlertIcon}
      iconClassName="text-destructive"
      role="alert"
      action={action ?? retryButton}
      {...props}
    />
  );
}
