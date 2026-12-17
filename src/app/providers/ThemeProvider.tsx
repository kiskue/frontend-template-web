import { useLayoutEffect, type ReactNode } from 'react';

import { useResolvedTheme } from '@/hooks/useResolvedTheme';

/**
 * Puts the current theme on <html>, where the design tokens pick it up. It provides no context:
 * components that need the theme read the store. public/theme-init.js does the same before the app
 * starts, so that the page does not flash in the wrong colors.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const resolvedTheme = useResolvedTheme();

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', resolvedTheme === 'dark');
  }, [resolvedTheme]);

  return children;
}
