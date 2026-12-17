import { Link } from '@tanstack/react-router';

import { Logo } from '@/components/shared/Logo';
import { env } from '@/lib/env';

interface BrandLinkProps {
  /** Shows only the logo, where there is no room for the name. Screen readers still read the name. */
  isNameHidden?: boolean;
}

export function BrandLink({ isNameHidden = false }: BrandLinkProps) {
  return (
    <Link
      to="/"
      className="flex w-fit max-w-full min-w-0 items-center gap-2.5 rounded-md text-heading outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:min-h-11 pointer-coarse:min-w-11"
    >
      <Logo />
      <span className={isNameHidden ? 'sr-only' : 'truncate'}>{env.appName}</span>
    </Link>
  );
}
