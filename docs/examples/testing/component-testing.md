# Component tests

## Problem

A test that knows the inside of a component fails after every cleanup, and passes when the button no longer works.

## Incorrect implementation

```tsx incorrect
it('renders correctly', () => {
  const { container } = render(<ConfirmDialog isOpen title="Delete?" {...props} />);

  expect(container).toMatchSnapshot();
  expect(container.querySelector('.bg-destructive')).toBeTruthy();

  fireEvent.click(container.querySelector('div > div:nth-child(3) > button')!);
  expect(props.setIsPending).toHaveBeenCalledWith(true);
});
```

What goes wrong:

- A snapshot changes with every class name. After the third time, everyone accepts it without looking.
- The selectors describe today's HTML. Nobody who uses the app knows about `nth-child(3)`.
- `fireEvent.click` also "clicks" a button that is disabled or covered. A person could not.

## Recommended implementation

Do what a person would do, and check what they would notice:

```tsx
// tests/components/ConfirmDialog.test.tsx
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
```

## Explanation

Find elements in this order. The first ones also prove that the component is accessible:

| Query                                   | Finds                                                 |
| --------------------------------------- | ----------------------------------------------------- |
| `getByRole('button', { name: 'Save' })` | what a screen reader announces. Use it almost always. |
| `getByLabelText('Email address')`       | a field with its label                                |
| `getByText('3 left')`                   | text that is not a control                            |
| `getByTestId('chart')`                  | the last resort                                       |

And wait for things that take time:

| Method       | Use it when the element |
| ------------ | ----------------------- |
| `getBy...`   | is there right now      |
| `findBy...`  | will appear. It waits.  |
| `queryBy...` | should not be there     |

`userEvent` behaves like a person: it moves the focus, presses every key and ignores disabled buttons.

## When to use

- A shared component with states that are hard to reach in the app.
- A form with rules of its own.

## When not to use

- A component that only arranges other components. The test of the page covers it.
- A whole page with data. Use `renderApp()` and the mock API: see [Testing](../../TESTING.md#integration-tests).
- Colors and distances. Look at them in Storybook.

## Working TypeScript example

These tests belong to the form from [React Hook Form and Zod](../forms/react-hook-form-zod.md). They cover what the person does, what the server gets, and what happens when it refuses:

```tsx
// tests/components/ProductForm.test.tsx
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ProductForm } from '@/features/products/components/ProductForm';
import type { NewProduct } from '@/features/products/schemas/product-form.schema';
import { ApiError } from '@/lib/api/errors';
import { findAccessibilityProblems } from '@tests/support/accessibility';

function renderForm(onSubmit: (product: NewProduct) => Promise<void> = () => Promise.resolve()) {
  const { container } = render(<ProductForm onSubmit={onSubmit} />);

  return { user: userEvent.setup(), container };
}

describe('ProductForm', () => {
  it('sends prices as numbers, and null without a sale price', async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    const { user } = renderForm(onSubmit);

    await user.type(screen.getByLabelText('Name'), 'Lamp');
    await user.type(screen.getByLabelText('Price'), '49,90{Enter}');

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      name: 'Lamp',
      price: 49.9,
      salePrice: null,
    });
  });

  it('explains a sale price that is too high, until the price fits', async () => {
    const { user } = renderForm();
    const price = screen.getByLabelText('Price');
    const salePrice = screen.getByLabelText(/^Sale price/);
    await user.type(screen.getByLabelText('Name'), 'Lamp');
    await user.type(price, '40');
    await user.type(salePrice, '50{Enter}');
    expect(salePrice).toHaveAccessibleDescription('The sale price has to be lower than the price');

    await user.clear(price);
    await user.type(price, '60');

    expect(salePrice).not.toBeInvalid();
  });

  it('shows what the server did not accept next to the field', async () => {
    const { user } = renderForm(() =>
      Promise.reject(
        new ApiError({
          kind: 'http',
          status: 422,
          message: 'Some values are not valid.',
          fieldErrors: { name: ['There is already a product with this name'] },
        }),
      ),
    );

    await user.type(screen.getByLabelText('Name'), 'Lamp');
    await user.type(screen.getByLabelText('Price'), '40{Enter}');

    expect(await screen.findByText('There is already a product with this name')).toBeVisible();
    expect(screen.getByLabelText('Name')).toHaveFocus();
  });

  it('has no known accessibility problems, with errors as well', async () => {
    const { user, container } = renderForm();
    await user.click(screen.getByRole('button', { name: 'Save product' }));
    await screen.findByText('Enter a name');

    expect(await findAccessibilityProblems(container)).toEqual([]);
  });
});
```
