import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';

import { SearchInput } from './SearchInput';

const meta = preview.meta({
  component: SearchInput,
  args: {
    label: 'Search users',
    placeholder: 'Search by name or email',
    value: '',
    onSearch: fn(),
    className: 'max-w-sm',
  },
});

/** `onSearch` is called after a short pause, not for every key. See the Actions panel. */
export const Empty = meta.story();

export const Filled = meta.story({ args: { value: 'ada' } });

export const Dark = meta.story({ args: { value: 'ada' }, globals: { theme: 'dark' } });
