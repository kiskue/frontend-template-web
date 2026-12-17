# State management

There is no single place for state. Where a value lives depends on who owns it.

| Question | Place | Example in this app |
| --- | --- | --- |
| Does the server own it? | TanStack Query | users, dashboard figures, the session |
| Should a link or a reload bring it back? | URL, through TanStack Router | filters, sorting, page number, open tab |
| Is it what someone is typing into a form? | React Hook Form | every form |
| Do several distant components need it, or should it outlive the page? | Zustand | theme, sidebar, table density |
| None of these | `useState`, as close as possible | open dialog, selected rows |

Ask from top to bottom and stop at the first yes.

**One value, one owner.** Copying it into a second place is the source of most state bugs. Calculate what you can from the owner while rendering:

```tsx
// src/features/users/components/UsersPage.tsx
const hasFilters = search.search !== '' || search.role !== undefined || search.status !== undefined;
```

## Server state: TanStack Query

The cache is the only place for what the API returned. It is never copied into a store.

`src/lib/query/query-client.ts` holds the defaults:

| Setting | Value | Why |
| --- | --- | --- |
| `staleTime` | 30 seconds | Components share an answer, and it is still current. |
| `gcTime` | 5 minutes | Going back shows the old list at once and refreshes it. |
| Retries | 2, only for temporary failures | Repeating a 404 wastes time. Mutations never repeat. |
| 401 | ends the session | One place handles it for every request. |
| Failed refresh | message, the old data stays | Data on screen is better than an error page. |
| Offline | requests fail, with a message | By default, they would wait in silence for a connection. |

Each feature defines its keys with `createQueryKeys()`, so a change can refresh exactly what it affects:

| After | Refresh | Why |
| --- | --- | --- |
| creating a user | `userKeys.lists` | The new user can be on any page of any list. |
| editing a user | `userKeys.lists`, set the detail | The answer already contains the new record. |
| changing a role | `userKeys.all` | The optimistic change touched lists and details. |
| deleting users | `userKeys.lists` | Their details are only marked as outdated. Loading them again would answer 404. |

Do not load data in `useEffect`, and do not put a `fetch` into a component. The route loader starts the request, `useQuery` reads it. More: [TanStack Query](examples/state-management/tanstack-query.md).

## URL state: TanStack Router

Every route with search parameters validates them with a Zod schema. Anyone can edit an address, so each value falls back to its default:

```ts
// src/features/users/schemas/user-search.schema.ts
export const userSearchSchema = z.object({
  // The router reads "?search=1234" as a number. Here, everything is text.
  search: z.coerce.string<string>().trim().default('').catch(''),
  role: z.enum(USER_ROLES).optional().catch(undefined),
  status: z.enum(USER_STATUSES).optional().catch(undefined),
  sort: z.enum(USER_SORT_FIELDS).default('createdAt').catch('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc').catch('desc'),
  page: z.number().int().min(1).default(1).catch(1),
});
```

Defaults stay out of the address (`stripSearchParams`), and typing in the search field replaces the history entry instead of adding one for every pause. More: [URL state](examples/state-management/url-state.md).

## Client state: Zustand

Three small stores, each with one subject:

| Store | Holds | Saved in `localStorage` |
| --- | --- | --- |
| `src/stores/theme.store.ts` | light, dark or system | yes |
| `src/stores/preferences.store.ts` | date format, page size, table density | yes |
| `src/stores/ui.store.ts` | sidebar, navigation drawer | only the width of the sidebar |

- **Select the one value you need.** `useUiStore((state) => state.isSidebarCollapsed)` renders again only when that value changes. Use `useShallow` to select several values at once.
- **Saved values are checked.** `localStorage` can contain anything, for example values from an older version. `mergePersistedState()` ignores what does not match the schema.
- **Saving can fail.** Some browsers block `localStorage`, and it can be full. `browserStorage` never throws: the app then forgets the setting when its page is closed.
- **Open tabs agree.** `followOtherTabs()` takes over what another tab has saved. Add a new store to the list in `src/stores/all-stores.ts`.
- **Reset** one store with its `reset()` action, or all of them with `resetStores()`. The "Restore defaults" button on the settings page uses it, and so does every test.
- **Never store** server data, tokens or personal data here.
- **A store for one feature** belongs to that feature, in `stores/`. `src/stores` is for state that the whole app shares.

More: [Zustand store](examples/state-management/zustand-store.md).

## Forms: React Hook Form

A form owns its values until it is submitted. Only then does a mutation send them, and the cache takes over. More: [React Hook Form and Zod](examples/forms/react-hook-form-zod.md).

## Local state: useState

The default for everything else. Move state up only when a second component needs it, and into a store only when the distance hurts.

The selected rows of the user table are a good example. They are local to `src/features/users/hooks/useUsersTable.ts`: no link should restore them, and nothing else on the page needs to know how they work.
