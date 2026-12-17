import type { Decorator } from '@storybook/react-vite';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';

/** For components that contain links. It pretends that the browser is at `path`. */
export function withRouter(path = '/'): Decorator {
  return (Story) => {
    const router = createRouter({
      routeTree: createRootRoute({ component: Story }),
      history: createMemoryHistory({ initialEntries: [path] }),
    });

    return <RouterProvider router={router} />;
  };
}
