import type { ComponentProps } from 'react';

import { Badge } from '@/components/ui/badge';

import type { UserStatus } from '../types/user.types';
import { getStatusLabel } from '../utils/user-options';

const VARIANT_BY_STATUS: Record<UserStatus, ComponentProps<typeof Badge>['variant']> = {
  active: 'success',
  invited: 'info',
  suspended: 'warning',
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <Badge variant={VARIANT_BY_STATUS[status]}>{getStatusLabel(status)}</Badge>;
}
