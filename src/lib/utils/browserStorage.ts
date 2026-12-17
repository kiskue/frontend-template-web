/**
 * localStorage that never throws. Browsers refuse access when someone blocks cookies, and they
 * refuse to save when there is no space left. The app then works as usual, but forgets these values
 * when its page is closed.
 */
export const browserStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // The value that is still there would be wrong from now on.
      browserStorage.removeItem(key);
    }
  },

  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Without access there is nothing to remove.
    }
  },
};
