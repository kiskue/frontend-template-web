/** Keeps the values apart from those of other apps on the same address, such as localhost. */
const PREFIX = 'groundwork';

/** Everything that the app saves in localStorage. Never a token: every script on the page can read it. */
export const STORAGE_KEYS = {
  /** public/theme-init.js reads this key before the app starts. Change both together. */
  theme: `${PREFIX}.theme`,
  preferences: `${PREFIX}.preferences`,
  ui: `${PREFIX}.ui`,
  lastActivity: `${PREFIX}.last-activity`,
  /** Raise the number when the data gets another shape. The demo then starts with new samples. */
  mockApi: `${PREFIX}.mock-api.v4`,
} as const;
