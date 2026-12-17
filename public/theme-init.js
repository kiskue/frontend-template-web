/*
 * Sets the theme before the first paint, so that the page does not flash in the wrong colors.
 * The app cannot do this, because it starts after the browser has drawn the page. This is a file and
 * not an inline script, so that the Content-Security-Policy can forbid inline scripts.
 *
 * It reads what src/stores/theme.store.ts saves. A test checks that the two agree.
 */
(() => {
  let theme = 'system';

  try {
    const savedState = JSON.parse(localStorage.getItem('groundwork.theme') ?? 'null');
    theme = savedState?.state?.theme ?? theme;
  } catch {
    // Storage is blocked or damaged. The theme of the device is a good default.
  }

  const isDarkPreferred = matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme !== 'light' && isDarkPreferred);
  document.documentElement.classList.toggle('dark', isDark);
})();
