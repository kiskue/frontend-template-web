import { ExternalLinkIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { isSafeExternalUrl } from '@/lib/utils/url';

interface ExternalLinkProps {
  href: string;
  children: ReactNode;
}

/**
 * Opens another site in a new tab. The address is checked first, because links that come from user
 * content or an API can contain code ("javascript:..."). An unsafe link is shown as plain text.
 */
export function ExternalLink({ href, children }: ExternalLinkProps) {
  if (!isSafeExternalUrl(href)) return <>{children}</>;

  return (
    <a
      href={href}
      // eslint-disable-next-line no-restricted-syntax -- The one component that may do this: it sets rel and checks href.
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-primary underline underline-offset-4 hover:no-underline"
    >
      {children}
      <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
