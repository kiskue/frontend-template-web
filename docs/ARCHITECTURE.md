# Architecture

This is a frontend and nothing else. It talks to any HTTP API, and a mock API takes that place until there is a real one.

Two ideas shape the code:

1. **Features own their code.** Everything about users is in `src/features/users`. You can read, change or delete a feature without searching the rest of the app.
2. **Imports only point down.** Code in a lower layer does not know the layers above it, so it can be used anywhere and a change stays local.

## Layers

```text
app          routes, layouts, providers: puts the parts together
features     what the product does: audit-log, auth, dashboard, home, settings, users
components   interface parts without business knowledge
stores       interface state that several pages share
hooks        shared React logic
lib          API client, query client, formatting: knows nothing about React screens
```

| Folder                     | May import from                                     |
| -------------------------- | --------------------------------------------------- |
| `src/app`                  | everything below                                    |
| `src/features`             | components, stores, hooks, lib, and other features* |
| `src/components`           | hooks, lib                                          |
| `src/stores`, `src/hooks`  | each other, lib                                     |
| `src/lib`, `src/constants` | each other                                          |
| `src/mocks`                | lib, and only types from the rest                   |

\* Only through the `index.ts` of the other feature, and never in both directions.

ESLint checks all of this (`layers` in `eslint.config.js`). A wrong import fails with a message that names the reason, and `import-x/no-cycle` finds circular imports.

Shared components receive everything through props. They do not even read a store. That is why `src/app/layouts/ConnectedThemeMenu.tsx` exists: it connects the theme store to a `ThemeMenu` that knows nothing about it.

## Folders

```text
src/
  app/
    config/           entries of the main navigation, description of the app
    layouts/          MainLayout (public), AuthLayout (sign-in), DashboardLayout (everything else)
    providers/        query client, theme, tooltips
    router/           router, checks before a page opens, error pages, breadcrumbs
      routes/         one file per address
  features/<name>/
    api/              requests (*.api.ts) and their cache settings (*.queries.ts)
    components/       pages, forms and other parts that only this feature uses
    hooks/            mutations and other logic with state
    schemas/          Zod schemas: the source of every type
    types/            types derived from the schemas
    utils/            small functions without React
    index.ts          the only file that others may import
  components/
    ui/               shadcn/ui building blocks: Button, Dialog, Select...
    shared/           parts of a page: PageHeader, ConfirmDialog, ResponsiveSidebar...
    forms/            fields that are connected to React Hook Form
    feedback/         loading, error, empty states, alerts, toasts
    data-display/     table parts, description lists, relative time
  hooks/  stores/  constants/  types/  styles/
  lib/
    api/              client, errors, types
    query/            query client and key factory
    forms/  utils/  validation/
  mocks/              the mock API: sample data, database, handlers
tests/
  unit/  components/  integration/  e2e/  support/
```

A folder appears when its first file does. There are no empty folders that wait for a purpose.

## From the server to the screen

Opening `/dashboard/users?role=admin` goes through these steps:

1. `src/main.tsx` starts the app. `loadPageCode()` begins to load the code of this page, because the next steps take a while.
2. `src/app/router/routes/dashboard/route.tsx` asks `loadSession()` who is signed in. Without a session it redirects to `/login`.
3. `src/app/router/routes/dashboard/users/route.tsx` asks for the permission to manage users. Without it, the page says so, and asks the server for nothing.
4. `src/app/router/routes/dashboard/users/index.tsx` validates the search parameters with `userSearchSchema` and starts the request. It does not wait for the code of the page.
5. `usersQueryOptions()` defines the cache key and calls `fetchUsers()`.
6. `fetchUsers()` calls `apiClient.get()`, which adds the base URL, a time limit and the cancel signal.
7. The answer goes through `userPageSchema`. What does not match becomes an `ApiError` and never reaches a component.
8. `UsersPage` reads the cache with `useQuery()` and renders.

Every step only calls the layer below it. The page does not know its own address: the route passes the search parameters in and gets the changes back. `src/app/router/useListPage.ts` does this for every page with a list.

## How the parts are connected

`createAppRuntime()` creates the query client and the router, and connects them: when a request answers 401, the router loads the page again and the cache is emptied. Everything below `/dashboard` then leads to the sign-in page, because its route finds no session, and public pages stay open. After a 403, the session is loaded again, because the person may have another role by now. Neither of the two objects knows the other. Tests call the same function with their own browser history.

There are three providers: query client, theme and tooltips. Everything else is imported where it is needed. A new provider needs a reason that a store or a prop cannot cover.

## Routes

Files in `src/app/router/routes/` define the addresses. A name that starts with `_` adds a layout and not a part of the address.

| Address | File | Layout | Notes |
| --- | --- | --- | --- |
| `/` | `_main/index.tsx` | MainLayout | public |
| `/login` | `_auth/login.tsx` | AuthLayout | leaves for the dashboard when signed in |
| `/register` | `_auth/register.tsx` | AuthLayout | the same |
| `/forgot-password` | `_auth/forgot-password.tsx` | AuthLayout | the same |
| `/reset-password` | `_auth/reset-password.tsx` | AuthLayout | the link from the email, with a token behind # |
| `/dashboard` | `dashboard/index.tsx` | DashboardLayout | asks for a sign-in, like everything below it |
| `/dashboard/users` | `dashboard/users/index.tsx` | DashboardLayout | admins only. Filters and page are in the URL. |
| `/dashboard/users/$userId` | `dashboard/users/$userId.tsx` | DashboardLayout | admins only. Has its own "not found" page. |
| `/dashboard/audit-log` | `dashboard/audit-log.tsx` | DashboardLayout | super admins only |
| `/dashboard/settings` | `dashboard/settings.tsx` | DashboardLayout | the open tab is in the URL |
| `/not-found` | `_main/not-found.tsx` | MainLayout | a fixed address to send people to |
| any other | `_main/$.tsx`, `dashboard/$.tsx` | both | the address stays, so that a typo can be fixed |

- **Code splitting.** The router plugin puts the component of every route into its own file. Loaders stay in the main bundle so that they can start at once.
- **Errors.** `RouteError` replaces only the page that failed. The layout around it keeps working.
- **Waiting.** `RoutePending` appears after 300 ms. Faster pages show no loading state at all.
- **Protected routes are navigation, not security.** Anyone can change code in their own browser, so the server has to check every request. See [Roles and permissions](PERMISSIONS.md).

Routes are thin on purpose. They read the URL, start requests, check the session and hand plain props to a page.

## Decisions

| Decision | Reason |
| --- | --- |
| The session is server state in the query cache, and there is no auth store. | The server decides who is signed in. A copy in a store could only be wrong. |
| Pages and buttons ask for a permission and never for a role. | A new role, or other rights for an old one, change only `src/lib/permissions.ts`. |
| The app reads the audit log and never writes to it. | A log that comes from the browser proves nothing. |
| List filters are in the URL. | Links, reloads and the back button work without extra code. |
| Types come from Zod schemas. | One definition covers runtime checks and the compiler. |
| `index.ts` exists only at the top of a feature. | It marks the boundary. More of these files would hide where code lives and slow down tools. |
| Saving waits for the server. Only the role change is optimistic. | A form can be rejected, a role change almost never is. See [Mutations](examples/api/mutations.md). |
| The mock API is one set of handlers for development and all tests. | The demo and the tests cannot disagree about how the server behaves. |
| TypeScript 6 and not 7. | typescript-eslint supports versions below 6.1, and the test for this documentation uses the JavaScript API of the compiler, which version 7 has replaced. |
| `LoadingState`, `ErrorState` and `EmptyState` are in `components/feedback`. | They are the most used parts of that group. `components/shared` holds the parts of a page. |

## What is missing on purpose

Every project needs a different answer to these, and a wrong default costs more than none:

- **Translations.** Texts are in the components. Dates and numbers already follow the `lang` attribute in `index.html`: see `src/lib/utils/getLocale.ts`.
- **A second factor for the sign-in.** It depends on your server or your identity provider. [API integration](API-INTEGRATION.md#signing-in) shows where it belongs.
- **Feature flags, analytics, error monitoring.** `src/lib/report-error.ts` is the one place where a monitoring service connects.
- **Server-side rendering.** The output is a set of static files. [Search engines](SEO.md#what-this-cannot-do) explains what that means for public pages.

## More

- [Adding a feature](ADDING-FEATURES.md), step by step
- [Roles and permissions](PERMISSIONS.md)
- [State management](STATE-MANAGEMENT.md)
- [Component guidelines](COMPONENT-GUIDELINES.md)
- [SOLID principles in this code](examples/clean-code/solid-principles.md)
