# CI/CD

These workflows in `.github/workflows` check, preview and publish the app:

| Workflow | Starts | Does |
| --- | --- | --- |
| `ci.yml` | for pull requests, `development` and `main` | checks the code, runs all tests and builds the app |
| `security.yml` | the same, and every Monday | looks for vulnerable packages, secrets and insecure code |
| `preview.yml` | for pull requests | puts the change online, with demo data |
| `deploy-dev-and-staging.yml` | when `ci.yml` has passed on `development` or on `main` | publishes the build to dev or to staging |
| `deploy-production.yml` | when a person starts it | publishes a build of `main` to production |

The first two work without any setup. The others do nothing until you [turn them on](#turn-it-on). `deploy.yml` has the steps that both deployments share, so it never starts by itself.

## From a change to production

```text
 feature/...  --pull request-->  development  --pull request-->  main  --by hand-->  production
                    |                 |                           |
                 preview             dev                       staging
```

| Environment | Shows | Data | Answers the question |
| --- | --- | --- | --- |
| preview | one pull request | demo data in the browser | Does this change do what it should? |
| dev | `development` | from the API of dev | Do all the changes work together? |
| staging | `main` | from the API of staging | Can this version go to production? |
| production | the commit that someone has chosen | the real data |  |

Only previews have demo data. Without an API, nobody can sign in to the other three.

1. Work on a branch such as `feature/product-list` or `fix/login-focus`.
2. Open a pull request to `development`. The checks run, and the preview gets its own address.
3. Merge it when the checks are green and somebody has reviewed it. CI runs once more, and the change goes to dev.
4. Open a pull request from `development` to `main` for a release. Merge it with a merge commit, and not with a squash: Git would otherwise forget that `main` already contains `development`. Then it goes to staging.
5. Test it on staging. No workflow knows whether somebody has done this. Then choose Actions > Deploy to production > Run workflow.

Sometimes a change goes to `main` first, such as a security update or the way back from a mistake. Afterwards, merge `main` into `development` with a pull request.

Staging and production get the same files, so you release what you have tested. Dev gets the build of `development`. All three use the same steps, and every deployment to staging is also a rehearsal. It works because nothing in the files depends on the environment: the app always asks `/api`, and each host passes that on to its own API.

Nobody should delete a customer because they thought they were on staging. Set [`VITE_PRODUCTION_URL`](#2-add-the-variables), and the header shows "Test" on every other address. Never copy real personal data to dev or staging. Those systems have more visitors and less protection. The deployments also ask search engines not to list them.

Keep `main` as the default branch. GitHub takes the workflow for dev and staging from there, and shows "Deploy to production" only when its file is there.

## The checks

| Check | On your computer | Fails when |
| --- | --- | --- |
| Code quality | `pnpm typecheck`, `pnpm lint`, `pnpm format:check` | a type, a rule or the formatting is wrong |
| Unit and integration tests | `pnpm test:coverage` | a test fails, or less than 85 % is covered |
| Production build | `pnpm build` | the build fails, or a variable is not valid |
| End-to-end tests | `pnpm test:e2e` | a journey fails in Chromium, Firefox or WebKit, the engine of Safari. Each has a check of its own. |
| Storybook | `pnpm build-storybook` | a story cannot be built |
| Dependency audit | `pnpm audit --prod`, `pnpm audit --audit-level=high`, `pnpm audit signatures` | a package is vulnerable or not genuine |
| Dependency review |  | a new package is vulnerable or has an unusual licence |
| Secret scan |  | a password or key is anywhere in the history |
| CodeQL result |  | the analysis cannot run. Findings are on the Security tab. |

Every run keeps its reports for 14 days, at the bottom of its page on GitHub: the coverage, the Playwright report, and the finished Storybook. When an end-to-end test fails, a second attempt follows, and the report has a recording of it. The list of all packages in the app (`sbom`) stays for 90 days. Save the one of each release somewhere else as well: it answers years later whether a vulnerable package was in there.

The end-to-end tests use the files of the "Production build" job, and the deployments publish the same files.

Does `pnpm audit signatures` warn that someone might have tampered with a package? Read the reason in its table first. "Failed to request" only means that the answer of the registry did not arrive. Run the check again.

## Set up the repository

Is the repository private? Then read [what that changes](#private-repositories) first.

### 1. Push the project

With "Use this template", the repository exists already, and only the second branch is missing:

```sh
git switch --create development
git push --set-upstream origin development
```

With a copied folder, create an empty repository on GitHub, without a README. Then push both branches:

```sh
git init --initial-branch=main
git add .
git commit -m "Start from frontend-template-web"
git branch development
git remote add origin https://github.com/YOUR-NAME/YOUR-APP.git
git push --set-upstream origin main development
```

### 2. Add the variables

Settings > Secrets and variables > Actions > Variables. These count for the whole repository. None of them is secret, and all of them are optional.

| Variable | Example | What it does |
| --- | --- | --- |
| `VITE_APP_NAME` | `Acme Admin` | the name in the interface |
| `VITE_PRODUCTION_URL` | `https://app.example.com` | marks every other address as a test system, and [names this one to search engines](SEO.md#name-the-real-address) |
| `VITE_API_TIMEOUT_MS` | `15000` | how long the app waits for an answer, in milliseconds |
| `HAS_CODE_SECURITY` | `true` | only for [private repositories](#private-repositories) |

`DEPLOY_PROVIDER` belongs here as well, but it [turns the deployments on](#turn-it-on). Add it last.

There is also `VITE_API_BASE_URL`, for an API on another address. Leave it out if you can. It becomes part of the files, so dev, staging and production would all use the same API, and a test would change real data.

### 3. Create the environments

Settings > Environments. Create `preview`, `dev`, `staging` and `production`. Each has variables of its own. The environment `preview` needs only the first one:

| Variable | In `staging`, for example | What it does |
| --- | --- | --- |
| `ENVIRONMENT_NAME` | `staging` | proves that somebody has set up this environment |
| `SITE_URL` | `https://staging.example.com` | a link on GitHub, and a check that the site answers. Optional. |
| `API_URL` | `https://api.staging.example.com/v1` | for Vercel and Netlify: takes the place of `/api`. A request to `/api/users` goes to `https://api.staging.example.com/v1/users`. |
| `SSH_TARGET` | `deploy@example.com:/var/www/staging` | only for `static`: the account, the server and the folder |

Without the right `ENVIRONMENT_NAME`, a deployment stops. GitHub creates a missing environment by itself, empty and without protection. A typing error could otherwise send a test to production.

Then protect them:

- For `dev`, `staging` and `production`, open "Deployment branches and tags" and allow only `main`. That is also right for `dev`: GitHub runs its deployment on the default branch, although it publishes `development`.
- For `production`, turn on "Required reviewers" and "Prevent self-review". Whoever starts a release then needs a second person to approve it, for up to 30 days. Do not let administrators bypass these rules.

Do you work alone? Then leave out "Prevent self-review", and the approvals in the next step. Nobody could give them. Keep everything else.

### 4. Protect the branches

Settings > Rules > Rulesets. Create a ruleset for `main` and `development`:

- Require a pull request with at least one approval, also from the code owners. Write their names into `.github/CODEOWNERS` first. They decide about sign-in, permissions, packages and these workflows.
- Dismiss an approval when new commits arrive, and require that someone else approves the last one. Otherwise anybody could add a line after the review.
- Require the checks: `Code quality`, `Unit and integration tests`, `Production build`, `End-to-end tests (chromium)`, `End-to-end tests (firefox)`, `End-to-end tests (webkit)`, `Storybook`, `Dependency audit`, `Dependency review`, `Secret scan`, `CodeQL result`. Leave "Require branches to be up to date before merging" off: after a release, `main` has a merge commit that `development` does not have, and the next release could not start.
- Where CodeQL runs, turn on "Require code scanning results" for it as well. "CodeQL result" only says that the analysis has finished. This rule holds back a pull request that adds an insecure line.
- Block force pushes.
- Leave the list of people who can bypass the rules empty.

A check that was skipped counts as passed, so the list of checks also works for private repositories.

### 5. Turn on the security features

See [Security](SECURITY.md#turn-on-in-github).

## Set up the deployment

The deployment workflows follow the documentation of the providers, but this template has never been published with them. Try the first deployment with a test project, and watch it.

Store credentials as secrets of the environments: never as variables, never for the whole repository, and never in the code. Each environment gets its own, so nobody reaches production with the ones of dev. Building the app runs code from hundreds of packages, so it happens on a machine without credentials. Another machine receives the finished files and publishes them.

Choose one of the three ways, then turn it on.

### Vercel

Each environment is a project of its own, for example `acme-dev`, `acme-staging` and `acme`.

1. Run `pnpm dlx vercel link` on your computer and create the first project. Answer "no" when it offers to connect the Git repository. The command writes two IDs to `.vercel/project.json`, which Git ignores. Write them down, delete the folder `.vercel`, and do the same for the other two.
2. Create a [token for each project](https://vercel.com/docs/accounts/access-tokens) that is limited to it.
3. Add the secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` to each environment. The environment `preview` gets the ones of dev.

Good to know:

- Do not connect the repository later either. Vercel would publish every push on its own, before your checks have finished. The `VITE_` values belong in GitHub and not in Vercel, because GitHub builds the app.
- Vercel allows its free plan only for [personal projects that are not commercial](https://vercel.com/legal/terms). For a private repository it also checks who wrote the commit. This person has to belong to your team there, and on the free plan that is only you.
- People who open a preview may have to sign in to Vercel. You decide this in each project, under Settings > Deployment Protection.

### Netlify

Each environment is a site of its own.

1. Run `pnpm dlx --package=netlify-cli netlify sites:create` on your computer, once for each environment. It shows the ID of the new site.
2. Create a personal access token in the settings of your Netlify account.
3. Add the secrets `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` to each environment. The environment `preview` gets the ones of dev.

Good to know:

- Do not link the repository in Netlify. It would publish every push on its own.
- A personal access token is valid for the whole account. Create the site of production in a second account, so that the credentials of dev cannot reach it. The tool of Netlify also brings many packages without fixed versions to the machine that has the token.
- Every deployment to dev, staging or production costs [15 of the 300 credits](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/) that the free plan has each month. Previews cost none. Without credits, Netlify pauses all sites of the account.
- Netlify shows a new site only to you at first. After the first deployment, choose Project configuration > General > Visitor access > Project visibility > Make public. Add `SITE_URL` after that, because the check of the address cannot sign in.

### Any web server

This works for every server with `rsync` that GitHub can reach with SSH on port 22. For another port, add `--rsh='ssh -p 2222'` to `upload` in `deploy.yml`, and `-p 2222` to the command in step 2. Each environment has its own folder, or better its own server. There are no previews in this case. Do these steps once for each environment:

1. Create a key that is only used for this, in a folder outside of the project: `ssh-keygen -t ed25519 -f deploy_key`. Leave the passphrase empty, because nobody can type it later. Add the public part, `deploy_key.pub`, to `~/.ssh/authorized_keys` of an account on the server that can only write to the folder of the app.
2. Run `ssh-keyscan -t ed25519 example.com`, on Windows in Git Bash, and compare the result with the real key of the server. It makes sure that the workflow talks to the right one.
3. Add the content of `deploy_key` as the secret `SSH_PRIVATE_KEY`, and the result of step 2 as `SSH_KNOWN_HOSTS`. Then delete both files of the key from your computer.
4. Set the variable `SSH_TARGET` of the environment.

The server has to do four things: answer unknown addresses with `index.html`, answer missing files in `/assets/` with 404, send the security headers, and let browsers keep the assets. In nginx it looks like this:

```nginx
server {
  listen 443 ssl;
  server_name app.example.com;
  ssl_certificate /etc/letsencrypt/live/app.example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/app.example.com/privkey.pem;

  root /var/www/app;
  gzip on;
  gzip_types text/css text/javascript application/javascript application/json image/svg+xml;

  # Repeats config/security-headers.ts. A unit test fails when the two differ.
  add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'" always;
  add_header Permissions-Policy "camera=(), geolocation=(), microphone=()" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;
  add_header Strict-Transport-Security "max-age=31536000" always;
  add_header X-Content-Type-Options "nosniff" always;
  add_header X-Frame-Options "DENY" always;

  # Every address belongs to the router of the app. Browsers ask for a new version each time.
  location / {
    try_files $uri /index.html;
    expires -1;
  }

  # The names of these files change with their content, so browsers can keep them for a year.
  # Do not write add_header in here: nginx would then leave out all of the headers above.
  location /assets/ {
    try_files $uri =404;
    expires 1y;
  }

  # Passes the requests of the app on to the API, so that the browser sees a single origin. The API
  # gets /api/users. With a slash after the port, it would get /users.
  location /api/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    # For the audit log. Replaces an address that a visitor has made up.
    proxy_set_header X-Forwarded-For $remote_addr;
  }
}
```

Change the names and paths, and run `nginx -t` before you reload the server. Dev and staging need the same block, each with its own name, folder and API, and one more line next to the other headers. It asks search engines not to list them:

```nginx
add_header X-Robots-Tag "noindex" always;
```

The workflow never deletes old files in `assets`, because open tabs may still need them. They add up slowly. Clean up now and then, and keep every file that is also in the current `dist/assets`.

For storage services such as S3 or Azure Blob Storage, replace the two `rsync` commands in `deploy.yml` with the tool of the provider, and keep their order.

### Turn it on

1. Add the variable `DEPLOY_PROVIDER` to the repository: `vercel`, `netlify` or `static`.
2. Publish dev: choose Actions > CI, open the newest run on `development`, and choose Re-run all jobs. The deployment follows by itself.
3. Do the same with the newest run on `main`, for staging.
4. Start "Deploy to production".

Do this before you open the first pull request. Vercel publishes the first deployment of a project at its main address, so a preview fails until there is one.

## What all hosts have in common

An unknown address such as `/dashboard/typo` is answered with status 200 and the app, which then shows its "not found" page. Static hosting cannot know which addresses exist.

On Vercel and Netlify, browsers ask each time whether an asset has changed. Do not add a longer `Cache-Control` for `/assets/` there: both hosts choose the headers before they look for the file, so it would also apply to a missing one. A browser would remember for a year that the file is missing, even after you have gone back to the version that contains it. The nginx example does not have this problem.

Let other websites read your files only when you need it. The rules for that (CORS) usually add `Vary: Origin` to each answer, and Safari then loads the font twice.

With `API_URL`, Vercel and Netlify stand between the browser and the API. The API has to send `Cache-Control: no-store` with everything that is personal. The workflow tells Vercel never to keep an answer, but Netlify keeps one when the API allows it. Netlify also gives up when an answer takes longer than 26 seconds.

Dev and staging are not for the public. Put them behind a sign-in of the host: "Deployment Protection" at Vercel, "Password Protection" at Netlify, `auth_basic` on your own server. Some of these need a paid plan. Leave out their `SITE_URL` in this case, because the check at the end of a deployment has no password.

## Publish again, or go back

- **Again:** start "Deploy to production" once more.
- **Back to an older version:** start it with the full ID of the last good commit. Take it from a green run on `main` under Actions > CI, because only those commits have a build. GitHub keeps each build for 30 days.
- **A newer release while an older one waits for its approval:** reject the older one. Only one deployment runs at a time, so the newer one stands in line behind it.
- **Faster, on the site of the provider:** Vercel and Netlify can go back to an older deployment as well, Vercel on the free plan only to the one before. It then holds back every new release until you promote one with `pnpm dlx vercel promote ADDRESS`. At Netlify, a locked deployment stops new releases until you unlock it.
- Then revert the commit on `main`, and merge `main` into `development`, both with a pull request. Otherwise the next release brings the mistake back.

## Private repositories

Some features of GitHub depend on the plan:

| Feature | Private repositories need | Without it |
| --- | --- | --- |
| CodeQL, dependency review | GitHub Code Security (Team or Enterprise) | The jobs are skipped. With it, set the variable `HAS_CODE_SECURITY` to `true`. |
| Secret scanning with push protection | GitHub Secret Protection (Team or Enterprise) | The "Secret scan" job still searches every commit, after the push. |
| Protected branches | Pro, Team or Enterprise | Agree on the rules in your team. |
| Environments | Pro, Team or Enterprise | Only production works. See below. |
| Required reviewers for a deployment | Enterprise | Whoever may write to the repository can start a release alone. |

Without environments, GitHub cannot tell the settings of dev, staging and production apart. Delete `deploy-dev-and-staging.yml` and `preview.yml`, and add the variables and secrets of production to the repository, with `ENVIRONMENT_NAME` set to `production`. Everybody who may push to the repository can then read these secrets, so keep this group small. Two more places have to follow:

- Take `preview.yml` out of the rows 8.30 and 8.33 in [ISO 27001](ISO-27001.md). A test fails when a document names a missing file.
- Leave out steps 2 and 3 of [Turn it on](#turn-it-on).

Without required reviewers, the approval of the pull request to `main` is the approval of the release. Make sure that nobody can push to `main` directly.

Private repositories also pay for the time of the checks, beyond [what is included every month](https://docs.github.com/en/billing/concepts/product-billing/github-actions). In December 2026, the checks of one push took 12 minutes of machine time, half of it for the browser tests. That was in a public repository. The computers for private ones [have half as many processors](https://docs.github.com/en/actions/reference/runners/github-hosted-runners), so expect more. When the included time is used up and no payment method is stored, nothing runs any more, not even a release.

## Keep it up to date

Dependabot opens pull requests for packages and actions every week. They go to `development`, like every other change. Only security updates go to `main`, because GitHub allows nothing else for them. Four versions are not on its list, so look at them now and then: `packageManager` in `package.json`, `GITLEAKS_IMAGE` in `security.yml`, and `VERCEL_VERSION` and `NETLIFY_VERSION` in `preview.yml` and `deploy.yml`.

When no pull requests for packages arrive, read the log under Insights > Dependency graph > Dependabot. In December 2026, Dependabot [could only work with one version of pnpm 12](https://github.com/dependabot/dependabot-core/issues/17187), the one that GitHub had installed for it. `pnpm outdated` and `pnpm audit` show the same updates on your computer.

In a public repository, GitHub turns off the weekly security check after 60 days without activity. Turn it on again under Actions > Security.

Actions are pinned to a commit and not to a tag. Someone who takes over an action can move a tag, but not a commit. The version is in the comment next to it, and Dependabot updates both.

Node.js has its version in three places: `.nvmrc`, `engines` in `package.json`, and the major version of `@types/node`.
