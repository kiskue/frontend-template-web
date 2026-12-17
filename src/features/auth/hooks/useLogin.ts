import { useMutation } from '@tanstack/react-query';

import { authService } from '../api/auth.api';
import { startSession } from '../api/auth.queries';

export function useLogin() {
  return useMutation({
    mutationFn: authService.signIn,
    // Here a 401 means "wrong password", not "session expired".
    meta: { isUnauthorizedExpected: true },
    // The cache would otherwise keep the password for a few more minutes.
    gcTime: 0,
    onSuccess: (session, _credentials, _onMutateResult, { client }) =>
      startSession(client, session),
  });
}
