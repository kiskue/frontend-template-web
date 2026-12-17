import { createFileRoute, Outlet, redirect, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { DashboardLayout } from '@/app/layouts/DashboardLayout';
import { NO_INDEX } from '@/app/router/createPageTitle';
import { useCurrentUser } from '@/app/router/useCurrentUser';
import { InactivityGuard, loadSession, useSession } from '@/features/auth';

/**
 * Sends people who are not signed in to the sign-in page. This is navigation, not security: anyone
 * can change code that runs in their browser. The server has to check every single request.
 */
export const Route = createFileRoute('/dashboard')({
  beforeLoad: async ({ cause, context: { queryClient }, location }) => {
    const session = await loadSession(queryClient);

    if (!session) {
      // Whoever is already inside had a session. Everyone else just has to sign in.
      const reason = cause === 'stay' ? 'session-expired' : undefined;
      throw redirect({ to: '/login', search: { redirect: location.href, reason } });
    }

    return { session };
  },
  staticData: { breadcrumb: 'Dashboard' },
  head: () => ({ meta: [NO_INDEX] }),
  component: DashboardLayoutRoute,
});

function DashboardLayoutRoute() {
  const router = useRouter();
  const user = useCurrentUser();
  const { session } = Route.useRouteContext();
  const { data: latestSession } = useSession();
  const hasSessionChanged =
    latestSession?.user.id !== session.user.id || latestSession.user.role !== session.user.role;

  // The session can end in another tab, or someone else can sign in there. An administrator can give
  // this person another role. Then the checks of all open routes have to run again.
  useEffect(() => {
    if (hasSessionChanged) void router.invalidate();
  }, [hasSessionChanged, router]);

  function leaveInactivePage() {
    const { href } = router.latestLocation;

    return router.navigate({ to: '/login', search: { redirect: href, reason: 'inactive' } });
  }

  return (
    <DashboardLayout user={user} onSignedOut={() => router.navigate({ to: '/login' })}>
      <Outlet />
      {session.idleTimeoutMinutes && (
        <InactivityGuard limitMinutes={session.idleTimeoutMinutes} leavePage={leaveInactivePage} />
      )}
    </DashboardLayout>
  );
}
