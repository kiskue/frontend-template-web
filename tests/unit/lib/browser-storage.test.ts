import { afterEach, describe, expect, it, vi } from 'vitest';

import { browserStorage } from '@/lib/utils/browserStorage';

afterEach(() => vi.restoreAllMocks());

describe('browserStorage', () => {
  it('reads what it wrote', () => {
    browserStorage.setItem('key', 'value');

    expect(browserStorage.getItem('key')).toBe('value');

    browserStorage.removeItem('key');
    expect(browserStorage.getItem('key')).toBeNull();
  });

  it('behaves like an empty storage when the browser refuses access', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied for this document.', 'SecurityError');
    });

    expect(browserStorage.getItem('key')).toBeNull();
    expect(() => browserStorage.setItem('key', 'value')).not.toThrow();
    expect(() => browserStorage.removeItem('key')).not.toThrow();
  });

  it('forgets an old value when there is no space for the new one', () => {
    browserStorage.setItem('key', 'old');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });

    browserStorage.setItem('key', 'new');

    expect(browserStorage.getItem('key')).toBeNull();
  });
});
