import { z } from 'zod';

import { USER_ROLES } from '@/lib/permissions';
import { dateTimeSchema } from '@/lib/validation/date-time.schema';

export const USER_STATUSES = ['active', 'invited', 'suspended'] as const;

/** A user as the API returns it. */
export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.enum(USER_ROLES),
  status: z.enum(USER_STATUSES),
  startDate: z.iso.date(),
  accessExpiresOn: z.iso.date().nullable(),
  suspensionReason: z.string().nullable(),
  notes: z.string(),
  createdAt: dateTimeSchema,
  lastActiveAt: dateTimeSchema.nullable(),
});

/** One page of the user list. `totalItems` counts every match, not only this page. */
export const userPageSchema = z.object({
  items: z.array(userSchema),
  totalItems: z.number().int().nonnegative(),
});
