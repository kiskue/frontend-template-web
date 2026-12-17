import { useSuspenseQuery } from '@tanstack/react-query';
import { PencilIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { DescriptionItem, DescriptionList } from '@/components/data-display/DescriptionList';
import { RelativeTime } from '@/components/data-display/RelativeTime';
import { Alert } from '@/components/feedback/Alert';
import { PageContainer } from '@/components/shared/PageContainer';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Session } from '@/features/auth';
import { canChangeAccess, canEditUser, getRoleLabel } from '@/lib/permissions';

import { userQueryOptions } from '../api/users.queries';

import { AccessEnd } from './AccessEnd';
import { DeleteUsersDialog } from './DeleteUsersDialog';
import { EditUserDialog } from './EditUserDialog';
import { FormattedDate } from './FormattedDate';
import { UserStatusBadge } from './UserStatusBadge';

interface UserDetailsPageProps {
  userId: string;
  currentUser: Session['user'];
  onDeleted: () => void;
}

export function UserDetailsPage({ userId, currentUser, onDeleted }: UserDetailsPageProps) {
  const { data: user } = useSuspenseQuery(userQueryOptions(userId));
  const [openDialog, setOpenDialog] = useState<'edit' | 'delete' | null>(null);
  const canEdit = canEditUser(currentUser, user);
  const canDelete = canChangeAccess(currentUser, user);

  return (
    <PageContainer width="narrow">
      <PageHeader
        title={user.name}
        description={user.email}
        actions={
          <>
            {canEdit && (
              <Button variant="outline" onClick={() => setOpenDialog('edit')}>
                <PencilIcon aria-hidden="true" />
                Edit
              </Button>
            )}
            {canDelete && (
              <Button variant="outline" onClick={() => setOpenDialog('delete')}>
                <Trash2Icon aria-hidden="true" />
                Delete
              </Button>
            )}
          </>
        }
      />

      {!canEdit && <Alert variant="info">Only a super admin can change this account.</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Access</CardTitle>
        </CardHeader>
        <CardContent>
          <DescriptionList>
            <DescriptionItem label="Status">
              <UserStatusBadge status={user.status} />
            </DescriptionItem>
            {user.suspensionReason && (
              <DescriptionItem label="Reason">{user.suspensionReason}</DescriptionItem>
            )}
            <DescriptionItem label="Role">{getRoleLabel(user.role)}</DescriptionItem>
            <DescriptionItem label="Start date">
              <FormattedDate value={user.startDate} />
            </DescriptionItem>
            <DescriptionItem label="Access ends">
              <AccessEnd date={user.accessExpiresOn} />
            </DescriptionItem>
          </DescriptionList>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent>
          <DescriptionList>
            <DescriptionItem label="Added">
              <FormattedDate value={user.createdAt} />
            </DescriptionItem>
            <DescriptionItem label="Last active">
              {user.lastActiveAt ? <RelativeTime value={user.lastActiveAt} /> : 'Never'}
            </DescriptionItem>
            <DescriptionItem label="Notes">{user.notes || 'None'}</DescriptionItem>
          </DescriptionList>
        </CardContent>
      </Card>

      {openDialog === 'edit' && (
        <EditUserDialog user={user} currentUser={currentUser} onClose={() => setOpenDialog(null)} />
      )}
      {openDialog === 'delete' && (
        <DeleteUsersDialog
          users={[user]}
          onClose={() => setOpenDialog(null)}
          onDeleted={onDeleted}
        />
      )}
    </PageContainer>
  );
}
