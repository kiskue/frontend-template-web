export const THEMES = ['light', 'dark', 'system'] as const;

/** "system" follows the setting of the device. */
export type Theme = (typeof THEMES)[number];
