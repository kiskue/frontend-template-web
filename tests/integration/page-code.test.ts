import { createMemoryHistory } from '@tanstack/react-router';
import { describe, expect, it, vi } from 'vitest';

import { createAppRuntime } from '@/app/createAppRuntime';
import { loadPageCode } from '@/app/router/loadPageCode';

function openAddress(path: string) {
  const { router } = createAppRuntime(createMemoryHistory({ initialEntries: [path] }));

  return { router, loadRouteChunk: vi.spyOn(router, 'loadRouteChunk') };
}

// tests/e2e/loading.spec.ts checks that the browser really gets the files earlier.
describe('the code of the first page', () => {
  it.each([
    [
      '/dashboard/users?page=2',
      ['__root__', '/dashboard', '/dashboard/users', '/dashboard/users/'],
    ],
    ['/login', ['__root__', '/_auth', '/_auth/login']],
    // An address without a page has the small one that says so.
    ['/typo', ['__root__', '/_main', '/_main/$']],
  ])('is loaded at once for %s, and nothing else', (path, routeIds) => {
    const { router, loadRouteChunk } = openAddress(path);

    loadPageCode(router);

    expect(loadRouteChunk.mock.calls.map(([route]) => route.id as string)).toEqual(routeIds);
  });

  it('may fail, because the router tries again', async () => {
    const { router } = openAddress('/login');
    // Not a spy, because a spy would take care of the error itself.
    router.loadRouteChunk = () => Promise.reject(new Error('The connection was lost'));

    expect(() => loadPageCode(router)).not.toThrow();
    // Vitest fails when nobody has taken care of an error in a promise by now.
    await new Promise((resolve) => setTimeout(resolve));
  });
});
