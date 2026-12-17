import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { requirePermission } from '@/app/router/requirePermission';
import { RouteForbidden } from '@/app/router/RouteForbidden';

/** Groups the pages about users: one rule for all of them, and the list in their breadcrumbs. */
export const Route = createFileRoute('/dashboard/users')({
  beforeLoad: ({ context: { session } }) => requirePermission(session, 'users:manage'),
  staticData: { breadcrumb: 'Users' },
  head: () => createPageTitle('Users'),
  notFoundComponent: RouteForbidden,
});
