import { fn } from 'storybook/test';

import { EmptyState } from '@/components/feedback/EmptyState';
import preview from '@storybook-config/preview';

import { DataTableEmptyState } from './DataTableEmptyState';

const meta = preview.meta({
  component: DataTableEmptyState,
  args: {
    itemsLabel: 'products',
    filterHint: 'Try another name, or remove a filter.',
    page: 1,
    onFirstPage: fn(),
    hasFilters: false,
    onClearFilters: fn(),
    children: (
      <EmptyState title="No products yet" description="Add the first product to see it here." />
    ),
  },
});

/** Nothing has been added so far. */
export const Default = meta.story();

/** There are products, but none that the filters let through. */
export const NothingFound = meta.story({ args: { hasFilters: true } });

/** An old link, or someone has deleted what was here. */
export const AfterTheLastPage = meta.story({ args: { page: 7 } });
