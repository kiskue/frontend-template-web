import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

import { describe, expect, it } from 'vitest';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import type { Theme } from '@/constants/themes';
import { useThemeStore } from '@/stores/theme.store';
import { setMediaQuery } from '@tests/support/media-queries';

const script = readFileSync('public/theme-init.js', 'utf8');

/** Runs the script the way the browser does before the app starts. */
function isDarkAfterLoading(): boolean {
  runInThisContext(script);

  return document.documentElement.classList.contains('dark');
}

describe('theme-init.js', () => {
  it.each<[Theme, isDeviceDark: boolean, isDark: boolean]>([
    ['dark', false, true],
    ['light', true, false],
    ['system', true, true],
    ['system', false, false],
  ])('understands what the store saves for "%s"', (theme, isDeviceDark, isDark) => {
    setMediaQuery('(prefers-color-scheme: dark)', isDeviceDark);
    useThemeStore.getState().setTheme(theme);

    expect(isDarkAfterLoading()).toBe(isDark);
  });

  it('survives damaged storage', () => {
    localStorage.setItem(STORAGE_KEYS.theme, '{broken');
    setMediaQuery('(prefers-color-scheme: dark)', true);

    expect(isDarkAfterLoading()).toBe(true);
  });
});
