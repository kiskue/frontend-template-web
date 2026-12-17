import { DEMO_ACCOUNTS } from '@/constants/demo-accounts';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import type { AuditEntry } from '@/features/audit-log';
import type { User } from '@/features/users';

import { createSeedAuditLog, createSeedUsers } from './seed';

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** A new role brings a new demo account, and people who were saved before do not include it. */
const ACCOUNTS_VERSION = JSON.stringify(DEMO_ACCOUNTS);

interface MockData {
  /** The sample data uses dates around this moment. */
  seededAt: string;
  accountsVersion: string;
  users: User[];
  /** Newest first. */
  auditLog: AuditEntry[];
  /**
   * Who is signed in. A real server recognizes people by a session cookie. The mock API has exactly
   * one client, so it simply remembers, and no credential ever reaches the app.
   */
  session: { userId: string; expiresAt: string; isLong: boolean } | null;
}

export interface MockDatabase {
  read: () => MockData;
  write: (changes: Partial<MockData>) => void;
}

function createSeedData(): MockData {
  const now = new Date();
  const users = createSeedUsers(now);

  return {
    seededAt: now.toISOString(),
    accountsVersion: ACCOUNTS_VERSION,
    users,
    auditLog: createSeedAuditLog(users, now),
    session: null,
  };
}

/**
 * Keeps the data of the mock API. With `storage`, changes survive a reload and are shared between
 * tabs. Without it, every database is independent, which is what tests need.
 */
export function createMockDatabase(storage?: Pick<Storage, 'getItem' | 'setItem'>): MockDatabase {
  let data = createSeedData();

  function readStorage(): MockData | null {
    const savedData = storage?.getItem(STORAGE_KEYS.mockApi);
    if (!savedData) return null;

    const parsedData = JSON.parse(savedData) as MockData; // Written by write() below.
    if (parsedData.accountsVersion !== ACCOUNTS_VERSION) return null;

    // After a week "recent" activity is not recent anymore, so the demo starts over.
    const age = Date.now() - new Date(parsedData.seededAt).getTime();

    return age < MAX_AGE_MS ? parsedData : null;
  }

  function read(): MockData {
    data = readStorage() ?? data;

    return data;
  }

  return {
    read,
    write(changes) {
      // Reads first, because another tab may have changed something.
      data = { ...read(), ...changes };
      storage?.setItem(STORAGE_KEYS.mockApi, JSON.stringify(data));
    },
  };
}
