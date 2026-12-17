# Testing

Tests describe what people can do and see. They survive a rewrite of the code behind it, and they fail when something breaks for a user.

## Commands

| Command                 | Runs                                                            |
| ----------------------- | --------------------------------------------------------------- |
| `pnpm test`             | unit, component and integration tests                           |
| `pnpm test:watch`       | the same, again after every change                              |
| `pnpm test:unit`        | only `tests/unit` and `tests/components`                        |
| `pnpm test:integration` | only `tests/integration`                                        |
| `pnpm test:coverage`    | all of them, with a report in `coverage/index.html`             |
| `pnpm test:e2e`         | builds the app and opens it in a real browser                   |
| `pnpm storybook`        | components and their states, checked for accessibility problems |

The end-to-end tests need their browsers once: `pnpm exec playwright install`.

## Which test for what?

Use the cheapest kind that would notice the mistake.

| Kind | Folder | Good for | Example |
| --- | --- | --- | --- |
| Unit | `tests/unit` | functions, schemas, stores, hooks | two passwords that do not match |
| Component | `tests/components` | one shared component and its states | a dialog that cannot be confirmed twice |
| Integration | `tests/integration` | a whole page: router, cache, forms and the mock API together | adding a user shows up in the list |
| End-to-end | `tests/e2e` | what only a real browser knows: layout, focus, cookies, headers | no page scrolls sideways on a phone |

Most tests of a feature are integration tests. They are fast enough to run all the time, and they cover the places where mistakes happen: between the parts.

## Integration tests

`renderApp()` starts the whole app at an address, for a super admin unless you choose another `role`. Every test gets its own data and its own cache, so the order of the tests does not matter.

```tsx
// tests/integration/users-list.test.tsx
it('helps someone who lands past the last page', async () => {
  const { user } = renderApp({ path: '/dashboard/users?page=99' });

  await user.click(await screen.findByRole('button', { name: 'Go to the first page' }));

  expect(await screen.findByText('Showing 1 to 10 of 57')).toBeInTheDocument();
});
```

The mock API behaves like the server in development, because both use `createHandlers()` from `src/mocks/handlers`. Replace one answer to test a failure:

```tsx
// tests/integration/users-list.test.tsx
server.use(
  http.get('/api/users', () => HttpResponse.json({ detail: 'No access' }, { status: 403 }), {
    once: true,
  }),
);
```

Never replace a function of the app with a mock. A test with a fake `useQuery` proves that the fake works.

A message on the console fails the test. React, Radix UI and the router report mistakes there and nowhere else, for example a list without keys or a dialog without a title. If your test causes a message on purpose, turn it off first:

```tsx
// tests/integration/routing.test.tsx
vi.spyOn(console, 'error').mockImplementation(() => undefined);
```

| Helper in `tests/support` | Use it to |
| --- | --- |
| `renderApp()` | open a page in any role or as a visitor, and look into its database |
| `openActions()` | open the menu of a row in a table |
| `server` | change an answer of the API for one test |
| `createDeferred()` | hold an answer back, so that you can look at the loading state |
| `setMediaQuery()` | pretend to be a phone, or a device with a dark theme |
| `findAccessibilityProblems()` | check an element with axe |

## End-to-end tests

They run against the production build, with the security headers of a real server. That finds problems that development hides: a blocked script, a missing file, a wrong address.

The build contains no mock code. Playwright answers the requests from the outside, with the same handlers as everywhere else. Each test has its own database. `test.use({ role: 'editor' })` chooses the person, and `isSignedIn: false` starts as a visitor. See `tests/e2e/support/test.ts`.

Each test runs in five projects: `desktop` and `mobile` in Chromium, `firefox`, and `safari` and `iphone` in WebKit, the engine of Safari. It also fails when the browser reports a crash or a violation of the security policy.

```sh
pnpm test:e2e --project=desktop   # only one of the five, for a quick answer
pnpm test:e2e users --headed      # only users.spec.ts, and watch the browser
pnpm test:e2e --ui                # step through a test
pnpm test:e2e users --trace on    # record every step, and look at it later in the report
pnpm exec playwright show-report  # look at the last failures
```

Keep these tests few. One test per important journey is enough; details belong in integration tests.

## Rules for good tests

- **Find elements like a person does**, by role and name: `getByRole('button', { name: 'Save changes' })`. This also proves that a screen reader finds them. Text and labels come second, `data-testid` last.
- **Wait for a result, never for a time.** `await screen.findByText(...)` is right, `setTimeout` is not.
- **Name the behavior:** "keeps the activity when only the figures fail", and not "works correctly".
- **One reason to fail.** A test that checks ten things tells you little when it is red.
- **See it fail once.** A test that cannot fail checks nothing.

ESLint knows the common mistakes in Testing Library, Vitest and Playwright and reports them.

## Coverage

The limit is 85 % for lines and for functions. It protects against whole areas without tests. It does not measure quality: code can be executed without being checked.

There is no limit for branches. The React Compiler adds a branch for every value that it caches, and no test could reach all of them. The number would say little about the tests.

## What the project checks about itself

Some facts are written down in two places, because a tool cannot read the other one. A test compares them:

| Test | Compares |
| --- | --- |
| `tests/unit/project/design-tokens.test.ts` | the contrast of all color pairs, and the colors in `index.html` |
| `tests/unit/project/security-headers.test.ts` | the headers of Vercel, Netlify and nginx with the ones we test |
| `tests/unit/project/theme-init.test.ts` | the script for the first paint with the theme store |
| `tests/unit/project/environment-variables.test.ts` | the settings in `.env.example` with the ones that the pipeline passes on |
| `tests/unit/project/public-files.test.ts` | the files that `index.html` names with the ones that exist |
| `tests/unit/project/documentation.test.ts` | the code, links and file names in this documentation |
| `tests/unit/project/architecture.test.ts` | what ESLint refuses with the layers in [Architecture](ARCHITECTURE.md#layers), and with the [rules for the storage](SECURITY.md#sessions) |

## What is not covered

- **The real backend.** The tests show that the app handles the answers of the mock API. Run a small set of checks against a test system before a release.
- **A real iPhone.** The tests use WebKit, the engine of Safari, but not Safari itself. The notch, the toolbar that comes and goes, and the keyboard on the screen only exist on a device. Before a release, open the app on an iPhone: go through the navigation, fill in a form, and turn the phone on its side.
- **The exact look.** Storybook shows it, but a person has to look. Connect a service for visual comparisons if small differences matter to you.

## More

- [Unit tests](examples/testing/unit-testing.md)
- [Component tests](examples/testing/component-testing.md)
- [End-to-end tests](examples/testing/e2e-testing.md)
