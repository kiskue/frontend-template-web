import { getRouteApi } from '@tanstack/react-router';

import { useSession, type Session } from '@/features/auth';

const dashboardRoute = getRouteApi('/dashboard');

/**
 * Returns who is signed in, for pages behind the sign-in. The query knows the latest changes, such as
 * a new name. When the session ends, the one of the route stays until the page has been left.
 */
export function useCurrentUser(): Session['user'] {
  const { session } = dashboardRoute.useRouteContext();
  const { data: latestSession } = useSession();

  return (latestSession ?? session).user;
}
