import { noop, useQueryClient } from '@tanstack/react-query';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { authService } from '../api/auth.api';
import { endSession } from '../api/auth.queries';
import { useInactivityTimer } from '../hooks/useInactivityTimer';

/** For example "1:45". */
function formatCountdown(milliseconds: number): string {
  const seconds = Math.ceil(milliseconds / 1000);

  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

interface InactivityGuardProps {
  /** How long someone can leave the app alone. The server decides, because it has to enforce it. */
  limitMinutes: number;
  leavePage: () => Promise<void>;
}

/** Signs out people who have left their screen. They get a warning first, and can stay. */
export function InactivityGuard({ limitMinutes, leavePage }: InactivityGuardProps) {
  const queryClient = useQueryClient();
  const { isWarning, remainingMs, stayActive } = useInactivityTimer({
    limitMs: limitMinutes * 60_000,
    onTimeout: signOut,
  });

  function signOut() {
    // Nobody is there to read an error. What is on the screen has to go, whatever the server says.
    authService.signOut().catch(noop);
    void endSession(queryClient, leavePage);
  }

  return (
    <AlertDialog open={isWarning} onOpenChange={stayActive}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you still there?</AlertDialogTitle>
          <AlertDialogDescription>
            You will be signed out in {formatCountdown(remainingMs)} minutes, because nobody has
            used this page for a while. Changes that you have not saved would be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="default">Stay signed in</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
