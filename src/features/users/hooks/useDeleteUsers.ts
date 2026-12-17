import { useMutation } from '@tanstack/react-query';

import { deleteUsers } from '../api/users.api';
import { refreshAfterRefusal, userKeys } from '../api/users.queries';

export function useDeleteUsers() {
  return useMutation({
    mutationFn: deleteUsers,
    onSuccess: (_result, userIds, _onMutateResult, { client }) => {
      for (const userId of userIds) {
        // Only marks the user as outdated. Fetching it again would answer 404 while its page is open.
        void client.invalidateQueries({ queryKey: userKeys.detail(userId), refetchType: 'none' });
      }

      return client.invalidateQueries({ queryKey: userKeys.lists });
    },
    onError: (error, _userIds, _onMutateResult, { client }) => refreshAfterRefusal(client, error),
  });
}
