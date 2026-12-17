import { http, HttpResponse } from 'msw/http';

import { DEMO_RESET_TOKEN } from '@/constants/demo-accounts';
import type { User } from '@/features/users';
import { toCalendarDate } from '@/lib/utils/formatDate';

import { recordEvent } from '../audit-log';
import { createId } from '../createId';
import type { HandlerOptions } from '../handler.types';
import { problem, unauthorized } from '../problem';
import { getSessionUser, hasAccess, startSession, toSession } from '../session';

interface LoginBody {
  email: string;
  password: string;
  isRemembered: boolean;
}

interface RegistrationBody {
  name: string;
  email: string;
  password: string;
}

export function createAuthHandlers({ baseUrl, database }: HandlerOptions) {
  function findUserByEmail(email: string) {
    return database.read().users.find((user) => user.email === email.toLowerCase());
  }

  /** The log does not get the address that was typed: it can be a password in the wrong field. */
  function refuseSignIn(target: User | undefined, ...answer: Parameters<typeof problem>) {
    recordEvent(database, { action: 'signed_in', target, outcome: 'failed' });

    return problem(...answer);
  }

  return [
    http.get(`${baseUrl}/auth/session`, () => {
      const user = getSessionUser(database);
      const isLong = database.read().session?.isLong ?? false;

      return user ? HttpResponse.json(toSession(user, isLong)) : unauthorized();
    }),

    http.post<never, LoginBody>(`${baseUrl}/auth/login`, async ({ request }) => {
      const { email, isRemembered } = await request.json();
      const user = findUserByEmail(email);

      // Any password is accepted, so that nobody has a reason to type a real one into a demo. Invited
      // people have none yet, so for them every password is wrong.
      if (!user || user.status === 'invited') {
        return refuseSignIn(user, 401, {
          code: 'invalid_credentials',
          detail: 'The email address or the password is wrong.',
        });
      }
      if (user.status === 'suspended') {
        return refuseSignIn(user, 403, {
          code: 'account_suspended',
          detail: 'This account is suspended. Ask an administrator for help.',
        });
      }
      if (!hasAccess(user)) {
        return refuseSignIn(user, 403, {
          code: 'access_ended',
          detail: 'Your access has ended. Ask an administrator for help.',
        });
      }

      recordEvent(database, { action: 'signed_in', actor: user });

      return HttpResponse.json(startSession(database, user, isRemembered));
    }),

    http.post<never, RegistrationBody>(`${baseUrl}/auth/register`, async ({ request }) => {
      const { name, email } = await request.json();

      if (findUserByEmail(email)) {
        return problem(422, {
          code: 'email_taken',
          detail: 'Some values are not valid.',
          errors: { email: ['There is already an account with this email address'] },
        });
      }

      const now = new Date();
      const user: User = {
        id: createId('usr'),
        name,
        email: email.toLowerCase(),
        role: 'viewer',
        status: 'active',
        startDate: toCalendarDate(now),
        accessExpiresOn: null,
        suspensionReason: null,
        notes: '',
        createdAt: now.toISOString(),
        lastActiveAt: now.toISOString(),
      };
      database.write({ users: [...database.read().users, user] });
      recordEvent(database, { action: 'account_created', actor: user });
      recordEvent(database, { action: 'signed_in', actor: user });

      return HttpResponse.json(startSession(database, user, false), { status: 201 });
    }),

    http.post(`${baseUrl}/auth/logout`, () => {
      const user = getSessionUser(database);
      if (user) recordEvent(database, { action: 'signed_out', actor: user });
      database.write({ session: null });

      return new HttpResponse(null, { status: 204 });
    }),

    // The same answer for every address. A real server also has to take the same time for it.
    http.post(`${baseUrl}/auth/forgot-password`, () => new HttpResponse(null, { status: 204 })),

    http.post<never, { token: string }>(`${baseUrl}/auth/reset-password`, async ({ request }) => {
      const { token } = await request.json();
      if (token !== DEMO_RESET_TOKEN) {
        return problem(422, {
          code: 'invalid_reset_token',
          detail: 'This link has expired, or someone has used it before. Ask for a new one.',
        });
      }
      // There is no password to save, because every password works. A real server also knows whose
      // link it is. This one only knows who is signed in.
      recordEvent(database, { action: 'password_changed', actor: getSessionUser(database) });
      database.write({ session: null });

      return new HttpResponse(null, { status: 204 });
    }),
  ];
}
