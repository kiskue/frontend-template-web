import type { QueryClient } from '@tanstack/react-query';
import { createRouter, type RouterHistory } from '@tanstack/react-router';

import { reportError } from '@/lib/report-error';

import { RouteError } from './RouteError';
import { RouteNotFound } from './RouteNotFound';
import { RoutePending } from './RoutePending';
import { routeTree } from './routeTree.gen';

interface AppRouterOptions {
  queryClient: QueryClient;
  /** Tests pass a memory history. The browser's own one is the default. */
  history?: RouterHistory;
}

export function createAppRouter({ queryClient, history }: AppRouterOptions) {
  return createRouter({
    routeTree,
    history,
    context: { queryClient },
    // Loads code and data when someone points at a link, before the click.
    defaultPreload: 'intent',
    // TanStack Query decides how long data stays fresh, so the router must not cache it as well.
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: RouteNotFound,
    defaultOnCatch: (error, errorInfo) => reportError(error, errorInfo.componentStack),
    defaultPendingComponent: RoutePending,
    defaultPendingMs: 300,
    // Without this, a page that is ready would wait until the message has been there for half a second.
    defaultPendingMinMs: 0,
    scrollRestoration: true,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
