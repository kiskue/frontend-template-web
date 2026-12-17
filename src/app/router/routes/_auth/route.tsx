import { createFileRoute, Outlet } from '@tanstack/react-router';
import { z } from 'zod';

import { AuthLayout } from '@/app/layouts/AuthLayout';
import { NO_INDEX } from '@/app/router/createPageTitle';
import { isInternalPath } from '@/lib/utils/url';

const authSearchSchema = z.object({
  /** Where to go after signing in. Only addresses inside the app, see isInternalPath. */
  redirect: z.string().refine(isInternalPath).optional().catch(undefined),
  /** Why the app has opened the sign-in page. */
  reason: z.enum(['session-expired', 'inactive', 'password-changed']).optional().catch(undefined),
});

export const Route = createFileRoute('/_auth')({
  validateSearch: authSearchSchema,
  head: () => ({ meta: [NO_INDEX] }),
  component: () => (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  ),
});
