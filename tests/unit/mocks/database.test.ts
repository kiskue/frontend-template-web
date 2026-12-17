import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { STORAGE_KEYS } from '@/constants/storage-keys';
import { createMockDatabase } from '@/mocks/database';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('createMockDatabase', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('keeps changes after a reload', () => {
    createMockDatabase(localStorage).write({ users: [] });

    expect(createMockDatabase(localStorage).read().users).toEqual([]);
  });

  it('starts over after a week, because the sample dates are outdated by then', () => {
    createMockDatabase(localStorage).write({ users: [] });
    vi.advanceTimersByTime(8 * DAY_MS);

    expect(createMockDatabase(localStorage).read().users).toHaveLength(57);
  });

  it('starts over when the demo accounts are different ones, such as after adding a role', () => {
    createMockDatabase(localStorage).write({ users: [], auditLog: [] });
    const savedData = localStorage.getItem(STORAGE_KEYS.mockApi) ?? '';
    localStorage.setItem(
      STORAGE_KEYS.mockApi,
      savedData.replace('viewer@example.com', 'guest@example.com'),
    );

    expect(createMockDatabase(localStorage).read().users).toHaveLength(57);
  });

  it('keeps what another tab changed in the meantime', () => {
    const firstTab = createMockDatabase(localStorage);
    const secondTab = createMockDatabase(localStorage);
    firstTab.write({ auditLog: [] });

    secondTab.write({ users: [] });
    firstTab.write({ session: null });

    expect(secondTab.read().users).toEqual([]);
  });

  it('gives every test its own data', () => {
    createMockDatabase().write({ users: [] });

    expect(createMockDatabase().read().users).toHaveLength(57);
  });
});
