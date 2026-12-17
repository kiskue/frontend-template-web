import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { AppHeader } from '@/components/shared/AppHeader';
import { MAIN_CONTENT_ID } from '@/components/shared/SkipLink';
import { Button } from '@/components/ui/button';
import { useSession } from '@/features/auth';

import { BrandLink } from './BrandLink';
import { ConnectedThemeMenu } from './ConnectedThemeMenu';
import { EnvironmentBadge } from './EnvironmentBadge';

/** For public pages. */
export function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        end={
          <>
            {/* On a phone, the name of the app needs the room. Nobody changes anything on these pages. */}
            <EnvironmentBadge className="hidden sm:inline-flex" />
            <ConnectedThemeMenu />
            <EntryLink />
          </>
        }
      >
        <BrandLink />
      </AppHeader>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
    </div>
  );
}

/** Leads into the app. Stays empty until it is clear which of the two links is the right one. */
function EntryLink() {
  const { data: session, isPending } = useSession();
  if (isPending) return null;

  return (
    // The word ends where the text of the page does. The button around it is only visible on hover.
    <Button asChild variant="ghost" className="-mr-2.5">
      {session ? <Link to="/dashboard">Dashboard</Link> : <Link to="/login">Sign in</Link>}
    </Button>
  );
}
