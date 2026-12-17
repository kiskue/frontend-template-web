import { useMutation } from '@tanstack/react-query';

import { createUser } from '../api/users.api';
import { userKeys } from '../api/users.queries';

export function useCreateUser() {
  return useMutation({
    mutationFn: createUser,
    onSuccess: (user, _newUser, _onMutateResult, { client }) => {
      client.setQueryData(userKeys.detail(user.id), user);
      // The new user can appear on any page of any list, so every list has to ask the server again.
      return client.invalidateQueries({ queryKey: userKeys.lists });
    },
  });
}
