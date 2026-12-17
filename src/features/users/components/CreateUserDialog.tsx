import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Session } from '@/features/auth';

import { useCreateUser } from '../hooks/useCreateUser';
import type { NewUser } from '../types/user.types';

import { CreateUserForm } from './CreateUserForm';

interface CreateUserDialogProps {
  currentUser: Session['user'];
  onClose: () => void;
}

/** Render it only while it is open, so that every new user starts with an empty form. */
export function CreateUserDialog({ currentUser, onClose }: CreateUserDialogProps) {
  const createUser = useCreateUser();

  async function addUser(newUser: NewUser) {
    const user = await createUser.mutateAsync(newUser);
    toast.success(`${user.name} was added`);
    onClose();
  }

  return (
    <Dialog open onOpenChange={() => !createUser.isPending && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add user</DialogTitle>
          <DialogDescription>The role decides what this person can change.</DialogDescription>
        </DialogHeader>
        <CreateUserForm currentUser={currentUser} onSubmit={addUser} onCancel={onClose} />
      </DialogContent>
    </Dialog>
  );
}
