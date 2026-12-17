import { DEMO_ACCOUNTS } from '@/constants/demo-accounts';
import type { UserRole } from '@/lib/permissions';
import type { MockDatabase } from '@/mocks/database';
import { startSession } from '@/mocks/session';

/** Starts a session in the mock API without the sign-in page. */
export function signInAs(database: MockDatabase, role: UserRole): void {
  const { email } = DEMO_ACCOUNTS[role];
  const user = database.read().users.find((candidate) => candidate.email === email);
  if (!user) throw new Error(`The sample data has no ${role}`);

  startSession(database, user, false);
}
