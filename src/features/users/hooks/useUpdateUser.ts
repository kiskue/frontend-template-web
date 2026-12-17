import { useMutation } from '@tanstack/react-query';

import { updateSessionUser } from '@/features/auth';

import { updateUser } from '../api/users.api';
import { refreshAfterRefusal, userKeys } from '../api/users.queries';
import type { UserChanges } from '../types/user.types';

/** Saves a form. It waits for the server, because the server can reject what someone typed. */
export function useUpdateUser(userId: string) {
  return useMutation({
    mutationFn: (changes: UserChanges) => updateUser(userId, changes),
    onSuccess: (user, _changes, _onMutateResult, { client }) => {
      client.setQueryData(userKeys.detail(userId), user);
      updateSessionUser(client, user);

      return client.invalidateQueries({ queryKey: userKeys.lists });
    },
    onError: (error, _changes, _onMutateResult, { client }) => refreshAfterRefusal(client, error),
  });
}
