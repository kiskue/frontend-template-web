import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Session } from '@/features/auth';

import { useUpdateUser } from '../hooks/useUpdateUser';
import type { User, UserChanges } from '../types/user.types';

import { EditUserForm } from './EditUserForm';

interface EditUserDialogProps {
  user: User;
  currentUser: Session['user'];
  onClose: () => void;
}

/** Render it only while it is open, so that the form starts with the current values. */
export function EditUserDialog({ user, currentUser, onClose }: EditUserDialogProps) {
  const updateUser = useUpdateUser(user.id);

  async function saveChanges(changes: UserChanges) {
    const updatedUser = await updateUser.mutateAsync(changes);
    toast.success(`Changes to ${updatedUser.name} were saved`);
    onClose();
  }

  return (
    <Dialog open onOpenChange={() => !updateUser.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit {user.name}</DialogTitle>
          <DialogDescription>Changes take effect as soon as you save them.</DialogDescription>
        </DialogHeader>
        <EditUserForm
          user={user}
          currentUser={currentUser}
          onSubmit={saveChanges}
          onCancel={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
