import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { findAccessibilityProblems } from '@tests/support/accessibility';
import { renderApp } from '@tests/support/renderApp';
import { server } from '@tests/support/server';

const PATH = '/dashboard/audit-log';

/** Returns the text of every entry on the page, without the row of headings. */
async function findEntries() {
  const table = await screen.findByRole('table', { name: 'Audit log' });
  await waitFor(() => expect(table).toHaveAttribute('aria-busy', 'false'));

  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent);
}

describe('the audit log', () => {
  it('shows who did what, the latest first', async () => {
    const { user, database } = renderApp({ path: PATH });
    await findEntries();
    expect(await findAccessibilityProblems(document.body)).toEqual([]);

    await user.click(screen.getByRole('link', { name: 'Users' }));
    await user.click(await screen.findByRole('link', { name: 'Priya Nair' }));
    await user.click(await screen.findByRole('button', { name: 'Edit' }));
    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await user.click(screen.getByRole('option', { name: 'Viewer' }));
    await user.type(screen.getByLabelText('Full name'), '-Shah');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(database.read().auditLog[0]?.target?.name).toBe('Priya Nair-Shah'));
    await user.click(screen.getByRole('link', { name: 'Audit log' }));

    // A new name in the same form does not hide that the role is a different one now.
    const latestEntries = (await findEntries()).slice(0, 2).join('\n');
    expect(latestEntries).toContain('Dana Whitfield changed the role of Priya Nair-Shah');
    expect(latestEntries).toContain('role: editor to viewer');
    expect(latestEntries).toContain('Dana Whitfield updated the details of Priya Nair-Shah');
  });

  it('finds what went wrong', async () => {
    const { user, router } = renderApp({ path: `${PATH}?page=2` });
    await findEntries();

    await user.click(screen.getByRole('combobox', { name: 'Filter by result' }));
    await user.click(screen.getByRole('option', { name: 'Denied' }));

    await waitFor(async () => {
      for (const entry of await findEntries()) expect(entry).toMatch(/tried to .*Denied/);
    });
    expect(router.state.location.href).toBe(`${PATH}?outcome=denied`);
  });

  it('finds everything about one person, on both sides of an entry', async () => {
    const { user } = renderApp({ path: PATH });
    await findEntries();

    await user.type(screen.getByRole('searchbox', { name: 'Search by person' }), 'camille');

    await waitFor(async () => {
      const entries = await findEntries();
      expect(entries.some((entry) => entry.startsWith('Camille Laurent'))).toBe(true);
      expect(entries.every((entry) => entry.includes('Camille Laurent'))).toBe(true);
    });
  });

  it('moves between pages', async () => {
    const { user, router } = renderApp({ path: PATH });
    const [firstEntry] = await findEntries();

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    await waitFor(async () => expect((await findEntries())[0]).not.toBe(firstEntry));
    expect(router.state.location.href).toBe(`${PATH}?page=2`);
  });

  it('helps when nothing matches', async () => {
    const { user } = renderApp({ path: `${PATH}?search=zzz` });

    expect(await screen.findByText('No entries match your filters')).toBeInTheDocument();
    const table = screen.getByRole('table', { name: 'Audit log' });
    await user.click(within(table).getByRole('button', { name: 'Clear filters' }));

    await waitFor(async () => expect((await findEntries()).length).toBeGreaterThan(1));
  });

  it('can be loaded again after a failure', async () => {
    const { user } = renderApp({ path: PATH });
    server.use(
      http.get('/api/audit-log', () => new HttpResponse(null, { status: 400 }), { once: true }),
    );

    expect(await screen.findByText('The audit log could not be loaded')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(async () => expect((await findEntries()).length).toBeGreaterThan(1));
  });

  it('is closed for admins, because it is also about them', async () => {
    renderApp({ path: PATH, role: 'admin' });

    expect(await screen.findByText('You do not have access to this page')).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Audit log - Test app'));
    expect(screen.queryByRole('link', { name: 'Audit log' })).not.toBeInTheDocument();
  });
});
