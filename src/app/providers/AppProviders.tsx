import type { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { TooltipProvider } from '@/components/ui/tooltip';

import { QueryProvider } from './QueryProvider';
import { ThemeProvider } from './ThemeProvider';

interface AppProvidersProps {
  queryClient: QueryClient;
  children: ReactNode;
}

/** Everything that the whole app needs around it. State that belongs to one feature stays there. */
export function AppProviders({ queryClient, children }: AppProvidersProps) {
  return (
    <QueryProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>{children}</TooltipProvider>
      </ThemeProvider>
    </QueryProvider>
  );
}
