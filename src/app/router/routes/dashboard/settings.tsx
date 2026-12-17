import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { SettingsPage, settingsSearchSchema } from '@/features/settings';

export const Route = createFileRoute('/dashboard/settings')({
  validateSearch: settingsSearchSchema,
  search: { middlewares: [stripSearchParams(settingsSearchSchema.parse({}))] },
  staticData: { breadcrumb: 'Settings' },
  head: () => createPageTitle('Settings'),
  component: SettingsRoute,
});

function SettingsRoute() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <SettingsPage
      tab={tab}
      onTabChange={(nextTab) => void navigate({ search: { tab: nextTab }, replace: true })}
    />
  );
}
