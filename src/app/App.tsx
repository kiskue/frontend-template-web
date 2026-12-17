import { RouterProvider } from '@tanstack/react-router';

import type { AppRuntime } from './createAppRuntime';
import { AppProviders } from './providers/AppProviders';

interface AppProps {
  runtime: AppRuntime;
}

export function App({ runtime: { queryClient, router } }: AppProps) {
  return (
    <AppProviders queryClient={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
