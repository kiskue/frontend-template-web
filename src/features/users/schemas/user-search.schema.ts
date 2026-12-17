import { z } from 'zod';

import { USER_ROLES } from '@/lib/permissions';

import { USER_STATUSES } from './user.schema';

export const USER_SORT_FIELDS = [
  'name',
  'role',
  'status',
  'accessExpiresOn',
  'lastActiveAt',
  'createdAt',
] as const;

/**
 * The part of the user list that lives in the URL. Anyone can edit a URL, so every value falls back
 * to its default when it is not valid.
 */
export const userSearchSchema = z.object({
  // The router reads "?search=1234" as a number. Here, everything is text.
  search: z.coerce.string<string>().trim().default('').catch(''),
  role: z.enum(USER_ROLES).optional().catch(undefined),
  status: z.enum(USER_STATUSES).optional().catch(undefined),
  sort: z.enum(USER_SORT_FIELDS).default('createdAt').catch('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc').catch('desc'),
  page: z.number().int().min(1).default(1).catch(1),
});
