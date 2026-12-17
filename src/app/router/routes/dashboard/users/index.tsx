import { noop } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { useCurrentUser } from '@/app/router/useCurrentUser';
import { useListPage } from '@/app/router/useListPage';
import { UsersPage, userSearchSchema, usersQueryOptions, type UserSearch } from '@/features/users';
import { usePreferencesStore } from '@/stores/preferences.store';

export const Route = createFileRoute('/dashboard/users/')({
  validateSearch: userSearchSchema,
  // Keeps default values out of the URL: "/users" instead of "/users?page=1&sort=createdAt&...".
  search: { middlewares: [stripSearchParams(userSearchSchema.parse({}))] },
  loaderDeps: ({ search }) => search,
  // Starts the request, but does not wait for it: the table shows placeholders.
  loader: ({ context: { queryClient }, deps }) => {
    const { pageSize } = usePreferencesStore.getState();
    void queryClient.query(usersQueryOptions({ ...deps, pageSize })).catch(noop);
  },
  head: () => createPageTitle('Users'),
  component: UsersRoute,
});

function UsersRoute() {
  const navigate = Route.useNavigate();
  const listProps = useListPage<UserSearch>((update) => navigate(update));
  const currentUser = useCurrentUser();

  return <UsersPage search={Route.useSearch()} currentUser={currentUser} {...listProps} />;
}
