import type { ComponentProps } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface SubmitButtonProps extends Omit<
  ComponentProps<typeof Button>,
  'type' | 'asChild' | 'isInactive'
> {
  isSubmitting: boolean;
  /** Replaces the label while the form is being sent, for example "Saving". */
  pendingLabel: string;
}

/**
 * Submits the form it is in. It is inactive while the form is being sent, which also stops the Enter
 * key from submitting the form a second time.
 */
export function SubmitButton({
  isSubmitting,
  pendingLabel,
  children,
  ...props
}: SubmitButtonProps) {
  return (
    <Button type="submit" isInactive={isSubmitting} {...props}>
      {isSubmitting && <Spinner />}
      {isSubmitting ? pendingLabel : children}
    </Button>
  );
}
