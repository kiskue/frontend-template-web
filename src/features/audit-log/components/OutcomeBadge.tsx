import type { ComponentProps } from 'react';

import { Badge } from '@/components/ui/badge';

import type { AuditEntry } from '../types/audit-log.types';
import { getOutcomeLabel } from '../utils/outcome-options';

type Outcome = AuditEntry['outcome'];

/** Most entries are a success. They stay quiet, so that the others stand out. */
const VARIANT_BY_OUTCOME: Record<Outcome, ComponentProps<typeof Badge>['variant']> = {
  success: 'outline',
  denied: 'destructive',
  failed: 'warning',
};

export function OutcomeBadge({ outcome }: { outcome: Outcome }) {
  return <Badge variant={VARIANT_BY_OUTCOME[outcome]}>{getOutcomeLabel(outcome)}</Badge>;
}
