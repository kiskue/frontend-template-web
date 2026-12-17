import { z } from 'zod';

import { USER_ROLES } from '@/lib/permissions';
import { emailSchema } from '@/lib/validation/email.schema';

import { USER_STATUSES } from './user.schema';

/** The fields that both forms have. */
const userDetailsFields = {
  name: z.string().trim().min(1, 'Enter a name').max(80, 'Use 80 characters or fewer'),
  email: emailSchema,
  role: z.enum(USER_ROLES, 'Choose a role'),
  startDate: z.iso.date('Choose a start date'),
  // An empty date input holds an empty string. The API expects null.
  accessExpiresOn: z
    .union([z.literal(''), z.iso.date('Choose a valid date')])
    .transform((date) => date || null),
  notes: z.string().trim().max(500, 'Use 500 characters or fewer'),
};

const accessPeriodSchema = z.object({
  startDate: z.iso.date(),
  accessExpiresOn: z.iso.date().nullable(),
});

/** Calendar dates in ISO format sort like text, so they can be compared without parsing. */
function checkAccessPeriod(
  { startDate, accessExpiresOn }: z.infer<typeof accessPeriodSchema>,
  context: z.RefinementCtx,
) {
  if (accessExpiresOn !== null && accessExpiresOn <= startDate) {
    context.addIssue({
      code: 'custom',
      path: ['accessExpiresOn'],
      message: 'Choose a day after the start date',
    });
  }
}

/**
 * Zod skips rules about several fields until every single field is valid. With this condition they
 * run as soon as the fields they need are valid, so people see all problems at once.
 */
const whenDatesAreValid = {
  when: ({ value }: { value: unknown }) => accessPeriodSchema.safeParse(value).success,
};

export const createUserSchema = z
  .object({ ...userDetailsFields, isInvitationSent: z.boolean() })
  .superRefine(checkAccessPeriod, whenDatesAreValid);

const suspensionReasonSchema = z
  .string()
  .min(1, 'Say why this user is suspended')
  .max(200, 'Use 200 characters or fewer');

/**
 * The form shows the reason only for suspended users. Nobody could find or correct a mistake in a
 * hidden field, so its rules must not apply then.
 */
function checkSuspensionReason(
  { status, suspensionReason }: { status: string; suspensionReason: string },
  context: z.RefinementCtx,
) {
  if (status !== 'suspended') return;

  suspensionReasonSchema
    .safeParse(suspensionReason)
    .error?.issues.forEach(({ message }) =>
      context.addIssue({ code: 'custom', path: ['suspensionReason'], message }),
    );
}

export const updateUserSchema = z
  .object({
    ...userDetailsFields,
    status: z.enum(USER_STATUSES),
    suspensionReason: z.string().trim(),
  })
  .superRefine(checkAccessPeriod, whenDatesAreValid)
  .superRefine(checkSuspensionReason, { when: () => true })
  // The reason belongs to a suspension. It must not stay behind when the user is active again.
  .transform((user) => ({
    ...user,
    suspensionReason: user.status === 'suspended' ? user.suspensionReason : null,
  }));
