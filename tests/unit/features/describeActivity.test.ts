import { describe, expect, it } from 'vitest';

import { describeActivity } from '@/features/dashboard/utils/describeActivity';

const activity = { id: '1', actorName: 'Dana', userName: 'Priya', occurredAt: '2026-03-01' };

describe('describeActivity', () => {
  it.each([
    ['user_added', 'added Priya'],
    ['user_updated', 'updated the details of Priya'],
    ['user_suspended', 'suspended Priya'],
    ['user_deleted', 'deleted Priya'],
    ['role_changed', 'changed the role of Priya'],
  ] as const)('completes the sentence for %s', (action, expected) => {
    expect(describeActivity({ ...activity, action })).toBe(expected);
  });
});
