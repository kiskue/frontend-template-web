import { noop } from '@tanstack/react-query';
import { createFileRoute, stripSearchParams } from '@tanstack/react-router';

import { createPageTitle } from '@/app/router/createPageTitle';
import { requirePermission } from '@/app/router/requirePermission';
import { RouteForbidden } from '@/app/router/RouteForbidden';
import { useListPage } from '@/app/router/useListPage';
import {
  AuditLogPage,
  auditLogQueryOptions,
  auditLogSearchSchema,
  type AuditLogSearch,
} from '@/features/audit-log';
import { usePreferencesStore } from '@/stores/preferences.store';

export const Route = createFileRoute('/dashboard/audit-log')({
  validateSearch: auditLogSearchSchema,
  search: { middlewares: [stripSearchParams(auditLogSearchSchema.parse({}))] },
  loaderDeps: ({ search }) => search,
  beforeLoad: ({ context: { session } }) => requirePermission(session, 'audit-log:view'),
  loader: ({ context: { queryClient }, deps }) => {
    const { pageSize } = usePreferencesStore.getState();
    void queryClient.query(auditLogQueryOptions({ ...deps, pageSize })).catch(noop);
  },
  staticData: { breadcrumb: 'Audit log' },
  head: () => createPageTitle('Audit log'),
  notFoundComponent: RouteForbidden,
  component: AuditLogRoute,
});

function AuditLogRoute() {
  const navigate = Route.useNavigate();
  const listProps = useListPage<AuditLogSearch>((update) => navigate(update));

  return <AuditLogPage search={Route.useSearch()} {...listProps} />;
}
