import { z } from 'zod';

import { USER_ROLES } from '@/lib/permissions';
import { dateTimeSchema } from '@/lib/validation/date-time.schema';

const countSchema = z.number().int().nonnegative();

export const dashboardSummarySchema = z.object({
  userCounts: z.object({
    total: countSchema,
    active: countSchema,
    invited: countSchema,
    suspended: countSchema,
  }),
  signupsByWeek: z.array(z.object({ weekStart: z.iso.date(), count: countSchema })),
  usersByRole: z.array(z.object({ role: z.enum(USER_ROLES), count: countSchema })),
});

const ACTIVITY_ACTIONS = [
  'user_added',
  'user_updated',
  'user_suspended',
  'user_deleted',
  'role_changed',
] as const;

const activitySchema = z.object({
  id: z.string(),
  action: z.enum(ACTIVITY_ACTIONS),
  actorName: z.string(),
  userName: z.string(),
  occurredAt: dateTimeSchema,
});

/** One part of a long list. `nextCursor` points to the part after it and is null at the end. */
export const activityPageSchema = z.object({
  items: z.array(activitySchema),
  nextCursor: z.string().nullable(),
});
