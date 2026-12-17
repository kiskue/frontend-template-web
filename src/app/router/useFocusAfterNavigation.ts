import { useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

import { MAIN_CONTENT_ID } from '@/components/shared/SkipLink';

/**
 * Moves the focus to the new page after a navigation. The browser does this when it loads a page. In
 * an app like this one the focus would stay on a link that may not even exist anymore.
 */
export function useFocusAfterNavigation(): void {
  const router = useRouter();

  useEffect(() => {
    let currentPath = router.latestLocation.pathname;

    return router.subscribe('onResolved', ({ toLocation }) => {
      // Not after the first load, and not when only a filter or a tab in the URL has changed.
      if (toLocation.pathname === currentPath) return;

      currentPath = toLocation.pathname;
      document.getElementById(MAIN_CONTENT_ID)?.focus({ preventScroll: true });
    });
  }, [router]);
}
