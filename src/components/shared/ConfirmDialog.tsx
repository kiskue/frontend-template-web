import type { ReactNode } from 'react';

import { Alert } from '@/components/feedback/Alert';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

interface ConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  description: ReactNode;
  /** Names the action, for example "Delete user". Never "OK" or "Yes". */
  confirmLabel: string;
  /** Replaces the label while the action runs, for example "Deleting". */
  pendingLabel: string;
  onConfirm: () => void;
  isPending?: boolean;
  errorMessage?: string;
  isDestructive?: boolean;
}

/** Asks before something that cannot be undone. It stays open until the action has succeeded. */
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  onConfirm,
  isPending = false,
  errorMessage,
  isDestructive = false,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(nextOpen) => !isPending && onOpenChange(nextOpen)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {errorMessage && (
          <Alert variant="destructive" isAnnounced>
            {errorMessage}
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <Button
            variant={isDestructive ? 'destructive' : 'default'}
            isInactive={isPending}
            onClick={onConfirm}
          >
            {isPending && <Spinner />}
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
