import { describe, expect, it } from 'vitest';

import type { AuditEntry } from '@/features/audit-log';
import { describeAuditEntry, describeChange } from '@/features/audit-log/utils/describeAuditEntry';

function describeEntry(changes: Partial<AuditEntry>) {
  return describeAuditEntry({
    id: 'log_1',
    occurredAt: '2026-03-01T09:00:00Z',
    actor: { id: 'usr_1', name: 'Dana' },
    action: 'role_changed',
    target: { id: 'usr_2', name: 'Priya' },
    outcome: 'success',
    changes: [],
    ipAddress: '192.0.2.10',
    ...changes,
  });
}

describe('describeAuditEntry', () => {
  it('says what someone did', () => {
    expect(describeEntry({})).toBe('changed the role of Priya');
    expect(describeEntry({ action: 'signed_in', target: null })).toBe('signed in');
  });

  it.each(['denied', 'failed'] as const)(
    'does not claim that something happened when the outcome is %s',
    (outcome) => {
      expect(describeEntry({ outcome })).toBe('tried to change the role of Priya');
      expect(describeEntry({ outcome, action: 'signed_in' })).toBe('tried to sign in as Priya');
    },
  );

  it('does not stop in the middle of a sentence when there is no account', () => {
    expect(describeEntry({ outcome: 'failed', action: 'signed_in', target: null })).toBe(
      'tried to sign in as someone unknown',
    );
  });

  it('keeps a name as it is, even with characters that mean something in a replacement', () => {
    expect(describeEntry({ target: { id: 'usr_3', name: 'Cash $& Carry' } })).toBe(
      'changed the role of Cash $& Carry',
    );
  });

  it('keeps an action readable that only a newer server knows', () => {
    expect(describeEntry({ action: 'export_created' })).toBe('export created: Priya');
    expect(describeEntry({ action: 'export_created', target: null })).toBe('export created');
  });
});

describe('describeChange', () => {
  it('names the field in words and leaves the values alone', () => {
    expect(describeChange({ field: 'role', from: 'admin', to: 'super_admin' })).toBe(
      'role: admin to super_admin',
    );
    expect(describeChange({ field: 'accessExpiresOn', from: '2026-08-01', to: null })).toBe(
      'access expires on: 2026-08-01 to none',
    );
  });
});
