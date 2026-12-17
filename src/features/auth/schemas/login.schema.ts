import { z } from 'zod';

import { emailSchema } from '@/lib/validation/email.schema';

export const loginSchema = z.object({
  email: emailSchema,
  // No length rule here: it would only tell people about a rule that their old password may predate.
  password: z.string().min(1, 'Enter your password'),
  isRemembered: z.boolean(),
});
