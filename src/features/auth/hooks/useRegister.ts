import { useMutation } from '@tanstack/react-query';

import { authService } from '../api/auth.api';
import { startSession } from '../api/auth.queries';

/** Creates an account and signs in with it. */
export function useRegister() {
  return useMutation({
    mutationFn: authService.register,
    // The cache would otherwise keep the password for a few more minutes.
    gcTime: 0,
    onSuccess: (session, _account, _onMutateResult, { client }) => startSession(client, session),
  });
}
