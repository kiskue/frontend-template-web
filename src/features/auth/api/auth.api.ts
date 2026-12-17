import { apiClient, noContent } from '@/lib/api/client';
import { hasStatus } from '@/lib/api/errors';

import { sessionSchema } from '../schemas/session.schema';
import type { AuthService } from '../types/auth.types';

/** Talks to a server that keeps the session in a cookie. */
export const authService: AuthService = {
  async getSession(signal) {
    try {
      return await apiClient.get('/auth/session', { schema: sessionSchema, signal });
    } catch (error) {
      // For this endpoint a 401 is an answer, not a failure: nobody is signed in.
      if (hasStatus(error, 401)) return null;
      throw error;
    }
  },
  signIn: (credentials) =>
    apiClient.post('/auth/login', { body: credentials, schema: sessionSchema }),
  register: (account) => apiClient.post('/auth/register', { body: account, schema: sessionSchema }),
  async signOut() {
    try {
      await apiClient.post('/auth/logout', { schema: noContent });
    } catch (error) {
      // The server had already ended the session, so there is nothing left to do.
      if (!hasStatus(error, 401)) throw error;
    }
  },
  requestPasswordReset: (email) =>
    apiClient.post('/auth/forgot-password', { body: { email }, schema: noContent }),
  resetPassword: (reset) =>
    apiClient.post('/auth/reset-password', { body: reset, schema: noContent }),
};
