import { useThemeStore } from '@/stores/theme.store';

import { useMediaQuery } from './useMediaQuery';

/** Returns the theme on screen: the "system" setting is resolved to what the device prefers. */
export function useResolvedTheme(): 'light' | 'dark' {
  const theme = useThemeStore((state) => state.theme);
  const isDarkPreferred = useMediaQuery('(prefers-color-scheme: dark)');

  if (theme !== 'system') return theme;

  return isDarkPreferred ? 'dark' : 'light';
}
