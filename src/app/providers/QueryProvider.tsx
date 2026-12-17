import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import type { ReactNode } from 'react';

interface QueryProviderProps {
  client: QueryClient;
  children: ReactNode;
}

export function QueryProvider({ client, children }: QueryProviderProps) {
  return (
    <QueryClientProvider client={client}>
      {children}
      {import.meta.env.MODE === 'development' && (
        // Above the navigation at the bottom of a phone. The button would cover a part of it.
        <div
          style={{
            position: 'fixed',
            right: 12,
            bottom: 'calc(var(--bottom-inset) + 12px)',
            zIndex: 99999,
          }}
        >
          <ReactQueryDevtools buttonPosition="relative" />
        </div>
      )}
    </QueryClientProvider>
  );
}
