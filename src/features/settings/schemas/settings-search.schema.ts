import { z } from 'zod';

export const SETTINGS_TABS = ['appearance', 'preferences'] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];

/** The open tab lives in the URL, so that a link or a reload leads back to it. */
export const settingsSearchSchema = z.object({
  tab: z.enum(SETTINGS_TABS).default('appearance').catch('appearance'),
});
