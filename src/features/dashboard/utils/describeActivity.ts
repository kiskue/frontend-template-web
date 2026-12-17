import type { Activity } from '../types/dashboard.types';

const DESCRIBE_BY_ACTION: Record<Activity['action'], (userName: string) => string> = {
  user_added: (userName) => `added ${userName}`,
  user_updated: (userName) => `updated the details of ${userName}`,
  user_suspended: (userName) => `suspended ${userName}`,
  user_deleted: (userName) => `deleted ${userName}`,
  role_changed: (userName) => `changed the role of ${userName}`,
};

/** Completes a sentence that starts with the name of the person who did it. */
export function describeActivity({ action, userName }: Activity): string {
  return DESCRIBE_BY_ACTION[action](userName);
}
