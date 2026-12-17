import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { expect } from 'vitest';

/** Opens the menu at the end of someone's row in the user list. */
export async function openActions(user: UserEvent, name: string): Promise<void> {
  await user.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
}

/**
 * Uses the keyboard: the first letter moves to an item, the arrow opens the submenu. A simulated
 * mouse cannot do this, because jsdom has no layout that would tell where the submenu is.
 */
export async function changeRole(user: UserEvent, name: string, role: string): Promise<void> {
  await openActions(user, name);
  await user.keyboard('c{ArrowRight}');
  expect(await screen.findByRole('menuitemradio', { name: role })).toBeInTheDocument();
  await user.keyboard(`${role.charAt(0)}{Enter}`);
}
