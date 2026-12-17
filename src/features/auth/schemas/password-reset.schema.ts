import { z } from 'zod';

import { emailSchema } from '@/lib/validation/email.schema';

import { arePasswordsEqual, newPasswordFields, PASSWORDS_DIFFER } from './new-password.schema';

/** The form that asks for the link. */
export const forgotPasswordSchema = z.object({ email: emailSchema });

/** The form that the link leads to. */
export const resetPasswordSchema = z
  .object(newPasswordFields)
  .refine(arePasswordsEqual, PASSWORDS_DIFFER);
