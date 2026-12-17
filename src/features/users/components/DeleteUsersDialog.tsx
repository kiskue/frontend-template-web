import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { getErrorMessage } from '@/lib/api/errors';
import { pluralize } from '@/lib/utils/pluralize';

import { useDeleteUsers } from '../hooks/useDeleteUsers';
import type { User } from '../types/user.types';

interface DeleteUsersDialogProps {
  users: readonly User[];
  onClose: () => void;
  onDeleted: () => void;
}

/** Asks before it deletes one or more users. Render it only while it is open. */
export function DeleteUsersDialog({ users, onClose, onDeleted }: DeleteUsersDialogProps) {
  const deleteUsers = useDeleteUsers();
  const [firstUser] = users;
  const isSingleUser = users.length === 1;
  const subject = isSingleUser && firstUser ? firstUser.name : pluralize(users.length, 'user');

  function confirmDeletion() {
    deleteUsers.mutate(
      users.map((user) => user.id),
      {
        onSuccess: () => {
          toast.success(`${subject} ${isSingleUser ? 'was' : 'were'} deleted`);
          onClose();
          onDeleted();
        },
      },
    );
  }

  return (
    <ConfirmDialog
      isOpen
      onOpenChange={onClose}
      title={`Delete ${subject}?`}
      description={
        isSingleUser
          ? 'This person loses access right away. You cannot undo this.'
          : 'These people lose access right away. You cannot undo this.'
      }
      confirmLabel={isSingleUser ? 'Delete user' : `Delete ${users.length} users`}
      pendingLabel="Deleting"
      onConfirm={confirmDeletion}
      isPending={deleteUsers.isPending}
      errorMessage={deleteUsers.isError ? getErrorMessage(deleteUsers.error) : undefined}
      isDestructive
    />
  );
}
