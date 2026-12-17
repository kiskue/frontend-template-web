import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useThemeStore } from '@/stores/theme.store';
import { renderApp } from '@tests/support/renderApp';

describe('the settings', () => {
  it('switch the theme at once', async () => {
    const { user } = renderApp({ path: '/dashboard/settings' });

    await user.click(await screen.findByRole('radio', { name: 'Dark' }));
    expect(document.documentElement).toHaveClass('dark');

    await user.click(screen.getByRole('radio', { name: 'Light' }));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('agree with the theme menu in the header', async () => {
    const { user } = renderApp({ path: '/dashboard/settings' });

    await user.click(await screen.findByRole('button', { name: 'Change theme' }));
    await user.click(screen.getByRole('menuitemradio', { name: 'Dark' }));

    expect(await screen.findByRole('radio', { name: 'Dark' })).toBeChecked();
  });

  it('change how tables and dates look everywhere', async () => {
    const { user, router } = renderApp({ path: '/dashboard/settings' });

    await user.click(await screen.findByRole('tab', { name: 'Tables and dates' }));
    await waitFor(() =>
      expect(router.state.location.href).toBe('/dashboard/settings?tab=preferences'),
    );
    await user.click(screen.getByRole('combobox', { name: 'Date format' }));
    await user.click(screen.getByRole('option', { name: '2026-03-28' }));
    await user.click(await screen.findByRole('combobox', { name: 'Rows per page' }));
    await user.click(screen.getByRole('option', { name: '20' }));
    await user.click(await screen.findByRole('link', { name: 'Users' }));

    expect(await screen.findByText('Showing 1 to 20 of 57')).toBeInTheDocument();
    // Everyone has a date on which they were added. For some, the end of their access is known.
    expect(screen.getAllByText(/^\d{4}-\d{2}-\d{2}$/).length).toBeGreaterThanOrEqual(20);

    const navigation = screen.getByRole('navigation', { name: 'Main' });
    await user.click(within(navigation).getByRole('link', { name: 'Dashboard' }));
    await user.click(await screen.findByRole('button', { name: 'Show table' }));
    expect(screen.getAllByText(/^\d{4}-\d{2}-\d{2}$/)).toHaveLength(12);
  });

  it('can all be reset', async () => {
    const { user } = renderApp({ path: '/dashboard/settings' });
    const sidebarSwitch = await screen.findByRole('switch', { name: 'Collapse the sidebar' });
    await user.click(screen.getByRole('radio', { name: 'Dark' }));
    await user.click(sidebarSwitch);
    expect(sidebarSwitch).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Restore defaults' }));
    const dialog = screen.getByRole('alertdialog', { name: 'Restore the default settings?' });
    await user.click(within(dialog).getByRole('button', { name: 'Restore defaults' }));

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(sidebarSwitch).not.toBeChecked();
    expect(useThemeStore.getState().theme).toBe('system');
  });
});
