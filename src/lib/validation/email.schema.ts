import { z } from 'zod';

/** An email address typed by a person. Separate messages for a missing and a mistyped address. */
export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter an email address')
  .pipe(z.email('Enter a valid email address, such as name@example.com'));
