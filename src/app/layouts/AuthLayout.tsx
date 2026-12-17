import type { ReactNode } from 'react';

import { MAIN_CONTENT_ID } from '@/components/shared/SkipLink';
import { StrataLayer } from '@/components/shared/StrataLayer';

import { BrandLink } from './BrandLink';
import { ConnectedThemeMenu } from './ConnectedThemeMenu';
import { EnvironmentBadge } from './EnvironmentBadge';

/** For signing in and creating an account: one form, with nothing else to click on. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
      <div className="flex min-w-0 flex-col">
        <header className="flex h-14 items-center justify-between px-4 sm:px-6">
          <BrandLink />
          <div className="flex items-center gap-2">
            <EnvironmentBadge />
            <ConnectedThemeMenu />
          </div>
        </header>
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 outline-none sm:px-6"
        >
          {children}
        </main>
      </div>
      <div aria-hidden="true" className="hidden flex-col overflow-hidden bg-accent lg:flex">
        <div className="flex-[3]" />
        <StrataLayer level={1} className="flex-[1.5]" />
        <StrataLayer level={2} className="flex-[2.5]" />
        <StrataLayer level={3} className="flex-[2]" />
        <StrataLayer level={4} className="flex-[3]" />
      </div>
    </div>
  );
}
