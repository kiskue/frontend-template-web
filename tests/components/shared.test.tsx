import { render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Alert } from '@/components/feedback/Alert';
import { ErrorState } from '@/components/feedback/ErrorState';
import { LoadingState } from '@/components/feedback/LoadingState';
import { ExternalLink } from '@/components/shared/ExternalLink';
import { SearchInput } from '@/components/shared/SearchInput';
import { Button } from '@/components/ui/button';

describe('Button', () => {
  it('can pause without losing the keyboard focus', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onSubmit = vi.fn();
    const renderButton = (isInactive: boolean) => (
      <form onSubmit={onSubmit}>
        <Button type="submit" isInactive={isInactive} onClick={onClick}>
          Save
        </Button>
      </form>
    );
    const { rerender } = render(renderButton(false));
    const button = screen.getByRole('button', { name: 'Save' });
    button.focus();

    rerender(renderButton(true));
    await user.keyboard('{Enter}');
    await user.click(button);

    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('ExternalLink', () => {
  it('opens a new tab that cannot reach back', () => {
    render(<ExternalLink href="https://example.com">Documentation</ExternalLink>);

    const link = screen.getByRole('link', { name: /^Documentation.*opens in a new tab/ });
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('shows an unsafe address as plain text', () => {
    const codeInLink = ['javascript', 'alert(document.domain)'].join(':');
    render(<ExternalLink href={codeInLink}>Win a prize</ExternalLink>);

    expect(screen.getByText('Win a prize')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

describe('SearchInput', () => {
  it('searches after a pause and can be cleared', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    render(<SearchInput label="Search products" value="" onSearch={onSearch} />);
    const input = screen.getByRole('searchbox', { name: 'Search products' });

    await user.type(input, 'lamp');
    expect(onSearch).not.toHaveBeenCalled();
    await waitFor(() => expect(onSearch).toHaveBeenCalledExactlyOnceWith('lamp'));

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    await waitFor(() => expect(onSearch).toHaveBeenLastCalledWith(''));
  });
});

describe('feedback', () => {
  it('announces an error and stops a second attempt while the first one is running', () => {
    const { rerender } = render(<ErrorState title="Could not load" onRetry={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load');
    expect(screen.getByRole('button', { name: 'Try again' })).not.toHaveAttribute('aria-disabled');

    rerender(<ErrorState title="Could not load" onRetry={vi.fn()} isRetrying />);
    expect(screen.getByRole('button', { name: 'Trying again' })).toHaveAttribute('aria-disabled');
  });

  it('hands the focus over to the area around it when it disappears', () => {
    const renderPage = (hasError: boolean) => (
      <main tabIndex={-1}>
        <section aria-label="Products" tabIndex={-1}>
          {hasError ? <ErrorState title="Could not load" onRetry={vi.fn()} /> : <p>Lamp</p>}
        </section>
      </main>
    );
    const { rerender } = render(renderPage(true));
    screen.getByRole('button', { name: 'Try again' }).focus();

    rerender(renderPage(false));

    expect(screen.getByRole('region', { name: 'Products' })).toHaveFocus();
  });

  it('announces what is loading', () => {
    render(<LoadingState label="Loading user" />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading user');
  });

  it('announces an alert only when it answers an action', () => {
    const { rerender } = render(<Alert variant="info">This is a demo</Alert>);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    rerender(
      <Alert variant="destructive" isAnnounced>
        Not saved
      </Alert>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Not saved');
  });
});
