import { noop } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { useCurrentUser } from '@/app/router/useCurrentUser';
import {
  activityQueryOptions,
  DashboardPage,
  dashboardSummaryQueryOptions,
} from '@/features/dashboard';
import { hasPermission } from '@/lib/permissions';

export const Route = createFileRoute('/dashboard/')({
  // Starts both requests right away, but does not wait: the page has placeholders for each part.
  // A failed request shows up in the component that uses the data.
  loader: ({ context: { queryClient, session } }) => {
    void queryClient.query(dashboardSummaryQueryOptions).catch(noop);
    if (hasPermission(session.user.role, 'users:manage')) {
      void queryClient.infiniteQuery(activityQueryOptions).catch(noop);
    }
  },
  head: () => createPageTitle('Dashboard'),
  component: DashboardRoute,
});

function DashboardRoute() {
  const { role } = useCurrentUser();

  return <DashboardPage canManageUsers={hasPermission(role, 'users:manage')} />;
}
