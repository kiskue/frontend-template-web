import { createMemoryHistory } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { App } from '@/app/App';
import { createAppRuntime } from '@/app/createAppRuntime';
import type { UserRole } from '@/lib/permissions';
import { createMockDatabase } from '@/mocks/database';
import { createHandlers } from '@/mocks/handlers';

import { server } from './server';
import { signInAs } from './signInAs';

interface RenderAppOptions {
  /** The address to open, search parameters included. */
  path?: string;
  isSignedIn?: boolean;
  /** The role of the person who is signed in. */
  role?: UserRole;
}

/** Renders the whole app against its own copy of the mock API, as someone would see it. */
export function renderApp({
  path = '/',
  isSignedIn = true,
  role = 'super_admin',
}: RenderAppOptions = {}) {
  const database = createMockDatabase();
  server.use(...createHandlers({ baseUrl: '/api', database }));
  if (isSignedIn) signInAs(database, role);

  const runtime = createAppRuntime(createMemoryHistory({ initialEntries: [path] }));
  render(<App runtime={runtime} />);

  return { ...runtime, database, user: userEvent.setup() };
}
