# Security

## Report a vulnerability

Please do not open a public issue. Use the button "Report a vulnerability" on the "Advisories" page of this repository, so that only the maintainers can read it. Describe what you did, what happened, and which version you used.

_Maintainers: the button works in public repositories after you turn it on under Settings > Advanced Security > Private vulnerability reporting. In a private repository, replace this section with an address that somebody reads._

## The rule behind everything else

**The browser belongs to the person who uses it.** Everyone can read the code of a frontend, change it and send any request they like. So nothing in this project can guarantee security on its own. It can only protect people from attacks by others, and avoid making mistakes easy.

Hiding a button is a convenience. The server has to:

- check on every request who is asking and [what they may do](PERMISSIONS.md#what-your-server-has-to-do),
- validate every value again,
- limit how often someone can try a password, and [end sessions on its own](API-INTEGRATION.md#what-the-server-has-to-do),
- write the [audit log](API-INTEGRATION.md#audit-log),
- protect requests that change something against CSRF.

[ISO/IEC 27001](ISO-27001.md) lists which controls of this standard the template supports, and what is left for you.

## What the template does

| Risk | Protection | Where |
| --- | --- | --- |
| Text from users contains code (XSS) | React escapes text. ESLint rejects `dangerouslySetInnerHTML`, `eval` and `javascript:` links. | `eslint.config.js` |
| A link from an API contains code | `ExternalLink` opens only `http` and `https` addresses. | `src/components/shared/ExternalLink.tsx` |
| Foreign code runs anyway | The Content-Security-Policy allows scripts only from our own server. | `config/security-headers.ts` |
| A stolen session token | The app never sees one. The session is a cookie that scripts cannot read. | `src/features/auth/types/auth.types.ts` |
| A link that leads away after the sign-in | Only addresses inside of the app are accepted as a target. | `isInternalPath()` in `src/lib/utils/url.ts` |
| Data of the last person on this device | Every sign-in and every sign-out empties the cache. | `startSession()` and `endSession()` in `src/features/auth/api/auth.queries.ts` |
| Someone leaves their screen | The app signs them out after the time that the server sets, with a warning before. | `src/features/auth/components/InactivityGuard.tsx` |
| Too many rights by accident | Nobody changes their own role, or gives away a right that they do not have. Before somebody becomes an admin, the app says what that means. | `src/lib/permissions.ts`, `src/features/users/utils/role-change.ts` |
| Work in the wrong system | With `VITE_PRODUCTION_URL`, every other address shows "Test" in the header. | `src/app/layouts/EnvironmentBadge.tsx` |
| Someone listens on the way to the API | An address without encryption stops the build. | `src/lib/env.schema.ts` |
| Tokens in the storage of the browser | ESLint rejects direct access to it, and to cookies. | `eslint.config.js` |
| Internal details in error messages | The text of a server failure (5xx) is never shown. | `src/lib/api/errors.ts` |
| Personal data in error reports | A report has neither the answer of the server nor the search in the address. Only an ID can be in it, as part of the path. | `src/lib/report-error.ts` |
| Secrets in the code | Variables are checked and documented, and Gitleaks searches every commit. | `src/lib/env.schema.ts`, `.github/workflows/security.yml` |
| Malicious or vulnerable packages | See [Dependencies](#dependencies). | `pnpm-workspace.yaml`, `.github/dependabot.yml` |

## Sessions

The server keeps the session and gives the browser a cookie with three flags:

| Flag           | Effect                                                                     |
| -------------- | -------------------------------------------------------------------------- |
| `HttpOnly`     | Scripts cannot read the cookie, not even injected ones.                    |
| `Secure`       | It is only sent over HTTPS.                                                |
| `SameSite=Lax` | Forms and scripts on other sites cannot send it along with their requests. |

- **CSRF.** `SameSite=Lax` stops most of these attacks. The server should also check the `Origin` header of every request that changes something, or ask for a token. The client can send one: see `getHeaders` in [Connecting a backend](API-INTEGRATION.md#signing-in).
- **The end of a session.** The server decides when a session ends and answers 401. The app then opens the sign-in page, forgets everything that it loaded, and returns to the same place afterwards.
- **Inactivity.** The server says how long somebody may leave the app alone: in the demo 15 minutes for admins, 30 for everyone else, and no limit for those of them who choose "Keep me signed in". All tabs count together. The server needs this limit as well, because a closed app cannot sign anyone out.
- **Passwords.** A new one needs at least 15 characters, the length that NIST recommends without a second factor. There are no rules about symbols, and password managers can fill in every field. A link to choose a new password carries its token behind `#`, so it is in no log.
- **Never keep tokens in `localStorage` or `sessionStorage`.** Every script on the page can read them. If your system needs a token in the browser, keep it in memory. See [Authentication boundaries](examples/security/authentication-boundaries.md).
- **Never log tokens, passwords or request headers.** `src/lib/report-error.ts` is the only place that reports errors. Connect a monitoring service there, and give it the report and not the error: an error can carry the answer of the server in `cause`. Many services also collect addresses, clicks and requests on their own. Turn off what you do not need.

The stores only save the theme, the width of the sidebar and display preferences. The time of the last click is saved as well, so that all tabs agree when somebody is gone. The demo data of the mock API is in `localStorage` as well. It is made up, and a build for a real API never stores it.

## Environment variables

Everything that starts with `VITE_` ends up in files that everyone can read. An address is fine, a password or a private key is not. If a service needs a secret key, call it from your server. See [Environment security](examples/security/environment-security.md).

`.env` files are ignored by Git, except `.env.example` and `.env.development`. Neither of them contains a secret.

If a secret was committed by accident, replace it at once at the service that issued it. Deleting the line is not enough, because it stays in the history.

## Security headers

`config/security-headers.ts` is the source. `vercel.json`, `netlify.toml` and the [nginx example](CI-CD.md#any-web-server) repeat the values, and a test compares them. `pnpm preview` and the end-to-end tests use the same headers, so a blocked file shows up before a release.

| Header | What it does | When to change it |
| --- | --- | --- |
| `Content-Security-Policy` | lists the servers that the page may load from | `connect-src` for an API on another domain, `img-src` for pictures from a storage service |
| `Strict-Transport-Security` | the browser uses only HTTPS for this host, for a year | Start with `max-age=86400` (a day) when you are not sure that the host will always have HTTPS. |
| `X-Content-Type-Options` | the browser does not guess file types | never |
| `X-Frame-Options` | other sites cannot put the app into a frame | together with `frame-ancestors`, when a site of yours has to embed it |
| `Referrer-Policy` | other sites see only the domain that people come from | rarely |
| `Permissions-Policy` | turns off camera, microphone and location | when a feature needs one of them |

- `style-src` contains `'unsafe-inline'`, because Radix UI and the toasts add style elements at runtime. Injected styles can change how a page looks, but they cannot run code. Scripts never get this permission, and a test makes sure of that.
- Each script from another company can do everything that your own code can. Add its address to `script-src` only when you trust it like a colleague.

## Dependencies

| Protection                                    | Where                                            |
| --------------------------------------------- | ------------------------------------------------ |
| Exact versions of every package               | `pnpm-lock.yaml`                                 |
| No version that is younger than a day         | `minimumReleaseAge` in `pnpm-workspace.yaml`     |
| No install scripts unless you allow them      | `allowBuilds` in `pnpm-workspace.yaml`           |
| A weekly search for known vulnerabilities     | `pnpm audit` in `.github/workflows/security.yml` |
| A check of the signatures of the registry     | `pnpm audit signatures`, in the same file        |
| No new package with a known vulnerability     | dependency review, in the same file              |
| Only licences that you have allowed           | `allow-licenses`, in the same file               |
| A list of all packages in every build         | `sbom` in `.github/workflows/ci.yml`             |
| Updates in small steps                        | `.github/dependabot.yml`                         |
| Workflow actions that cannot change unnoticed | pinned to a commit in `.github/workflows`        |

In a private repository, the dependency review and its list of licences need [a paid plan](CI-CD.md#private-repositories).

When `pnpm audit` reports something:

1. Update the package: `pnpm update <name>`.
2. If another package brings it in, run `pnpm audit --fix`. It adds an entry to `overrides` in `pnpm-workspace.yaml`. Remove the entry when the other package has caught up.
3. If there is no fix and the problem does not affect you, run `pnpm audit --ignore <GHSA-id>` and write the reason next to the new line in `pnpm-workspace.yaml`.

Before you add a package, ask whether a few lines of your own would do, and look at who maintains it. Every build also writes `licenses.md`, with the licences of the packages that people download with the app. Many of them ask you to pass this text on.

## Turn on in GitHub

In the settings of your organization: require two-factor sign-in for everyone. Whoever takes over the account of a developer can change the app for all of its users.

Under Settings > Advanced Security: Dependabot alerts and security updates, and secret scanning with push protection, which stops a secret before it reaches the repository. Leave the "default setup" of CodeQL off, because `.github/workflows/security.yml` already runs CodeQL. Some of this needs a paid plan for [private repositories](CI-CD.md#private-repositories).

## Before you go live

- [ ] The server checks every request, and you have tried it without the frontend, with every role.
- [ ] [The first super admin](PERMISSIONS.md#the-first-super-admin) exists, has a second factor, and is not the only one.
- [ ] Nobody can sign up alone, if this is a tool for your own team.
- [ ] The server limits sign-in attempts, ends sessions and writes the audit log.
- [ ] The session cookie is `HttpOnly`, `Secure` and `SameSite`.
- [ ] `VITE_ENABLE_API_MOCKING` is not set in production, and `VITE_PRODUCTION_URL` is right: the header shows neither "Demo" nor "Test".
- [ ] Dev and staging are closed to the public, and have no real data.
- [ ] `connect-src` lists your API and nothing else.
- [ ] The app works over HTTPS only.
- [ ] `pnpm audit` is clean.
- [ ] The monitoring service receives no personal data that it does not need.

## What nobody should expect

- A malicious browser extension or an infected device can see everything that the person sees.
- A package that turns malicious runs with all rights of the app. The measures above make this less likely, not impossible.
- Automatic checks find known patterns. They do not replace a review by a person, or a penetration test for an app with sensitive data.

## More

- [Roles and permissions](PERMISSIONS.md)
- [ISO/IEC 27001](ISO-27001.md)
- [Preventing XSS](examples/security/xss-prevention.md)
- [Environment security](examples/security/environment-security.md)
- [Authentication boundaries](examples/security/authentication-boundaries.md)
