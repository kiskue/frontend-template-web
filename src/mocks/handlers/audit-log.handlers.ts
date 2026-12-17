import { http, HttpResponse } from 'msw/http';

import type { AuditEntry } from '@/features/audit-log';

import type { HandlerOptions } from '../handler.types';
import { paginate } from '../paginate';
import { requireUser } from '../session';

function filterEntries(entries: readonly AuditEntry[], params: URLSearchParams): AuditEntry[] {
  const search = params.get('search')?.toLowerCase() ?? '';
  const outcome = params.get('outcome');

  return entries.filter(
    ({ actor, target, outcome: entryOutcome }) =>
      (outcome === null || entryOutcome === outcome) &&
      (search === '' ||
        [actor, target].some((person) => person?.name.toLowerCase().includes(search))),
  );
}

/** There is only a GET: nobody can add, change or delete an entry from outside. */
export function createAuditLogHandlers({ baseUrl, database }: HandlerOptions) {
  return [
    http.get(`${baseUrl}/audit-log`, ({ request }) => {
      requireUser(database, 'audit-log:view');
      const { searchParams } = new URL(request.url);
      const matches = filterEntries(database.read().auditLog, searchParams);

      return HttpResponse.json(paginate(matches, searchParams));
    }),
  ];
}
