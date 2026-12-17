# Environment security

## Problem

`.env` looks like a safe place, because it is not in the repository. In a frontend it is not: Vite copies every `VITE_` variable into the JavaScript files, and everyone who opens the page downloads them.

## Incorrect implementation

```sh
# .env
VITE_PAYMENT_SECRET_KEY=...
VITE_DATABASE_PASSWORD=...
```

```ts incorrect
await fetch('https://api.payment-service.example/v1/charges', {
  method: 'POST',
  headers: { Authorization: `Bearer ${import.meta.env.VITE_PAYMENT_SECRET_KEY}` },
  body: JSON.stringify({ amount }),
});
```

Anyone can find the key in the developer tools within a minute. Shorter names, encoding and minifying do not change that.

## Recommended implementation

Use variables only for settings that may be public. A schema says which ones exist, and stops the build when one is wrong:

```ts
// src/lib/env.schema.ts
const envSchema = z.object({
  // ...
  VITE_API_BASE_URL: z
    .string()
    .regex(API_ADDRESS_PATTERN, 'Use a path such as "/api" or a URL that starts with "https://"')
    .default('/api'),
  VITE_API_TIMEOUT_MS: z.coerce.number().int().min(1000).default(15_000),
  VITE_ENABLE_API_MOCKING: z.enum(['true', 'false']).default('false'),
  // ...
});
```

The pattern for the address also refuses `http://`, except for a server on your own computer. Everyone between the browser and the server could read along.

The rest of the app reads `env` from `src/lib/env.ts`, with types and without `import.meta.env`.

## Explanation

| May be public | Has to stay on a server |
| --- | --- |
| the address of the API | passwords and connection strings |
| the name of the app, switches for features | secret keys of payment, email or AI services |
| keys that are made for browsers, limited to your site | anything that gives access without a sign-in |

- **The prefix is a filter.** Vite does not pass on variables without `VITE_`. Use the prefix on purpose, and never to make an error go away.
- **`.env.example` documents, it does not configure.** It lists every variable with a harmless value.
- **Deployments get their values from GitHub**, as described in [CI/CD](../../CI-CD.md#2-add-the-variables). Public settings are variables there, credentials for the deployment are secrets.
- **The values are fixed when the app is built.** A new address needs a new build.

## When to use

For values that differ between your computer, the test system and production.

## When not to use

- A secret. Call the service from your server, as in the example below.
- A value that is the same everywhere. A constant in the code is easier to find.
- A value that should change without a new build, such as a switch for a feature. Let the API deliver it.

## Working TypeScript example

The browser asks our own server to start a payment. The server has the secret key, checks the order and calculates the price. The browser only learns where the customer can pay:

```ts
// src/features/orders/api/checkout.api.ts
import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

const checkoutSchema = z.object({
  paymentUrl: z.url({ protocol: /^https$/, error: 'The payment page has to use HTTPS' }),
});

export type Checkout = z.infer<typeof checkoutSchema>;

/** Sends the order and not the price. A price from the browser could be anything. */
export function startCheckout(orderId: string): Promise<Checkout> {
  return apiClient.post('/checkouts', { body: { orderId }, schema: checkoutSchema });
}
```

To add a public setting, change four files: `src/lib/env.schema.ts` checks it, `src/types/env.d.ts` gives it a type, `.env.example` explains it, and `.github/workflows/ci.yml` passes it from the variables of the repository to the build. Then `pnpm test` names what else has to know about it: the list of defaults in `tests/unit/lib/env.test.ts`, and the quote at the top of this document.
