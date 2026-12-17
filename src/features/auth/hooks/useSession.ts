import { useQuery } from '@tanstack/react-query';

import { sessionQueryOptions } from '../api/auth.queries';

/** Asks who is signed in. The answer is null when nobody is. */
export function useSession() {
  return useQuery(sessionQueryOptions);
}
