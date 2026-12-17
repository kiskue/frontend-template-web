import { z } from 'zod';

import { USER_ROLES } from '@/lib/permissions';

export const sessionSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    // The server can introduce a role before this version of the app knows it. Until then, people who
    // have it get the fewest rights.
    role: z.string().pipe(z.enum(USER_ROLES).catch('viewer')),
  }),
  /** After this time without a key press or a click, the session is over. Optional: no limit. */
  idleTimeoutMinutes: z.number().positive().optional(),
});
