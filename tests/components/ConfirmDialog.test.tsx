import { act, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { findAccessibilityProblems } from '@tests/support/accessibility';

interface DeleteLampProps {
  onConfirm?: () => void;
  isPending?: boolean;
  errorMessage?: string;
}

function DeleteLamp({ onConfirm = () => undefined, ...props }: DeleteLampProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <main tabIndex={-1}>
      <button type="button" onClick={() => setIsOpen(true)}>
        Delete
      </button>
      <ConfirmDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Delete the lamp?"
        description="You cannot undo this."
        confirmLabel="Delete lamp"
        pendingLabel="Deleting"
        onConfirm={onConfirm}
        isDestructive
        {...props}
      />
    </main>
  );
}

async function renderOpenDialog(props: DeleteLampProps = {}) {
  const user = userEvent.setup();
  render(<DeleteLamp {...props} />);
  await user.click(screen.getByRole('button', { name: 'Delete' }));

  return { user, dialog: screen.getByRole('alertdialog', { name: 'Delete the lamp?' }) };
}

describe('ConfirmDialog', () => {
  it('explains the consequence and starts at the safe choice', async () => {
    const { dialog } = await renderOpenDialog();

    expect(dialog).toHaveAccessibleDescription('You cannot undo this.');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(await findAccessibilityProblems(dialog)).toEqual([]);
  });

  it('runs the action', async () => {
    const onConfirm = vi.fn();
    const { user } = await renderOpenDialog({ onConfirm });

    await user.click(screen.getByRole('button', { name: 'Delete lamp' }));

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('returns the focus to the button that opened it', async () => {
    const { user, dialog } = await renderOpenDialog();

    await user.keyboard('{Escape}');

    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Delete' })).toHaveFocus());
  });

  it('returns the focus in Safari too, where a click does not focus the button', async () => {
    render(<DeleteLamp />);
    const button = screen.getByRole('button', { name: 'Delete' });
    act(() => button.click()); // Like Safari, this leaves the focus alone. userEvent moves it.
    expect(button).not.toHaveFocus();

    await userEvent.setup().keyboard('{Escape}');

    await waitFor(() => expect(button).toHaveFocus());
  });

  it('cannot be left or confirmed again while the action is running', async () => {
    const onConfirm = vi.fn();
    const { user, dialog } = await renderOpenDialog({ isPending: true, onConfirm });

    await user.click(screen.getByRole('button', { name: 'Deleting' }));
    await user.keyboard('{Escape}');

    expect(onConfirm).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deleting' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('stays open and shows why the action failed', async () => {
    await renderOpenDialog({ errorMessage: 'The lamp is in use.' });

    expect(screen.getByRole('alert')).toHaveTextContent('The lamp is in use.');
  });
});
