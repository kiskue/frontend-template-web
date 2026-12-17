import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, HeadContent, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';

import { useFocusAfterNavigation } from '@/app/router/useFocusAfterNavigation';
import { Toaster } from '@/components/feedback/Toaster';
import { SkipLink } from '@/components/shared/SkipLink';
import { useResolvedTheme } from '@/hooks/useResolvedTheme';
import { env } from '@/lib/env';

interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({ meta: [{ title: env.appName }] }),
  component: RootRoute,
});

function RootRoute() {
  const resolvedTheme = useResolvedTheme();
  useFocusAfterNavigation();

  return (
    <>
      <HeadContent />
      <SkipLink />
      <Outlet />
      <Toaster theme={resolvedTheme} />
      {/* Renders nothing, and adds nothing to the bundle, outside of development. */}
      <TanStackRouterDevtools
        position="bottom-right"
        // Makes room for the button of the query devtools, and for the navigation below on a phone.
        toggleButtonProps={{ style: { margin: '0 3.5rem var(--bottom-inset) 0' } }}
      />
    </>
  );
}
