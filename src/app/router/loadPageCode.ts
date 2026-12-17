import { noop } from '@tanstack/react-query';

import type { createAppRouter } from './router';

/**
 * Loads the code of the page in the address bar. The router itself asks for it only after the server
 * has said who is signed in, and on a slow connection people would wait for one after the other.
 */
export function loadPageCode(router: ReturnType<typeof createAppRouter>): void {
  const { pathname, search } = router.latestLocation;

  for (const { routeId } of router.matchRoutes(pathname, search)) {
    // When this fails, the router tries again and shows the error.
    router.loadRouteChunk(router.routesById[routeId])?.catch(noop);
  }
}
