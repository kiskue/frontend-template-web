import { LogOutIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { PersonAvatar } from '@/components/shared/PersonAvatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getRoleLabel } from '@/lib/permissions';
import { getInitials } from '@/lib/utils/getInitials';

import { useLogout } from '../hooks/useLogout';
import type { Session } from '../types/auth.types';

interface UserMenuProps {
  user: Session['user'];
  /** Opens another page after signing out. The data of this one is forgotten afterwards. */
  onSignedOut: () => Promise<void>;
  /** More menu items, such as a link to the settings. */
  children?: ReactNode;
}

export function UserMenu({ user, onSignedOut, children }: UserMenuProps) {
  const logout = useLogout(onSignedOut);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          // Starts with the visible initials: people who control the app by voice say what they see.
          aria-label={`${getInitials(user.name)}, account menu for ${user.name}`}
        >
          <PersonAvatar name={user.name} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
          <span className="block truncate font-normal">{user.email}</span>
          <span className="block font-normal">{getRoleLabel(user.role)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {children}
        <DropdownMenuItem disabled={logout.isPending} onSelect={() => logout.mutate()}>
          <LogOutIcon aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
