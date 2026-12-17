import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials } from '@/lib/utils/getInitials';

interface PersonAvatarProps {
  name: string;
  size?: 'default' | 'sm' | 'lg';
}

/** Initials in a circle. Decorative: always show the name next to it or in an accessible label. */
export function PersonAvatar({ name, size }: PersonAvatarProps) {
  return (
    <Avatar size={size} aria-hidden="true">
      <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
