# Authentication boundaries

## Problem

A frontend has to know who is signed in, to greet them and to show the right pages. It must not decide what they are allowed to do, because everyone can change the code in their own browser.

## Incorrect implementation

```tsx incorrect
async function signIn(email: string, password: string) {
  const response = await fetch('/api/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const { token, role } = await response.json();
  console.log('Signed in with', token);
  localStorage.setItem('token', token);
  localStorage.setItem('role', role);
}

function DeleteButton() {
  // "Security"
  if (localStorage.getItem('role') !== 'admin') return null;
  return <button onClick={deleteEverything}>Delete</button>;
}
```

What goes wrong:

- Every script on the page can read the token and send it away, including one from a manipulated package.
- The token also ends up in the console, and in every service that records it.
- `localStorage.setItem('role', 'admin')` makes anyone an administrator, if the server trusts the button.
- Every place that needs the token knows how the sign-in works.

## Recommended implementation

The app knows one interface. No token of a session is in sight:

```ts
// src/features/auth/types/auth.types.ts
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
```

A route asks for the session before it opens. This is a service for people and not a lock:

```tsx
// src/app/router/routes/dashboard/route.tsx
  beforeLoad: async ({ cause, context: { queryClient }, location }) => {
    const session = await loadSession(queryClient);

    if (!session) {
      // Whoever is already inside had a session. Everyone else just has to sign in.
      const reason = cause === 'stay' ? 'session-expired' : undefined;
      throw redirect({ to: '/login', search: { redirect: location.href, reason } });
    }

    return { session };
  },
```

The same route repeats this check when the session ends or changes while a page is open, in this tab or in another one.

A page for a few people also asks for a permission:

```tsx
// src/app/router/routes/dashboard/audit-log.tsx
  beforeLoad: ({ context: { session } }) => requirePermission(session, 'audit-log:view'),
  // ...
  notFoundComponent: RouteForbidden,
```

## Explanation

| Question | Who answers it |
| --- | --- |
| Who is this? | the server, from the session cookie |
| May they do this? | the server, on every request |
| What should the page look like? | the app, with the session that the server has sent |
| What happens after a 401? | `createAppRuntime` ends the session, and the route repeats the check above |
| What happens after a 403? | `createAppRuntime` asks for the session again, in case the role has changed |

- **The cookie is `HttpOnly`.** No script can read it, so none can steal it. The browser adds it to each request on its own.
- **The session is server state.** It lives in the query cache and is never saved on the device.
- **Signing out empties the cache**, so the next person on this device sees nothing of the last one.
- **Hide what someone cannot use, and expect the 403 anyway.** Permissions can change while a page is open. With the new role, the buttons disappear, and a page that is now off limits closes.

## When to use

Use the interface whenever the app deals with signing in. If the system changes, only `src/features/auth/api/auth.api.ts` has to change.

## When not to use

- Do not build your own cryptography, password rules on the client or "encrypted" storage for tokens. The key would be in the same browser.
- Do not rely on the permissions in the app. `src/lib/permissions.ts` repeats the rules of the server, so that nobody sees a button that leads to an error. It protects nothing. See [Roles and permissions](../../PERMISSIONS.md).

## Working TypeScript example

Some servers do not use a session cookie. They expect a short-lived access token in each request, and give out new ones for a refresh token in an `HttpOnly` cookie. The interface stays the same, and so does the rest of the app.

The token stays in memory. One file holds it, and renews it shortly before it ends:

```ts
// src/lib/api/access-token.ts
interface AccessToken {
  value: string;
  /** When the server stops accepting it, as an ISO timestamp. */
  expiresAt: string;
  /** Gets the next token and hands it to setAccessToken. */
  renew: () => Promise<unknown>;
}

const RENEW_EARLY_MS = 30_000;

// Never saved anywhere. After a reload, the refresh cookie brings a new token.
let accessToken: AccessToken | null = null;
let renewal: Promise<unknown> | null = null;

export function setAccessToken(nextToken: AccessToken | null): void {
  accessToken = nextToken;
}

function isEndingSoon({ expiresAt }: AccessToken): boolean {
  return new Date(expiresAt).getTime() - Date.now() < RENEW_EARLY_MS;
}

/** Use this for `getHeaders` in src/lib/api/client.ts. */
export async function getAuthorizationHeader(): Promise<Record<string, string>> {
  if (accessToken && isEndingSoon(accessToken)) {
    // Several requests can start at the same time. They all wait for one renewal.
    renewal ??= accessToken.renew().finally(() => {
      renewal = null;
    });
    await renewal;
  }

  return accessToken ? { Authorization: `Bearer ${accessToken.value}` } : {};
}
```

The service implements the interface. Its requests use a client without the header, because they are the way to get a token:

```ts
// src/features/auth/api/token-auth.api.ts
import { z } from 'zod';

import { setAccessToken } from '@/lib/api/access-token';
import { createApiClient, noContent } from '@/lib/api/client';
import { hasStatus } from '@/lib/api/errors';
import type { ApiPath } from '@/lib/api/types';
import { env } from '@/lib/env';
import { dateTimeSchema } from '@/lib/validation/date-time.schema';

import { sessionSchema } from '../schemas/session.schema';
import type { AuthService, Session } from '../types/auth.types';

const authClient = createApiClient({ baseUrl: env.apiBaseUrl, timeoutMs: env.apiTimeoutMs });

const tokenAnswerSchema = z.object({
  accessToken: z.string(),
  accessTokenExpiresAt: dateTimeSchema,
  session: sessionSchema,
});

async function requestSession(path: ApiPath, body?: unknown, signal?: AbortSignal) {
  const answer = await authClient.post(path, { body, schema: tokenAnswerSchema, signal });
  setAccessToken({
    value: answer.accessToken,
    expiresAt: answer.accessTokenExpiresAt,
    renew: () => requestSession('/auth/refresh'),
  });

  return answer.session;
}

export const tokenAuthService: AuthService = {
  async getSession(signal): Promise<Session | null> {
    try {
      return await requestSession('/auth/refresh', undefined, signal);
    } catch (error) {
      if (hasStatus(error, 401)) return null;
      throw error;
    }
  },
  signIn: (credentials) => requestSession('/auth/login', credentials),
  register: (account) => requestSession('/auth/register', account),
  async signOut() {
    try {
      await authClient.post('/auth/logout', { schema: noContent });
    } catch (error) {
      // The server had already ended the session, so there is nothing left to do.
      if (!hasStatus(error, 401)) throw error;
    }
    setAccessToken(null);
  },
  requestPasswordReset: (email) =>
    authClient.post('/auth/forgot-password', { body: { email }, schema: noContent }),
  resetPassword: (reset) =>
    authClient.post('/auth/reset-password', { body: reset, schema: noContent }),
};
```

Two lines connect it. Export this service as `authService` from `src/features/auth/api/auth.api.ts`, and pass the header to the client:

```ts unchecked
export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  timeoutMs: env.apiTimeoutMs,
  getHeaders: getAuthorizationHeader,
});
```

When the refresh token has ended as well, the renewal fails with 401. The app then opens the sign-in page, exactly as it does with a session cookie.
