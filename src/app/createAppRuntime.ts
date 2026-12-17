import type { RouterHistory } from '@tanstack/react-router';
import { toast } from 'sonner';

import { endSession, refreshSession } from '@/features/auth';
import { getErrorMessage } from '@/lib/api/errors';
import { createQueryClient } from '@/lib/query/query-client';

import { createAppRouter } from './router/router';

/**
 * Creates the long-lived objects and connects them: a page has to react when the server refuses the
 * session, but neither the query client nor the router should know about the other.
 */
export function createAppRuntime(history?: RouterHistory) {
  const queryClient = createQueryClient({
    onUnauthorized: endExpiredSession,
    // Perhaps the person got another role in the meantime. With the new one, the page closes.
    onForbidden: () => void refreshSession(queryClient),
    onBackgroundError: (error) =>
      toast.error('Some data could not be refreshed', {
        // The same id replaces the previous message, so several failures show up once.
        id: 'background-error',
        description: getErrorMessage(error),
      }),
  });
  const router = createAppRouter({ queryClient, history });

  function endExpiredSession() {
    // Loading the page again repeats the check of its route. Public pages have none and stay open.
    void endSession(queryClient, () => router.invalidate());
  }

  return { queryClient, router };
}

export type AppRuntime = ReturnType<typeof createAppRuntime>;
