import { http } from 'msw/http';

import type { HandlerOptions } from '../handler.types';
import { problem } from '../problem';

import { createAuditLogHandlers } from './audit-log.handlers';
import { createAuthHandlers } from './auth.handlers';
import { createDashboardHandlers } from './dashboard.handlers';
import { createUsersHandlers } from './users.handlers';

/**
 * The mock API. The dev server, Vitest and Playwright all use these handlers, so the demo and the
 * tests cannot disagree about how the server behaves.
 */
export function createHandlers(options: HandlerOptions) {
  return [
    ...createAuthHandlers(options),
    ...createUsersHandlers(options),
    ...createDashboardHandlers(options),
    ...createAuditLogHandlers(options),
    // Without this, the dev server would answer a mistyped path with index.html.
    http.all(`${options.baseUrl}/*`, ({ request }) =>
      problem(404, {
        code: 'unknown_endpoint',
        detail: `The mock API has no handler for ${request.method} ${new URL(request.url).pathname}`,
      }),
    ),
  ];
}
