import type { FieldOption } from '@/components/forms/form-field.types';

import type { AuditEntry } from '../types/audit-log.types';

export const OUTCOME_OPTIONS: readonly FieldOption<AuditEntry['outcome']>[] = [
  { value: 'success', label: 'Success' },
  { value: 'denied', label: 'Denied' },
  { value: 'failed', label: 'Failed' },
];

export function getOutcomeLabel(outcome: AuditEntry['outcome']): string {
  return OUTCOME_OPTIONS.find((option) => option.value === outcome)?.label ?? outcome;
}
