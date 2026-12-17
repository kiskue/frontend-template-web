import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { getErrorMessage } from '@/lib/api/errors';

import { authService } from '../api/auth.api';
import { endSession } from '../api/auth.queries';

export function useLogout(leavePage: () => Promise<void>) {
  return useMutation({
    mutationFn: authService.signOut,
    onSuccess: (_result, _variables, _onMutateResult, { client }) => endSession(client, leavePage),
    // The cookie is still valid, so the interface must not pretend that the person is signed out.
    onError: (error) =>
      toast.error('You are still signed in', { description: getErrorMessage(error) }),
  });
}
