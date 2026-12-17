import { createFileRoute } from '@tanstack/react-router';

import { createPageTitle, NO_INDEX } from '@/app/router/createPageTitle';
import { RouteNotFound } from '@/app/router/RouteNotFound';

/** Catches every unknown address. The URL stays as it is, so that typing mistakes can be fixed. */
export const Route = createFileRoute('/_main/$')({
  head: () => ({ meta: [...createPageTitle('Page not found').meta, NO_INDEX] }),
  component: RouteNotFound,
});
