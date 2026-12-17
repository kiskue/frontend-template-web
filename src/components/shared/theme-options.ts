import { MonitorIcon, MoonIcon, SunIcon, type LucideIcon } from 'lucide-react';

import type { Theme } from '@/constants/themes';

interface ThemeOption {
  value: Theme;
  label: string;
  icon: LucideIcon;
}

/** How each theme is presented, in the header menu and in the settings. */
export const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'light', label: 'Light', icon: SunIcon },
  { value: 'dark', label: 'Dark', icon: MoonIcon },
  { value: 'system', label: 'Same as device', icon: MonitorIcon },
];
