# Performance

Measure first, change second. Most of the work is already done by the setup, so this page is mainly about keeping it that way.

## Where the template stands

What a first visit downloads, compressed with gzip, before anyone clicks:

| Page               | JavaScript | Everything |
| ------------------ | ---------- | ---------- |
| `/`                | 217 kB     | 267 kB     |
| `/login`           | 241 kB     | 291 kB     |
| `/dashboard`       | 235 kB     | 285 kB     |
| `/dashboard/users` | 299 kB     | 349 kB     |

About half of the JavaScript is one file with React, the router and the query client. It only changes when you update one of them, so returning visitors have it already. `pnpm build` prints the current size of every file.

## What the setup does

| What | How |
| --- | --- |
| Each page in its own file | The router plugin splits every route (`autoCodeSplitting` in `vite.config.ts`). |
| Pages that open at once | Pointing at a link loads its code and data (`defaultPreload: 'intent'` in `src/app/router/router.ts`). |
| Code and data in parallel | The loader of a route starts the request while the code of the page is still on its way. On the first page, this code does not wait either until the server has said who is signed in (`src/app/router/loadPageCode.ts`). |
| Fewer requests | Answers are shared for 30 seconds and kept for 5 minutes (`src/lib/query/query-client.ts`). |
| Fewer renders | The React Compiler remembers values and components, so nobody has to write `useMemo`. |
| Files that stay in the cache | File names contain a hash, so a release only replaces what has changed. React, the router and the query client have a file of their own (`framework`). How long browsers keep them [depends on the host](CI-CD.md#what-all-hosts-have-in-common). |
| Text that is visible at once | One font file for all weights, from our own server, and the system font until it has arrived. The browser asks for it together with the code, not after it (`preloadFont` in `vite.config.ts`). |
| No flash of the wrong theme | `public/theme-init.js` runs before the first paint. |

### Two settings that are easy to break

- **`"sideEffects": ["**/*.css"]` in `package.json`** tells the bundler that unused modules can be left out. Without it the main file is about 50 % larger. If you add a module that only has to run, without exporting anything, list it there.
- **The `framework` group in `vite.config.ts`** should stay small and stable. A library that only one page needs belongs to that page.

## Rules

**Load what is needed, when it is needed.** A new route is split automatically. For a large library that one button or one tab needs, use a dynamic import. The mock API is loaded like this:

```tsx
// src/main.tsx
const { enableMocking } = await import('./mocks/enable-mocking');
await enableMocking();
```

For a component, use `lazy` and reserve its space:

```tsx unchecked
const RevenueChart = lazy(() => import('./RevenueChart'));

<Suspense fallback={<Skeleton className="h-64" />}>
  <RevenueChart />
</Suspense>;
```

**Do not write `useMemo`, `useCallback` or `memo`.** The compiler does it better and never forgets a dependency. ESLint reports code that the compiler has to skip. The one thing it cannot fix is work that is too much on every render: move that to the server, or show less at once.

**Create a formatter once.** `new Intl.DateTimeFormat()` takes many times longer than formatting a date with it, and a table needs it in every row. Use `formatDate()` from `src/lib/utils/formatDate.ts`, which shares one for all of them.

**Select only what you use from a store.** `useUiStore()` without a selector renders again after every change. See [State management](STATE-MANAGEMENT.md).

**Let the server sort, filter and page** when a list can grow. The user table never loads more than 50 rows. Virtualize (`@tanstack/react-virtual`) when several hundred rows have to be visible at once, and not earlier: it makes the table harder to use with a screen reader and with the search of the browser.

**Keep state low.** Typing into a field should not render the whole page. React Hook Form and `useDebouncedDraft` take care of that in forms and in the search field.

## Images

The template has no photos. When you add some:

- Set `width` and `height`, so that the text below does not jump.
- Use AVIF or WebP, and `srcset` with `sizes` for pictures that are wider than a phone.
- Add `loading="lazy"` to pictures further down the page, and `fetchpriority="high"` to the one large picture at the top.
- Put icons into the code with `lucide-react`. Each icon is imported on its own.

## Measuring

| Question | Tool |
| --- | --- |
| What makes the files so large? | `pnpm analyze`, then open `dist/bundle-report.html` |
| How fast is the real page? | `pnpm build`, `pnpm preview`, then Lighthouse in Chrome. The dev server is always slower. |
| Why does this render so often? | The Profiler of the React Developer Tools |
| Why is there a request? | The TanStack Query panel in the corner of the dev server |
| How is it for real users? | The [web-vitals](https://github.com/GoogleChrome/web-vitals) package, connected to your own monitoring |

Run `pnpm build` again after `pnpm analyze`, because the report should not be published.

## Good values to aim for

They are the limits of [Core Web Vitals](https://web.dev/articles/vitals), for 75 % of the visits:

- The largest element is visible after 2.5 seconds (LCP).
- The page reacts to a click within 200 milliseconds (INP).
- Nothing jumps: a layout shift below 0.1 (CLS). Give everything that arrives later its place from the start, as high as it will be. `tests/e2e/loading.spec.ts` checks this for the dashboard.
