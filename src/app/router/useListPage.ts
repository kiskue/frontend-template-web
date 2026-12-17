import { useRouter } from '@tanstack/react-router';

import { PAGE_SIZES, usePreferencesStore, type Preferences } from '@/stores/preferences.store';

/** What the URL of every list holds. A list can add filters and an order. */
interface ListSearch {
  search: string;
  page: number;
}

interface SearchUpdate<TSearch> {
  search: (previous: TSearch) => TSearch;
  replace: boolean;
}

/**
 * Connects a page with a list to its URL and to the settings. Spread the result into the page, and
 * every list behaves the same way.
 */
export function useListPage<TSearch extends ListSearch>(
  navigate: (update: SearchUpdate<TSearch>) => Promise<void>,
) {
  const router = useRouter();
  const pageSize = usePreferencesStore((state) => state.pageSize);
  const density = usePreferencesStore((state) => state.tableDensity);
  const updatePreferences = usePreferencesStore((state) => state.updatePreferences);

  async function changeSearch(changes: Partial<TSearch>) {
    const isTyping = Object.keys(changes).join() === 'search';
    const { latestLocation, state } = router;

    // A search starts after a short pause. Whoever has clicked a link since then wants to leave.
    if (isTyping && latestLocation.pathname !== state.resolvedLocation?.pathname) return;

    await navigate({
      search: (previous) => ({ ...previous, page: 1, ...changes }),
      // Typing would otherwise add an entry to the browser history at every pause.
      replace: isTyping,
    });
  }

  return {
    onSearchChange: (changes: Partial<TSearch>) => void changeSearch(changes),
    pageSize,
    pageSizeOptions: PAGE_SIZES,
    onPageSizeChange: (nextPageSize: Preferences['pageSize']) => {
      // Back to the first page before anything else: with the new size, the open one may not exist.
      void changeSearch({}).then(() => updatePreferences({ pageSize: nextPageSize }));
    },
    density,
  };
}
