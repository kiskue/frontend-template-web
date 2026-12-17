import type { QueryClient } from '@tanstack/react-query';
import { redirect } from '@tanstack/react-router';

import { loadSession } from '@/features/auth';

interface VisitorCheck {
  context: { queryClient: QueryClient };
  search: { redirect?: string | undefined };
}

/** Sends people who are signed in already to where they wanted to go. Use it as `beforeLoad`. */
export async function requireVisitor({ context, search }: VisitorCheck): Promise<void> {
  const session = await loadSession(context.queryClient);

  if (session) throw redirect({ href: search.redirect ?? '/dashboard' });
}
