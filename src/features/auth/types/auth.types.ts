import type { z } from 'zod';

import type { loginSchema } from '../schemas/login.schema';
import type { forgotPasswordSchema, resetPasswordSchema } from '../schemas/password-reset.schema';
import type { registrationSchema } from '../schemas/registration.schema';
import type { sessionSchema } from '../schemas/session.schema';

export type Session = z.infer<typeof sessionSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type RegistrationValues = z.infer<typeof registrationSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

/** What the server needs to create an account. The other form fields only guide the person. */
export type NewAccount = Pick<RegistrationValues, 'name' | 'email' | 'password'>;

/** A new password, with the token from the link that proves who may choose it. */
export type PasswordReset = Pick<ResetPasswordValues, 'password'> & { token: string };

/**
 * Everything the app needs from an authentication system. Implement this interface to connect a
 * different one, such as the SDK of an identity provider. See docs/API-INTEGRATION.md.
 *
 * No method returns a token on purpose. The session belongs in an HttpOnly cookie, where scripts
 * cannot read it.
 */
export interface AuthService {
  /** Resolves to null when nobody is signed in. */
  getSession: (signal?: AbortSignal) => Promise<Session | null>;
  signIn: (credentials: LoginValues) => Promise<Session>;
  register: (account: NewAccount) => Promise<Session>;
  signOut: () => Promise<void>;
  /** Sends a link to /reset-password#<token>. Resolves for unknown addresses as well. */
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (reset: PasswordReset) => Promise<void>;
}
