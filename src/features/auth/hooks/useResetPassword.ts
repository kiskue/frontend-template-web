import { noop, useMutation } from '@tanstack/react-query';

import { authService } from '../api/auth.api';
import { endSession } from '../api/auth.queries';

/** Saves a new password. The server then ends every session of the person who got the link. */
export function useResetPassword(leavePage: () => Promise<void>) {
  return useMutation({
    mutationFn: authService.resetPassword,
    // The cache would otherwise keep the password for a few more minutes.
    gcTime: 0,
    onSuccess: async (_result, _reset, _onMutateResult, { client }) => {
      // Somebody else can be signed in here. Without this, a reload would open their pages again.
      await authService.signOut().catch(noop);
      await endSession(client, leavePage);
    },
  });
}
