import { ToggleField } from '@/components/forms/ToggleField';
import { THEME_OPTIONS } from '@/components/shared/theme-options';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { useThemeStore } from '@/stores/theme.store';
import { useUiStore } from '@/stores/ui.store';

import { SettingsSection } from './SettingsSection';

export function AppearanceSettings() {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const isSidebarCollapsed = useUiStore((state) => state.isSidebarCollapsed);
  const setSidebarCollapsed = useUiStore((state) => state.setSidebarCollapsed);

  function handleThemeChange(value: string) {
    const nextTheme = THEME_OPTIONS.find((option) => option.value === value)?.value;
    if (nextTheme) setTheme(nextTheme);
  }

  return (
    <>
      <SettingsSection title="Theme">
        <RadioGroup
          value={theme}
          onValueChange={handleThemeChange}
          aria-label="Theme"
          className="sm:grid-cols-3"
        >
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
            <Label
              key={value}
              className="flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 font-normal has-data-checked:border-primary has-data-checked:bg-accent"
            >
              <RadioGroupItem value={value} />
              <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
              {label}
            </Label>
          ))}
        </RadioGroup>
      </SettingsSection>

      <SettingsSection title="Sidebar">
        <ToggleField
          label="Collapse the sidebar"
          description="Shows icons without labels. This applies to large screens."
        >
          {(controlProps) => (
            <Switch
              checked={isSidebarCollapsed}
              onCheckedChange={setSidebarCollapsed}
              {...controlProps}
            />
          )}
        </ToggleField>
      </SettingsSection>
    </>
  );
}
