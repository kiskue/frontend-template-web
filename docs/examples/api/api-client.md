# The API client

## Problem

`fetch` is small on purpose. It does not treat a 500 as an error, it waits forever, it knows nothing about your types, and it has to be told everything again in every place.

## Incorrect implementation

```ts incorrect
export async function getUsers(role: string) {
  const response = await fetch('https://api.example.com/v1/users?role=' + role);
  const data = (await response.json()) as UserPage;
  return data;
}
```

What goes wrong:

- The address is in the code. The test system needs another build of the code and not another setting.
- `role` is not encoded. A value with `&` changes the request.
- A 404 is treated like a success, and its body like a list of users.
- `as UserPage` is a promise that nobody checks. When the API changes, the page fails somewhere else, with a message that helps nobody.

## Recommended implementation

Features call one client. It knows the address, the time limit and the error format:

```ts
// src/features/users/api/users.api.ts
export function fetchUsers(params: UserListParams, signal?: AbortSignal): Promise<UserPage> {
  return apiClient.get('/users', { params: { ...params }, schema: userPageSchema, signal });
}

export function fetchUser(userId: string, signal?: AbortSignal): Promise<User> {
  return apiClient.get(`/users/${encodeURIComponent(userId)}`, { schema: userSchema, signal });
}
```

The settings come from the environment, and they are checked when the app is built:

```ts
// src/lib/api/client.ts
export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  timeoutMs: env.apiTimeoutMs,
});
```

## Explanation

| What the client does | Why |
| --- | --- |
| checks every answer with a schema | Wrong data stops at the border, with an error that says what is wrong. |
| leaves out empty parameters | `?role=&status=` means something different to many servers. |
| ends a request after 15 seconds | People should not stare at a spinner forever. |
| accepts a `signal` | TanStack Query cancels requests that nobody needs anymore. |
| throws only `ApiError` | One format for every failure: see [Error handling](error-handling.md). |
| reads JSON, text and files | It looks at the content type of the answer. |
| only accepts paths that start with `/` | A feature cannot send data to another server by accident. |

It uses the native `fetch`, so there is no library to keep up to date.

## When to use

For every request to your own API. Each feature has one file for its requests, such as `users.api.ts`. Components and hooks never call the client directly.

## When not to use

- Another API with another address gets a client of its own, created with `createApiClient`.
- Files that belong to the app, such as a JSON file next to a component, are imported and not requested.
- Live updates need a WebSocket or `EventSource`. Write the updates into the query cache with `setQueryData`.

## Working TypeScript example

Uploading a photo. `FormData` is sent as it is, and the browser sets the right content type:

```ts
// src/features/products/api/product-photos.api.ts
import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

/** The default limit is made for small answers. A photo needs longer on a slow connection. */
const UPLOAD_TIMEOUT_MS = 120_000;

const productPhotoSchema = z.object({ id: z.string(), url: z.url() });

export type ProductPhoto = z.infer<typeof productPhotoSchema>;

export function uploadProductPhoto(productId: string, photo: File): Promise<ProductPhoto> {
  const body = new FormData();
  body.append('photo', photo);

  return apiClient.post(`/products/${encodeURIComponent(productId)}/photos`, {
    body,
    schema: productPhotoSchema,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}
```
