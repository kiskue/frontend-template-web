# Roles and permissions

The template has a sign-in and four roles. Use them as they are, give them other names, or add your own.

## Who may do what

| Task                                             | Super admin | Admin | Editor | Viewer |
| ------------------------------------------------ | ----------- | ----- | ------ | ------ |
| Open the dashboard, change their own settings    | yes         | yes   | yes    | yes    |
| See all users                                    | yes         | yes   | no     | no     |
| Add, change, suspend and delete editors, viewers | yes         | yes   | no     | no     |
| The same for admins and super admins             | yes         | no    | no     | no     |
| Make someone an admin or a super admin           | yes         | no    | no     | no     |
| Read the audit log                               | yes         | no    | no     | no     |

Nobody can change their own role, suspend themselves or delete their own account. So nobody gives themselves more rights, and the last super admin cannot lock everyone out with a wrong click.

Editors and viewers have the same rights at first. The difference begins with your own features: an editor changes content, a viewer reads it.

To try a role, choose one on the sign-in page. The four demo accounts accept any password, and they exist only in the mock API.

## One file has the rules

`src/lib/permissions.ts` says who may do what. Pages, buttons, the navigation and the mock API all ask this file:

```ts
// src/lib/permissions.ts
const PERMISSIONS_BY_ROLE: Record<UserRole, readonly Permission[]> = {
  super_admin: ['users:manage', 'admins:manage', 'audit-log:view'],
  admin: ['users:manage'],
  editor: [],
  viewer: [],
};
```

**These rules make the app pleasant, and not safe.** They hide what would fail anyway. Everyone can change the code in their own browser, so [your server](#what-your-server-has-to-do) has to check the same rules with every request.

## Protect a page

The route asks for the permission, and says what to show without it:

```tsx
// src/app/router/routes/dashboard/audit-log.tsx
  beforeLoad: ({ context: { session } }) => requirePermission(session, 'audit-log:view'),
  // ...
  notFoundComponent: RouteForbidden,
```

The router then loads no data for the page. The address stays, so people can ask for access and reload. A `route.tsx` in a folder protects all pages in it, as in `src/app/router/routes/dashboard/users/route.tsx`.

Use the same permission for the entry in the navigation. The entry disappears for everyone who cannot open the page:

```ts
// src/app/config/navigation.ts
  {
    label: 'Audit log',
    icon: ScrollTextIcon,
    to: '/dashboard/audit-log',
    permission: 'audit-log:view',
  },
```

## Hide a part of a page

The route knows who is signed in. It turns the permission into a plain prop, and the page shows the recent activity only with it:

```tsx
// src/app/router/routes/dashboard/index.tsx
return <DashboardPage canManageUsers={hasPermission(role, 'users:manage')} />;
```

- **Ask for a permission, never for a role.** `role === 'admin'` is wrong as soon as there is a fifth role.
- **Load nothing that stays hidden.** The same route starts the request for the activity only for people who may see it.
- **Hide what somebody will never need. Explain what they might miss.** Admins see other admins in the list, but the actions are gray, and the details page says who can change the account.

## Add a permission

1. Add it to the type `Permission` in `src/lib/permissions.ts`. Name what somebody does, such as `products:edit`, and write a comment that says what it includes.
2. Give it to roles in `PERMISSIONS_BY_ROLE`.
3. Ask for it in the route, in the navigation and around the buttons.
4. Check it on the server. In the mock API, this is the second argument of `requireUser(database, 'products:edit')`.
5. Test the page with a role that has the permission and with one that does not.

## Add a role, or change a name

- **Another name:** change `ROLE_LABELS`. The rest of the app uses the key, which people only see in the audit log. A few sentences name a role as well: in `src/features/users/components/UserDetailsPage.tsx`, in `src/features/users/utils/role-change.ts`, and on the start page, `src/features/home/components/HomePage.tsx`.
- **Another role:** add it to `USER_ROLES`, from the most to the least powerful. The compiler then names every place that needs to know it: its name, its rights and its demo account. The mock API creates the person for this account by itself.

Nobody can give away a right that they do not have. If admins should manage a new role, they need all of its rights themselves.

Publish the app first, and let the server use the role afterwards. Somebody with an unknown role can sign in, but only with the rights of a viewer. The list of users and the figures on the dashboard even stay closed until the app knows the role, because they would have to show something wrong.

## When a role changes while the app is open

The server counts, so its next answer does as well. When it refuses a request with 403, the app asks for the session again. With the new role, buttons and entries in the navigation disappear, and a page that is now off limits closes. The same happens when somebody returns to the tab later.

## What your server has to do

- **Check every request**, with the role from its own database. A role that the browser sends is worth nothing.
- **Forbid by default.** An address that nobody thought of should be closed.
- **Follow the same rules as the table above**, also those about the own account and about the new role: an admin must not be able to make anyone an admin, not even with a request that the app never sends.
- **Take only the fields that may change.** A request can contain any field, such as the ID or the date of creation.
- **Keep one super admin.** Two of them can remove each other in the same second. Count the rest in the same transaction that makes the change, and refuse it when nobody would be left.
- **Count a change at once.** Read the role and the status with every request, or end the sessions of the person.
- **Answer 403** to people who are signed in but not allowed. A 401 would send them to the sign-in page.
- **Write it down.** Every new role, suspension and refused request belongs in the [audit log](API-INTEGRATION.md#audit-log).

The mock API does all of this except the transaction. `tests/unit/mocks/handlers.test.ts` shows the cases that your server should pass as well.

## The first super admin

Somebody has to be the first, and the app offers no way to do this on purpose:

1. Create the account with a script on the server, once. Never through the registration, and never with a password that is written down in the code or in a guide. Everyone who registers becomes a viewer.
2. Let the script send a link to choose a password, the same as for a forgotten one.
3. Ask for a second factor before this account can do anything.
4. Make a second person a super admin. If one of them is ill or leaves, the other one can still act, and each can see in the audit log what the other does.

After that, keep the circle small. Give people an extra account for this work, so that they do not read their mail with it. Let somebody else approve a new admin, set an end date where you can, and go through the list at least once a year. The users page has a filter for the role.

## When the server sends permissions

Some servers send a list of permissions instead of a role. Add the list to `src/features/auth/schemas/session.schema.ts`, and let `hasPermission()` take this list in place of the role. The compiler then names every call that still passes a role. What the calls ask for stays the same.

## Test it

```tsx
// tests/integration/permissions.test.tsx
renderApp({ path: '/dashboard', role: 'editor' });
```

In the end-to-end tests, the role is an option:

```ts
// tests/e2e/permissions.spec.ts
test.use({ role: 'editor' });
```

Without it, both kinds of tests use a super admin.
