# frontend-template-web

![The dashboard of the demo: the navigation on the left, four figures, two charts and the recent activity](docs/images/dashboard.png)

A React frontend to start any web project from, with sign-in, roles and a super admin.

It is a complete app and not an empty folder. Sign-in, user management, an audit log, a dashboard and tests work from the first minute. A pipeline is ready as well: on GitHub, it checks every change and publishes the app. Look around in the demo, then replace its pages with your own.

The template contains no backend and works with any HTTP API. Until you connect yours, a mock API answers in the browser with invented data.

## Table of Contents

- [Install](#install)
- [Usage](#usage)
- [Specifications](#specifications)
- [Configuration](#configuration)
- [Structure](#structure)
- [Start a new project](#start-a-new-project)
- [Troubleshooting](#troubleshooting)
- [Limits](#limits)
- [Security](#security)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Install

Get a copy of the files, as in step 1 of [Start a new project](#start-a-new-project), and install [Node.js](https://nodejs.org) 24. Then open a terminal in the folder of the project:

```sh
npm install --global pnpm   # only once on each computer
pnpm install
```

### Dependencies

| Program | Version | What for |
| --- | --- | --- |
| Node.js | 24, from 24.15 on | Runs all the tools. `package.json` also allows 22.22.2 and 26, but nobody has tested the template with them. |
| pnpm | 12 | Installs the packages and starts the commands. |
| Test browsers | chosen by Playwright | For `pnpm test:e2e`, and to create the icon for phones. Run `pnpm exec playwright install` once. |

### Updating

A copy does not follow the template. The [changelog](CHANGELOG.md) says what has changed since the version that you have copied. On GitHub, Dependabot suggests new versions of the packages every week.

## Usage

```sh
pnpm dev
```

Open <http://localhost:5173> and choose "Open the dashboard".

### Sign in

The sign-in page offers four demo accounts. Choose a role, and the app fills in the form. Any password works.

| Role | Email address | What this person may do |
| --- | --- | --- |
| Super admin | `superadmin@example.com` | everything, also manage admins and read the audit log |
| Admin | `admin@example.com` | see all users, and manage editors and viewers |
| Editor | `editor@example.com` | open the dashboard, and change their own settings |
| Viewer | `viewer@example.com` | the same as an editor at first. With your own pages, an editor changes content and a viewer reads it. |

The rules are in one file, `src/lib/permissions.ts`. [Roles and permissions](docs/PERMISSIONS.md) explains how to change them.

Everything that you add, change or delete stays in your own browser. To get fresh data, open the console of the browser (F12), run `localStorage.clear()`, and reload the page.

### Pages

| Address | What it shows | Who can open it |
| --- | --- | --- |
| `/` | the home page | everyone |
| `/login`, `/register` | sign in, create an account | everyone who is not signed in |
| `/forgot-password`, `/reset-password` | ask for a new password, and choose it | everyone |
| `/dashboard` | figures and charts. Admins and super admins also see the recent activity. | everyone who is signed in |
| `/dashboard/users` | all users with search, filters and sorting, and a page for each of them | admins and super admins |
| `/dashboard/audit-log` | who signed in, who changed what, and what was refused | super admins |
| `/dashboard/settings` | theme, sidebar, tables and dates | everyone who is signed in |

### Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | starts the app with the mock API |
| `pnpm dev --host` | the same, also for a phone in the same Wi-Fi. Open the address behind "Network" there. |
| `pnpm build`, `pnpm preview` | builds the app for production, and serves the result. It has no demo data, so it needs a real API. |
| `pnpm typecheck`, `pnpm lint` | checks the types, and the rules for the code |
| `pnpm format:check` | checks the formatting |
| `pnpm lint:fix`, `pnpm format` | corrects what can be corrected automatically |
| `pnpm test`, `pnpm test:watch` | runs the unit, component and integration tests, once or after every change |
| `pnpm test:unit`, `pnpm test:integration` | runs only a part of them |
| `pnpm test:coverage` | runs all of them, with a coverage report |
| `pnpm test:e2e` | opens the finished app in Chromium, Firefox and WebKit, the engine of Safari, and tests it there |
| `pnpm storybook`, `pnpm build-storybook` | shows the shared components and their states |
| `pnpm analyze` | shows what makes the files large |

### Publish

`pnpm build` writes the finished app into `dist/`, as static files for any web server. [CI/CD](docs/CI-CD.md#any-web-server) says what the server has to do, and has an example for nginx.

On GitHub, the pipeline does the work:

| When | What happens |
| --- | --- |
| somebody opens a pull request | The checks run, and the change gets a preview with demo data. |
| a change arrives on the branch `development` | The checks run, and the app goes to dev, the first test system. |
| a change arrives on `main` | The checks run, and the app goes to staging, for the last test. |
| a person starts "Deploy to production" | Production gets the same files as staging. |

The checks need no setup. [CI/CD](docs/CI-CD.md#set-up-the-repository) explains how to turn on the rest.

For a build on your own computer, write the [variables](#configuration) into `.env.production.local`. With `VITE_ENABLE_API_MOCKING=true`, you can also publish the demo: everyone then has their own data in their own browser. Delete the file before you run `pnpm test:e2e`, because these tests build the app as well.

## Specifications

### Features

| Area | What you get |
| --- | --- |
| Access | Sign-in, registration, password reset, sign-out after inactivity, and [four roles](docs/PERMISSIONS.md) with a super admin. |
| Interface | Made for [the phone first](docs/COMPONENT-GUIDELINES.md#mobile-first). Light and dark theme. Loading, error and empty states. |
| Lists and forms | The address remembers the search, the filters and the page number, so people can share a link. Forms show what the server has refused. |
| Mock API | Answers like a server, in development and in tests. |
| Search engines | [Titles, descriptions and link previews](docs/SEO.md) for public pages. Everything behind the sign-in stays out. |
| Pipeline | Checks, security scans and previews. [Deployments](#publish) to dev, staging and production, on Vercel, Netlify or your own server. |

### Technology

| Area | Tools |
| --- | --- |
| Language | TypeScript 6 in strict mode |
| Interface | React 19 with the React Compiler, Tailwind CSS 4, shadcn/ui on top of Radix UI, Lucide icons |
| Pages | TanStack Router 1 |
| Data | TanStack Query 5, a small API client on top of `fetch`, Zod 4 |
| Forms, tables | React Hook Form 7, TanStack Table 9 |
| Shared state | Zustand 5 |
| Build | Vite 8, pnpm 12 |
| Tests | Vitest 5, Testing Library 16, Playwright 1, MSW 3 for the mock API, axe 4 for accessibility |
| Quality | ESLint 10, Prettier 3, Storybook 11 for the components |
| Pipeline | GitHub Actions, Dependabot |

The exact versions are in `package.json`. [Architecture](docs/ARCHITECTURE.md#decisions) explains the choices.

### Properties

| Property | Value |
| --- | --- |
| Kind of app | Single-page app. The result is a set of static files for any web server. |
| Browsers | Chrome and Edge 126, Firefox 128, Safari 18, and newer |
| Screens | From 320 pixels wide, also with text that is twice as large |
| Language | English. Dates and numbers follow the region of the reader. |
| Accessibility | The goal is level AA of WCAG 2.2, the usual standard. [Tests check what tools can find](docs/ACCESSIBILITY.md). |
| Size | A first visit loads [267 to 349 kB](docs/PERFORMANCE.md#where-the-template-stands), compressed. |
| Tests | They run about 95 % of the lines. Below 85 %, the pipeline fails. |
| ISO/IEC 27001:2022 | [A list](docs/ISO-27001.md) shows for 46 of the 93 security measures ("controls") what the template does, and what is left for you. It is no certificate. |

## Configuration

Everything has a default. To change a value, copy `.env.example` to `.env.development.local`, change it there, and start `pnpm dev` again. Git ignores this file.

| Variable | Default | What it does |
| --- | --- | --- |
| `VITE_APP_NAME` | `Groundwork` | the name in the interface and in page titles. It wins over the default in `src/lib/env.schema.ts`. |
| `VITE_API_BASE_URL` | `/api` | where your API is: a path, or an address with `https://`. Only `localhost` may use `http://`. |
| `VITE_API_TIMEOUT_MS` | `15000` | how long a request may take, in milliseconds |
| `VITE_ENABLE_API_MOCKING` | `true` in `pnpm dev`, otherwise `false` | `true` answers with demo data, `false` asks your API |
| `VITE_PRODUCTION_URL` | empty | the address of the real app. Every other address then shows "Test" in its header. |

**Everyone can read these values in the finished app.** Never put a password, a token or a private key there. For the app that the pipeline publishes, set them [on GitHub](docs/CI-CD.md#2-add-the-variables).

### Use your own API

Your API runs at `http://localhost:8080`, for example:

1. Write these two lines into `.env.development.local`:

   ```sh
   VITE_ENABLE_API_MOCKING=false
   VITE_API_BASE_URL=/api
   ```

2. Say in `vite.config.ts` where `/api` really is, next to `preview`:

   ```ts unchecked
   server: { proxy: { '/api': 'http://localhost:8080' } },
   ```

3. Start `pnpm dev` again. A request to `/api/users` now goes to `http://localhost:8080/api/users`.

[API integration](docs/API-INTEGRATION.md) lists the requests that your API has to answer, and explains the sign-in.

## Structure

```text
.github/        the pipeline
config/         the security headers: what a browser may load and run
docs/           how things work, and 21 examples with code that is tested
public/         icons, and other files that stay as they are
src/
  app/          routes, layouts and providers: puts the parts together
  features/     what the product does. Each folder owns its requests, forms and pages.
  components/   interface parts that know nothing about your business
  stores/       interface state that several pages share
  hooks/ lib/   shared logic and the API client
  mocks/        the mock API for development and tests
tests/          unit, component, integration and end-to-end tests
```

Imports only go in one direction, from `app` through `features` and `components` to `lib`. ESLint makes sure of it. [Architecture](docs/ARCHITECTURE.md#layers) has the exact rules, and explains why.

## Start a new project

1. **Copy.** On GitHub, choose "Use this template" on the page of the template. The button is there after its owner has turned on "Template repository" in the settings, once. Without GitHub, copy the folder and leave out `node_modules` and everything else that `.gitignore` names. A copy has all files, but no settings from GitHub. They follow in step 9.
2. **README.** Rename this file to `TEMPLATE.md`, so that the guide stays in your project. Then write a `README.md` about your own app.
3. **Name.** The demo is called Groundwork. Change this default in `src/lib/env.schema.ts`, and the prefix `groundwork` in `src/constants/storage-keys.ts` and `public/theme-init.js`. Then change the description in `src/app/config/app-description.ts`, which search engines show, and `name` and `description` in `package.json`.
4. **Look.** Change the colors in `src/styles/tokens.css`. A test checks that all texts stay readable. The logo is in three files: `src/components/shared/Logo.tsx`, `public/favicon.svg`, and `public/apple-touch-icon.png` for Safari and the home screen of phones. The last one is 180 × 180 pixels and has no round corners, because phones add them. This command creates it from a square drawing: `pnpm exec playwright screenshot --viewport-size=180,180 logo.svg public/apple-touch-icon.png`.
5. **Roles.** [Decide who may do what](docs/PERMISSIONS.md), and who becomes [the first super admin](docs/PERMISSIONS.md#the-first-super-admin).
6. **API.** [Connect your backend](docs/API-INTEGRATION.md). It has to check the same rules.
7. **First page.** [Add a feature](docs/ADDING-FEATURES.md) in seven small steps.
8. **Demo.** Keep it as a pattern until you have pages of your own. Then [remove what you do not need](docs/ADDING-FEATURES.md#removing-the-demo).
9. **Pipeline.** Follow [CI/CD](docs/CI-CD.md#set-up-the-repository) to set up the checks and the deployment.
10. **License.** Decide whether others may use your code. See [License](#license).

## Troubleshooting

| What you see | What it means, and what helps |
| --- | --- |
| `pnpm` is not recognized, or `command not found` | pnpm is missing. Run `npm install --global pnpm`, and open a new terminal. |
| `running scripts is disabled on this system` | PowerShell blocks scripts on this computer. Type `npm.cmd` and `pnpm.cmd` instead, or use the Command Prompt. |
| `ERR_PNPM_UNSUPPORTED_ENGINE` | Your version of Node.js does not fit. Install Node.js 24. |
| `Found another Vite dev process for this project` | `pnpm dev` already runs in another window. Open the address in the message, or stop that one first. |
| `Port 5173 is in use, trying another one` | Another program uses this port. The app starts anyway. Open the address behind "Local". |
| `Invalid environment variables` | A value is wrong. The next lines say which one, and what is allowed. |
| "Something went wrong" in place of the sign-in page | No API answers. A production build has no demo data: use `pnpm dev`, or [your own API](#use-your-own-api). If you use your own already, check that it runs. If it happens with the demo data, your browser blocks cookies for this page. Allow them. |
| `401 (Unauthorized)` in the console of the browser | Nothing is wrong. The app asks who is signed in, and the answer is "nobody". |
| The type check does not know a new page | Run `pnpm dev`. It updates the list of pages. |
| `Executable doesn't exist` in `pnpm test:e2e` | The test browsers are missing. Run `pnpm exec playwright install`. |
| Tests fail with a time limit | The computer is busy. Run fewer at once: `pnpm test --maxWorkers=2` or `pnpm test:e2e --workers=2`. |

## Limits

- **Version 0.1.0 is new.** The workflows and the deployments have never run on GitHub. Nobody has tested the app on a real iPhone or with a screen reader.
- **There is no backend.** The demo accepts any password and protects nothing.
- **There is no second factor, and no page to change a password while signed in.** Both depend on your server.
- **Public articles and shops need more.** Search engines can read the pages. Programs that run no JavaScript, such as many AI assistants, [see none of your texts](docs/SEO.md#what-this-cannot-do).
- **Some parts of the pipeline need a paid plan** in [private repositories](docs/CI-CD.md#private-repositories).

Translations, monitoring and server-side rendering are [missing on purpose](docs/ARCHITECTURE.md#what-is-missing-on-purpose).

## Security

Everyone can change the code that runs in their own browser. The app hides what somebody may not do, but only your server can refuse it. [Security](docs/SECURITY.md) says what the template does, what your server has to do, and [what to check before you go live](docs/SECURITY.md#before-you-go-live).

Have you found a vulnerability? Do not open a public issue. [Report it in private](docs/SECURITY.md#report-a-vulnerability).

## Documentation

| I want to | Read |
| --- | --- |
| understand how everything is connected | [Architecture](docs/ARCHITECTURE.md) |
| add a page | [Adding a feature](docs/ADDING-FEATURES.md) |
| decide who may do what | [Roles and permissions](docs/PERMISSIONS.md) |
| connect my backend | [API integration](docs/API-INTEGRATION.md) |
| know where a value belongs | [State management](docs/STATE-MANAGEMENT.md) |
| build or change components | [Component guidelines](docs/COMPONENT-GUIDELINES.md) |
| write code that fits in | [Coding standards](docs/CODING-STANDARDS.md), and [AGENTS.md](AGENTS.md) for AI assistants |
| test it | [Testing](docs/TESTING.md) |
| publish it | [CI/CD](docs/CI-CD.md) |
| be found, or stay out of search engines | [Search engines and link previews](docs/SEO.md) |
| prepare for an audit | [ISO/IEC 27001](docs/ISO-27001.md) |
| keep it safe, fast and usable for everyone | [Security](docs/SECURITY.md), [Performance](docs/PERFORMANCE.md), [Accessibility](docs/ACCESSIBILITY.md) |

Each example shows a problem, a wrong and a right solution, and when not to use it:

- **Clean code:** [bad and good components](docs/examples/clean-code/bad-vs-good-components.md), [single responsibility](docs/examples/clean-code/single-responsibility.md), [reusable functions](docs/examples/clean-code/reusable-functions.md), [composition patterns](docs/examples/clean-code/composition-patterns.md), [SOLID principles](docs/examples/clean-code/solid-principles.md)
- **State:** [Zustand store](docs/examples/state-management/zustand-store.md), [TanStack Query](docs/examples/state-management/tanstack-query.md), [URL state](docs/examples/state-management/url-state.md)
- **Components:** [reusable components](docs/examples/components/reusable-components.md), [custom hooks](docs/examples/components/custom-hooks.md), [component composition](docs/examples/components/component-composition.md)
- **Forms:** [React Hook Form and Zod](docs/examples/forms/react-hook-form-zod.md)
- **API:** [the API client](docs/examples/api/api-client.md), [error handling](docs/examples/api/error-handling.md), [mutations](docs/examples/api/mutations.md)
- **Security:** [preventing XSS](docs/examples/security/xss-prevention.md), [environment security](docs/examples/security/environment-security.md), [authentication boundaries](docs/examples/security/authentication-boundaries.md)
- **Tests:** [unit tests](docs/examples/testing/unit-testing.md), [component tests](docs/examples/testing/component-testing.md), [end-to-end tests](docs/examples/testing/e2e-testing.md)

## Contributing

Open an issue in the repository of this template when you have a question, an idea or a problem. Pull requests are welcome:

1. Ask first when you want to add a package or something large.
2. Create a branch from `development`, for example `feature/product-list`, and send the pull request back to `development`.
3. Follow the [coding standards](docs/CODING-STANDARDS.md). For new behavior, write the test first and see it fail.
4. Run the checks:

   ```sh
   pnpm typecheck
   pnpm lint
   pnpm format:check
   pnpm test
   pnpm build
   ```

5. Write into the [changelog](CHANGELOG.md) what other projects may want to take over.

## License

`UNLICENSED`. The template has no license on purpose: all rights belong to the owner of this repository, and nobody else may use the code without their permission.

To allow it, for the template or for your own project, choose a license on [choosealicense.com](https://choosealicense.com), add it as `LICENSE`, and name it here. The packages keep their own licenses. `pnpm build` lists them in `dist/licenses.md`.
