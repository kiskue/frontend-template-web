import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle, NO_INDEX } from '@/app/router/createPageTitle';
import { RouteNotFound } from '@/app/router/RouteNotFound';

/** An address to send people to, for example from a server that hosts several apps. */
export const Route = createFileRoute('/_main/not-found')({
  head: () => ({ meta: [...createPageTitle('Page not found').meta, NO_INDEX] }),
  component: RouteNotFound,
});
