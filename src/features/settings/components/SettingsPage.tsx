import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { SETTINGS_TABS, type SettingsTab } from '../schemas/settings-search.schema';

import { AppearanceSettings } from './AppearanceSettings';
import { PreferenceSettings } from './PreferenceSettings';
import { RestoreDefaultsButton } from './RestoreDefaultsButton';

interface SettingsPageProps {
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
}

export function SettingsPage({ tab, onTabChange }: SettingsPageProps) {
  function handleTabChange(value: string) {
    const nextTab = SETTINGS_TABS.find((candidate) => candidate === value);
    if (nextTab) onTabChange(nextTab);
  }

  return (
    <PageContainer width="narrow">
      <PageHeader
        title="Settings"
        description="Changes apply right away and are saved on this device."
        actions={<RestoreDefaultsButton />}
      />
      <Tabs value={tab} onValueChange={handleTabChange} className="gap-6">
        <TabsList>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="preferences">Tables and dates</TabsTrigger>
        </TabsList>
        <TabsContent value="appearance" className="flex flex-col gap-6">
          <AppearanceSettings />
        </TabsContent>
        <TabsContent value="preferences" className="flex flex-col gap-6">
          <PreferenceSettings />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
