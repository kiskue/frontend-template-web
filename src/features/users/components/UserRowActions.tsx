import { Link } from '@tanstack/react-router';
import { EllipsisIcon, EyeIcon, PencilIcon, ShieldIcon, Trash2Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Session } from '@/features/auth';
import { canChangeAccess, canEditUser, type UserRole } from '@/lib/permissions';

import { useChangeUserRole } from '../hooks/useChangeUserRole';
import type { User } from '../types/user.types';
import { isAdminChange } from '../utils/role-change';
import { getAssignableRoleOptions } from '../utils/user-options';

interface UserRowActionsProps {
  user: User;
  /** Decides what can be done with `user`. The server has to check this as well. */
  currentUser: Session['user'];
  onEdit: () => void;
  /** Called in place of the change when it makes someone an admin, or an admin someone else. */
  onAdminRoleChange: (role: UserRole) => void;
  onDelete: () => void;
}

export function UserRowActions({
  user,
  currentUser,
  onEdit,
  onAdminRoleChange,
  onDelete,
}: UserRowActionsProps) {
  const changeRole = useChangeUserRole();
  const isAccessLocked = !canChangeAccess(currentUser, user);
  const roleOptions = getAssignableRoleOptions(currentUser.role);

  function handleRoleChange(value: string) {
    const role = roleOptions.find((option) => option.value === value)?.value;
    if (!role || role === user.role) return;

    if (isAdminChange(user.role, role)) onAdminRoleChange(role);
    else changeRole.mutate({ user, role });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${user.name}`}>
          <EllipsisIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link to="/dashboard/users/$userId" params={{ userId: user.id }}>
            <EyeIcon aria-hidden="true" />
            View details
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!canEditUser(currentUser, user)} onSelect={onEdit}>
          <PencilIcon aria-hidden="true" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSub>
          {/* A second change could only go back to a role that the server has not confirmed yet. */}
          <DropdownMenuSubTrigger disabled={isAccessLocked || changeRole.isPending}>
            <ShieldIcon aria-hidden="true" />
            Change role
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={user.role} onValueChange={handleRoleChange}>
              {roleOptions.map(({ value, label }) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={isAccessLocked} onSelect={onDelete}>
          <Trash2Icon aria-hidden="true" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
