import { toast } from 'sonner';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { getErrorMessage } from '@/lib/api/errors';
import { getRoleLabel, type UserRole } from '@/lib/permissions';

import { useUpdateUser } from '../hooks/useUpdateUser';
import type { User } from '../types/user.types';
import { describeAdminChange } from '../utils/role-change';

interface ChangeRoleDialogProps {
  user: User;
  role: UserRole;
  onClose: () => void;
}

/**
 * Asks before someone becomes an admin, and before an admin stops being one. Render it only while it
 * is open. Other roles change without a question, see useChangeUserRole.
 */
export function ChangeRoleDialog({ user, role, onClose }: ChangeRoleDialogProps) {
  const updateUser = useUpdateUser(user.id);
  const roleLabel = getRoleLabel(role);

  function confirmChange() {
    updateUser.mutate(
      { role },
      {
        onSuccess: () => {
          toast.success(`The role of ${user.name} is now ${roleLabel}`);
          onClose();
        },
      },
    );
  }

  return (
    <ConfirmDialog
      isOpen
      onOpenChange={onClose}
      title={`Change the role of ${user.name}?`}
      description={`From ${getRoleLabel(user.role)} to ${roleLabel}. ${describeAdminChange(role)}`}
      confirmLabel="Change role"
      pendingLabel="Changing role"
      onConfirm={confirmChange}
      isPending={updateUser.isPending}
      errorMessage={updateUser.isError ? getErrorMessage(updateUser.error) : undefined}
    />
  );
}
