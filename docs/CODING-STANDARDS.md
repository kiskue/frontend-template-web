# Coding standards

Code is read far more often than it is written. These rules make the next reader fast, and most of them are checked by a tool so that reviews can be about something else.

## Names

| Kind | Style | Example |
| --- | --- | --- |
| Component and its file | PascalCase | `UserStatusBadge.tsx` |
| Hook and its file | `use` + camelCase | `useDebouncedDraft.ts` |
| Function and its file | camelCase, starts with a verb | `formatDate.ts`, `getInitials()` |
| Store, schema, type, API | `<name>.<kind>.ts` | `theme.store.ts`, `user.schema.ts`, `user.types.ts`, `users.api.ts` |
| Constant | UPPER_SNAKE_CASE | `STORAGE_KEYS` |
| Boolean | a question: `is`, `has`, `can` | `isSidebarCollapsed`, `hasFilters` |
| Callback prop | `on` + what happened | `onSearchChange` |
| Function behind it | what it does, or `handle` + event | `clearFilters()`, `handleDeleted()` |
| File in `components/ui` | kebab-case, as the shadcn CLI writes it | `dropdown-menu.tsx` |

A name says what something is or does. `data`, `item`, `temp`, `info`, `handleEverything` and `processStuff` say nothing. Abbreviations only save time for the person who types them.

## Functions

- One function, one job. If its name needs "and", split it.
- Leave early when there is nothing to do. The main path then stays on the left edge.
- More than three parameters become an object, so that calls explain themselves.
- A function that calculates does not change anything. A function that changes something says so in its name.

```ts
// src/lib/query/query-client.ts
/** Retries what may be temporary. Repeating a 404 or an unexpected response only wastes time. */
export function shouldRetry(failureCount: number, error: Error): boolean {
  if (failureCount >= MAX_RETRIES || !(error instanceof ApiError)) return false;
  if (error.kind === 'invalid-response') return false;
  if (error.status === undefined) return true;

  return error.status >= 500 || RETRYABLE_CLIENT_ERRORS.includes(error.status);
}
```

## TypeScript

- **No `any`.** Use `unknown` for what you do not know and check it, usually with a Zod schema.
- **No `@ts-ignore` and no `!`.** If the compiler cannot know something, write a check. The check also helps at runtime.
- **`as` is a last resort.** It switches the compiler off, so a comment says why it is safe.
- **Derive types** from schemas (`z.infer`) and constants (`typeof THEMES`). Two definitions of the same thing drift apart.
- **Make wrong states impossible.** `UsersPage` has one `OpenDialog` value and not four booleans, because two dialogs can never be open at once:

```tsx
// src/features/users/components/UsersPage.tsx
type OpenDialog =
  | { type: 'create' }
  | { type: 'edit'; user: User }
  | { type: 'change-role'; user: User; role: UserRole }
  | { type: 'delete'; users: User[] };
```

`noUncheckedIndexedAccess` is on: `list[0]` may be undefined, and the compiler insists that you handle it.

## React

- Components describe a screen. Requests belong in `api/`, business rules in schemas and utils, reusable state logic in hooks.
- Calculate what you can while rendering. A `useEffect` that copies props into state is a bug that has not happened yet.
- `useEffect` is for systems outside of React: the document, timers, subscriptions. It never loads data; TanStack Query does that.
- No `useMemo`, `useCallback` or `memo`. The React Compiler adds them where they help. See [Performance](PERFORMANCE.md).
- Around 200 lines, a component usually does two things. Split it by purpose and not by length.

## Comments

Good code says what it does. A comment says what the code cannot: why it is needed, what would go wrong without it, or which specification it follows.

```tsx incorrect
// Set the page to 1
setPage(1);
```

```ts
// src/lib/query/query-client.ts
      // A repeated mutation could create a record twice.
      mutations: { retry: false, networkMode: 'always' },
```

Delete code that is not used. Version control remembers it.

## Errors

- The API layer turns every failure into an `ApiError` with a text that people can read. Show it with `getErrorMessage(error)`.
- Never swallow an error silently. `catch` either handles it, shows it, or says in a comment who does.
- Unexpected errors end up in `reportError()`. It picks what may leave the browser. Never add tokens, headers or form values to it.

## Imports

- `@/` for other folders, `./` and `../` inside a feature. Never `../../`.
- Another feature only through its `index.ts`.
- `import type` for types. ESLint sorts the imports for you.

## Principles, in this order

1. **YAGNI.** Solve the problem at hand. An abstraction for a case that may come later is usually wrong when it comes.
2. **DRY, the third time.** Two similar pieces may be a coincidence. Share code that changes for the same reason, and leave code alone that only looks alike.
3. **SOLID, without classes.** The ideas work for components and functions as well. See [SOLID principles](examples/clean-code/solid-principles.md).

## What the tools check

| Rule                                          | Checked by                                 |
| --------------------------------------------- | ------------------------------------------ |
| Formatting, order of Tailwind classes         | Prettier (`pnpm format`)                   |
| Types, unused variables                       | TypeScript (`pnpm typecheck`)              |
| Layers, feature boundaries, circular imports  | ESLint (`pnpm lint`)                       |
| `any`, unsafe values, forgotten promises      | typescript-eslint, strictest preset        |
| Rules of React and of the React Compiler      | eslint-plugin-react-hooks                  |
| Labels, roles, keyboard access in JSX         | eslint-plugin-jsx-a11y-x                   |
| `eval`, `dangerouslySetInnerHTML`, `_blank`   | ESLint                                     |
| Keys and dependencies of queries              | eslint-plugin-query                        |
| Warnings of React and Radix UI on the console | every test, through `tests/setup.ts`       |
| Code examples and links in this documentation | `tests/unit/project/documentation.test.ts` |

An exception needs a comment with its reason: `// eslint-disable-next-line rule-name -- why`. An exception that is no longer needed is reported as well.

## Examples

- [Bad and good components](examples/clean-code/bad-vs-good-components.md)
- [Single responsibility](examples/clean-code/single-responsibility.md)
- [Reusable functions](examples/clean-code/reusable-functions.md)
- [Composition patterns](examples/clean-code/composition-patterns.md)
- [SOLID principles](examples/clean-code/solid-principles.md)

The TypeScript in the documentation is tested. A block that names an existing file has to quote it, and a block that names a new file has to compile. Mark a block as `tsx incorrect` or `tsx unchecked` when neither applies.
