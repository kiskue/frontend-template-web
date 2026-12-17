import { ThemeMenu } from '@/components/shared/ThemeMenu';
import { useThemeStore } from '@/stores/theme.store';

/** The theme menu with the theme store plugged in. Every layout has one in its header. */
export function ConnectedThemeMenu() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return <ThemeMenu theme={theme} onThemeChange={setTheme} />;
}
