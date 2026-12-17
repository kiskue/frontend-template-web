import { z } from 'zod';

/** Enough for a password that is the only proof of who someone is (NIST SP 800-63B, revision 4). */
export const MIN_PASSWORD_LENGTH = 15;

/** The fields of every form in which someone chooses a password. */
export const newPasswordFields = {
  // Length protects better than rules about symbols, and is easier to satisfy.
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`)
    .max(128, 'Use 128 characters or fewer'),
  passwordConfirmation: z.string().min(1, 'Enter the password again'),
};

const newPasswordSchema = z.object(newPasswordFields);

export function arePasswordsEqual({
  password,
  passwordConfirmation,
}: z.infer<typeof newPasswordSchema>): boolean {
  return password === passwordConfirmation;
}

export const PASSWORDS_DIFFER = {
  path: ['passwordConfirmation'],
  error: 'The passwords do not match',
  // Without this, Zod would compare the passwords only after every other field is valid.
  when: ({ value }: { value: unknown }) => newPasswordSchema.safeParse(value).success,
};
