import { fn } from 'storybook/test';

import preview from '@storybook-config/preview';
import { withRouter } from '@storybook-config/with-router';

import { AppHeader } from './AppHeader';
import { Breadcrumbs } from './Breadcrumbs';
import { PersonAvatar } from './PersonAvatar';
import { ThemeMenu } from './ThemeMenu';

const meta = preview.meta({
  component: AppHeader,
  decorators: [withRouter('/dashboard/users/7')],
  parameters: { layout: 'fullscreen' },
  args: {
    children: (
      <Breadcrumbs
        entries={[
          { label: 'Dashboard', path: '/dashboard' },
          { label: 'Users', path: '/dashboard/users' },
          { label: 'User details', path: '/dashboard/users/7' },
        ]}
      />
    ),
    end: (
      <>
        <ThemeMenu theme="light" onThemeChange={fn()} />
        <PersonAvatar name="Dana Whitfield" />
      </>
    ),
  },
});

export const Default = meta.story();

/** Only the way back fits here. The title of the page says the rest. */
export const Phone = meta.story({ globals: { viewport: { value: 'mobile1' } } });

export const Dark = meta.story({ globals: { theme: 'dark' } });
