import { useMatches } from '@tanstack/react-router';

import type { BreadcrumbEntry } from '@/components/shared/Breadcrumbs';

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** The name of the page in the breadcrumbs. Pages without one are left out. */
    breadcrumb?: string;
  }
}

/** Builds the breadcrumbs from the routes that lead to the current page. */
export function useBreadcrumbs(): BreadcrumbEntry[] {
  return useMatches({
    select: (matches) =>
      matches.flatMap(({ staticData, pathname }) =>
        staticData.breadcrumb ? [{ label: staticData.breadcrumb, path: pathname }] : [],
      ),
    // The selector returns a new array each time. This keeps the old one when nothing has changed.
    structuralSharing: true,
  });
}
