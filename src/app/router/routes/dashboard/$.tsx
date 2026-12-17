import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { RouteNotFound } from '@/app/router/RouteNotFound';

/** Catches unknown addresses in the dashboard, so that its navigation stays available. */
export const Route = createFileRoute('/dashboard/$')({
  staticData: { breadcrumb: 'Page not found' },
  head: () => createPageTitle('Page not found'),
  component: RouteNotFound,
});
