# Connecting a backend

The app works with any HTTP API. Until yours is ready, a mock API answers the same requests in the browser.

## Switch from the mock API to yours

1. Create `.env.development.local` in the project folder. Git ignores it.

   ```sh
   VITE_ENABLE_API_MOCKING=false
   VITE_API_BASE_URL=/api
   ```

2. Tell the dev server where `/api` really is, in `vite.config.ts`:

   ```ts unchecked
   server: { proxy: { '/api': 'http://localhost:8080' } },
   ```

3. Restart `pnpm dev`.

With the proxy, the browser sees one origin. Cookies work, and the API needs no CORS settings. Do the same on every server: let the web server or the hosting provider pass `/api` on to the backend, as described in [CI/CD](CI-CD.md#3-create-the-environments). Then dev, staging and production can use the same files with different APIs.

> **Why not `.env.local`?** Vite reads `.env`, `.env.local`, `.env.development` and `.env.development.local` in this order, and the last one wins. A value in `.env.local` would lose against the committed `.env.development`.

Every `VITE_` variable ends up in the public JavaScript files. Never put a secret there. See [Environment security](examples/security/environment-security.md).

### An API on another domain

1. Set `VITE_API_BASE_URL=https://api.example.com/v1`. An address without encryption is refused, except on your own computer.
2. Add `https://api.example.com` to `connect-src` in `config/security-headers.ts`, `vercel.json`, `netlify.toml` and the nginx example in [CI/CD](CI-CD.md#any-web-server). Without it the browser blocks every request. The unit tests notice when the four differ, and the end-to-end tests fail when the address is missing.
3. Let the API allow your origin with CORS, credentials included.
4. Send cookies along in `src/lib/api/client.ts`:

   ```ts unchecked
   export const apiClient = createApiClient({
     baseUrl: env.apiBaseUrl,
     timeoutMs: env.apiTimeoutMs,
     credentials: 'include',
   });
   ```

## What the demo screens ask for

Offer these endpoints and the demo works with your backend. The schemas in `src/features/*/schemas/` describe every field.

| Request | Sends | Expects |
| --- | --- | --- |
| `GET /auth/session` |  | the session, or 401 when nobody is signed in |
| `POST /auth/login` | `email`, `password`, `isRemembered` | the session and a cookie, or 401, 403, 429 |
| `POST /auth/register` | `name`, `email`, `password` | the session and a cookie, or 422 |
| `POST /auth/logout` |  | 204, and the cookie is gone |
| `POST /auth/forgot-password` | `email` | 204, also for an address that nobody knows |
| `POST /auth/reset-password` | `token`, `password` | 204, or 422 when the link is too old or used |
| `GET /users` | `search`, `role`, `status`, `sort`, `order`, `page`, `pageSize` | `items` and `totalItems` |
| `GET /users/{id}` |  | the user, or 404 |
| `POST /users` | the new user | the user with its id, or 422 |
| `PATCH /users/{id}` | the changed fields | the user, or 403, 404, 409, 422 |
| `POST /users/bulk-delete` | `userIds` | 204, or 403, 409. Deletes all of them or none. |
| `GET /audit-log` | `search`, `outcome`, `page`, `pageSize` | `items` and `totalItems`, newest first |
| `GET /dashboard/summary` |  | the counts for cards and charts |
| `GET /dashboard/activity` | `cursor` | `items` and `nextCursor`, which is null at the end |

The endpoints for users, the audit log and the dashboard have two more answers:

- **401** when the session has ended. The app opens the sign-in page and returns to the same place afterwards.
- **403** when the role is not enough. The app asks for the session again, because the role may have changed. [Roles and permissions](PERMISSIONS.md#what-your-server-has-to-do) says what your server has to check.

Send `Cache-Control: no-store` with everything that is about people. Otherwise the browser, a proxy or the hosting provider may keep a copy.

## Other names, other formats

Keep the differences in the schema. The rest of the app never learns that the API uses other names:

```ts
// src/features/suppliers/schemas/supplier.schema.ts
import { z } from 'zod';

/** The API writes snake_case and sends amounts as text. The app uses neither. */
export const supplierSchema = z
  .object({
    supplier_id: z.string(),
    display_name: z.string(),
    open_amount: z.string(),
  })
  .transform((supplier) => ({
    id: supplier.supplier_id,
    name: supplier.display_name,
    openAmount: Number(supplier.open_amount),
  }));

export type Supplier = z.output<typeof supplierSchema>;
```

The app expects two kinds of dates, both in the ISO 8601 format:

| Kind | Schema | Examples |
| --- | --- | --- |
| A moment, such as `createdAt` | `dateTimeSchema` in `src/lib/validation/` | `2026-03-01T09:00:00Z`, `2026-03-01T09:00:00+00:00` |
| A day without a time, such as `startDate` | `z.iso.date()` | `2026-03-01` |

A moment without a time zone is refused, because nobody could tell which one is meant.

### When an answer does not fit

Every answer has to match its schema. If it does not, people read that the server sent something unexpected, and the page shows nothing that could be wrong. While you develop, the console says which request it was, and which field:

```text
The answer to GET /users/usr_0001 does not fit its schema.
ZodError: [
  {
    "expected": "string",
    "code": "invalid_type",
    "path": ["startDate"],
    "message": "Invalid input: expected string, received null"
  }
]
```

Change the schema when the API is right. Do not make a field optional only to silence the message: every page that uses the field would have to guess.

## Errors

The app understands [problem details](https://www.rfc-editor.org/rfc/rfc9457), the standard for errors in HTTP APIs:

```json
{
  "status": 422,
  "code": "email_taken",
  "detail": "Some values are not valid.",
  "errors": { "email": ["Another user already has this email address"] }
}
```

`detail` is shown to people, and `errors` puts messages next to the fields of a form. If your API uses another format, change `createHttpError()` in `src/lib/api/errors.ts`. It is the only function that reads error answers. More: [Error handling](examples/api/error-handling.md).

## Signing in

`src/features/auth/types/auth.types.ts` defines the interface `AuthService`. The rest of the app only knows this interface, so every system below can stand behind it.

**Session cookies, recommended.** Nothing to change. The server sets a cookie with `HttpOnly`, `Secure` and `SameSite=Lax`. Scripts cannot read it, so even code that someone has injected cannot steal the session. The answer says who is signed in:

```json
{
  "user": {
    "id": "usr_super_admin",
    "name": "Dana Whitfield",
    "email": "superadmin@example.com",
    "role": "super_admin"
  },
  "idleTimeoutMinutes": 15
}
```

- `role` is `super_admin`, `admin`, `editor` or `viewer`. A role that the app does not know counts as `viewer`.
- `idleTimeoutMinutes` is optional. After this time without a key press or a click, the app signs the person out. A warning appears two minutes before. Leave it out for people who may stay signed in.

The server still needs limits of its own. A closed app cannot sign anyone out, and neither can the public pages. End a session that nobody uses, and every session after some hours, at least for admins. While the dashboard is open, it asks for new figures once a minute. These requests look like a person who is working, so the second limit matters.

**A CSRF token.** If your server asks for one, add it to every request with `getHeaders`:

```ts unchecked
export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  timeoutMs: env.apiTimeoutMs,
  getHeaders: () => ({ 'X-CSRF-Token': readCsrfToken() }),
});
```

**An identity provider** such as Auth0, Entra ID or Keycloak. Implement `AuthService` with its SDK in `src/features/auth/api/auth.api.ts`. A small backend that keeps the tokens of the provider and gives the browser a cookie is the safest way. The provider then also does most of what the next section asks for.

**Access tokens.** If your API expects an `Authorization` header, keep the token in memory, and never in `localStorage`. [Authentication boundaries](examples/security/authentication-boundaries.md) contains a complete implementation that also renews the token.

### What the server has to do

The app can make a good sign-in pleasant. Only the server can make it secure:

- **Give no hints.** The answer to a wrong password is the same as to an unknown address, and takes the same time. Say "suspended" only to people who have entered the right password.
- **Slow down guessing.** Limit the attempts for each account and for each address on the network, and answer 429. The app shows the text in `detail`.
- **Check passwords again.** The app asks for at least 15 characters, the length that NIST recommends for a password without a second factor. The server should also refuse passwords from known leaks, and store only a slow hash, for example with Argon2id.
- **Ask for a second factor**, at least from admins. The template has no page for it, because it depends on your system. Let `signIn` answer with the next step in place of the session, for example `{ "nextStep": "second-factor" }`, and let `LoginForm` open a page that asks for the code.
- **Keep the registration quiet as well.** The mock API says when an address already has an account. A server on the internet should always answer the same and send an email. In a tool for your own team, nobody should sign up alone: delete `src/app/router/routes/_auth/register.tsx` and the links to it.

A link to choose a new password has this form:

```text
https://app.example.com/reset-password#<token>
```

The part behind `#` never leaves the browser, so the token is in no log. It has to be random, work once and end soon, for example after an hour. Use only letters, digits, `-` and `_`, because a browser may encode other characters. Afterwards, end all sessions of the person. The app does not sign them in, so they try the new password at once.

## Audit log

The log answers one question: who did what, when, and with which result? Super admins read it at `/dashboard/audit-log`. An entry looks like this:

```json
{
  "id": "log_0042",
  "occurredAt": "2026-03-01T09:00:00Z",
  "actor": { "id": "usr_super_admin", "name": "Dana Whitfield" },
  "action": "role_changed",
  "target": { "id": "usr_0001", "name": "Priya Nair" },
  "outcome": "success",
  "changes": [{ "field": "role", "from": "editor", "to": "admin" }],
  "ipAddress": "192.0.2.10"
}
```

- `outcome` is `success`, `denied` (without the permission) or `failed` (everything else, such as a wrong password).
- `actor` is null when nobody was signed in. `target` is null when the action was about nobody else.
- `action` can be any text. The app has sentences for its own actions in `src/features/audit-log/utils/describeAuditEntry.ts`, and shows the others as they are.

| Record | Never record |
| --- | --- |
| every sign-in, also the failed ones, and every sign-out | passwords, tokens and cookies |
| new, changed, suspended and deleted accounts | what was typed into the email field of a failed sign-in. It can be a password. |
| every change of a role, a status, an end date or an email address, with both values | the values of other fields, such as notes |
| what was refused | more about a person than you need to investigate |

**Only the server writes entries.** An entry that comes from a browser proves nothing. Offer no way to change or delete one, not even to super admins, and store the log where the administrators of the app cannot reach it. Decide how long you keep it: long enough to look into an incident, and no longer than your privacy rules allow.

Add actions of your own features as well, such as an export of customer data.

## GraphQL

A GraphQL request is a POST request, so the client, the error handling and the cache stay the same. Only one thing is different: GraphQL reports errors in the body of a successful answer. This file turns them into an `ApiError`:

```ts
// src/lib/api/graphql.ts
import { z } from 'zod';

import { apiClient } from './client';
import { createHttpError } from './errors';

interface GraphqlRequest<TResult> {
  query: string;
  variables?: Record<string, unknown>;
  /** Describes the `data` part of the answer. */
  schema: z.ZodType<TResult>;
  signal?: AbortSignal;
}

const failedAnswerSchema = z.object({
  errors: z.array(
    z.object({
      message: z.string(),
      extensions: z.object({ code: z.string() }).optional(),
    }),
  ),
});

/** The codes are a convention of Apollo Server. Most servers follow it. */
const STATUS_BY_CODE: Record<string, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  BAD_USER_INPUT: 422,
};

export async function requestGraphql<TResult>({
  query,
  variables,
  schema,
  signal,
}: GraphqlRequest<TResult>): Promise<TResult> {
  const answer = await apiClient.post('/graphql', {
    body: { query, variables },
    schema: z.union([failedAnswerSchema, z.object({ data: schema })]),
    signal,
  });

  if ('errors' in answer) {
    const code = answer.errors[0]?.extensions?.code ?? 'UNKNOWN';
    throw createHttpError(STATUS_BY_CODE[code] ?? 500, {
      detail: answer.errors[0]?.message,
      code,
    });
  }

  return answer.data;
}
```

Features use it in place of `apiClient`, and everything above them stays the same:

```ts
// src/features/orders/api/orders.api.ts
import { z } from 'zod';

import { requestGraphql } from '@/lib/api/graphql';

const openOrdersSchema = z.object({
  orders: z.array(z.object({ id: z.string(), total: z.number() })),
});

const OPEN_ORDERS_QUERY = `
  query OpenOrders($limit: Int!) {
    orders(status: OPEN, limit: $limit) {
      id
      total
    }
  }
`;

export async function fetchOpenOrders(limit: number, signal?: AbortSignal) {
  const { orders } = await requestGraphql({
    query: OPEN_ORDERS_QUERY,
    variables: { limit },
    schema: openOrdersSchema,
    signal,
  });

  return orders;
}
```

Add a GraphQL client library only when you need its normalized cache. TanStack Query already covers loading, refreshing and retrying.

## More than one API

Create a second client next to the first one:

```ts unchecked
export const billingClient = createApiClient({ baseUrl: env.billingApiUrl, timeoutMs: 30_000 });
```

Add the new variable to `src/lib/env.schema.ts`, `src/types/env.d.ts`, `.env.example` and the build in `.github/workflows/ci.yml`. Its address also belongs in `connect-src`, see [An API on another domain](#an-api-on-another-domain).

## Keep the mock API

Even with a real backend it stays useful: for tests, for work without a connection, and for screens whose endpoint does not exist yet. Change the handler in `src/mocks/handlers/` together with the backend. A production build contains none of it, because `src/main.tsx` only loads it when `VITE_ENABLE_API_MOCKING` is `true`.

MSW, the library behind it, needs the storage of the browser. In a browser that blocks cookies, the mock API cannot start, and the app shows an error page. With a real API, the app works there as well.

## More

- [Roles and permissions](PERMISSIONS.md)
- [The API client](examples/api/api-client.md)
- [Error handling](examples/api/error-handling.md)
- [Mutations](examples/api/mutations.md)
