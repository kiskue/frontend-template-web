import { z } from 'zod';

import { emailSchema } from '@/lib/validation/email.schema';

import { arePasswordsEqual, newPasswordFields, PASSWORDS_DIFFER } from './new-password.schema';

export const registrationSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name').max(80, 'Use 80 characters or fewer'),
    email: emailSchema,
    ...newPasswordFields,
  })
  .refine(arePasswordsEqual, PASSWORDS_DIFFER);
