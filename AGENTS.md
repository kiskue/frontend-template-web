# Instructions for AI coding assistants

A React frontend without a backend: React 19 with the React Compiler, TypeScript in strict mode, Vite, TanStack Router, Query and Table, Zod, Tailwind CSS 4. A mock API answers in development and in tests. `README.md` has the overview, and `docs/` explains every area.

## Before you say that something works

```sh
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

- Run `pnpm test:e2e` after changes to routes, layouts, the sign-in or security headers.
- `pnpm lint:fix` and `pnpm format` correct what they can.
- `pnpm test tests/integration/users-list.test.tsx` runs a single file.
- Report a failed or skipped check. Never turn off a rule or a test to get past it.

## Rules that are easy to break

- **Imports point down:** from `app` to `features`, `components`, `stores` and `hooks`, and at the bottom `lib`. Shared components get everything through props and read no store. Import another feature only through its `index.ts`.
- **Never edit by hand:** `src/app/router/routeTree.gen.ts` and `pnpm-lock.yaml`. After you add a page, `pnpm dev` or `pnpm exec vite build` writes the first one. pnpm writes the second one.
- **One owner for each value:** server data in TanStack Query, filters in the URL, form values in React Hook Form, the rest in `useState`. No copies in a store, no `useEffect` to load data.
- **Requests only through `apiClient`,** with a Zod schema for the answer. Types come from schemas.
- **No `any`, no `@ts-ignore`, no `!`,** and no `useMemo`, `useCallback` or `memo`: the compiler adds them.
- **Ask for a permission, never for a role:** `src/lib/permissions.ts`. The mock API has to refuse what the page hides.
- **No secrets in the code or in `VITE_` variables.** No tokens and no personal data in `localStorage`, in logs or in reports.
- **The phone first, and Safari too:** classes without a prefix are for the phone. Look up new CSS and browser functions on caniuse.com before you use them. `docs/COMPONENT-GUIDELINES.md` names the oldest versions.
- **Use what is there:** `src/components` has fields, tables, dialogs, and loading, error and empty states. Colors only from `src/styles/tokens.css`.
- **Ask before you add a package.**

## When you change something

- A new page: follow `docs/ADDING-FEATURES.md`, step by step.
- New behavior: write the test first, and see it fail. Tests find elements like a person does, by role and name. A message on the console fails the test.
- Quoted code: the documents in `docs/` quote files from `src`, and a test compares them. Update the quote that it names.
- Text on the screen: short, in plain words, and useful to somebody who uses a screen reader.

## Where to read more

| About                               | File                           |
| ----------------------------------- | ------------------------------ |
| Layers, routes, decisions           | `docs/ARCHITECTURE.md`         |
| Style of the code                   | `docs/CODING-STANDARDS.md`     |
| Where state belongs                 | `docs/STATE-MANAGEMENT.md`     |
| Components, design tokens, stories  | `docs/COMPONENT-GUIDELINES.md` |
| Roles                               | `docs/PERMISSIONS.md`          |
| What the server sends and has to do | `docs/API-INTEGRATION.md`      |
| Tests                               | `docs/TESTING.md`              |
| Security                            | `docs/SECURITY.md`             |
| Pipeline and environments           | `docs/CI-CD.md`                |
