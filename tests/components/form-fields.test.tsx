import { zodResolver } from '@hookform/resolvers/zod';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useForm, useFormState } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { CheckboxField } from '@/components/forms/CheckboxField';
import { DateField } from '@/components/forms/DateField';
import { FormError } from '@/components/forms/FormError';
import { PasswordField } from '@/components/forms/PasswordField';
import { RadioGroupField } from '@/components/forms/RadioGroupField';
import { SelectField } from '@/components/forms/SelectField';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { SwitchField } from '@/components/forms/SwitchField';
import { TextareaField } from '@/components/forms/TextareaField';
import { TextField } from '@/components/forms/TextField';
import { ApiError } from '@/lib/api/errors';
import { applyApiError } from '@/lib/forms/applyApiError';
import { findAccessibilityProblems } from '@tests/support/accessibility';
import { createDeferred } from '@tests/support/deferred';

const bookingSchema = z
  .object({
    name: z.string().min(1, 'Enter a name'),
    password: z.string().min(4, 'Use at least 4 characters'),
    passwordConfirmation: z.string(),
    room: z.enum(['small', 'large'], 'Choose a room'),
    payment: z.enum(['card', 'invoice'], 'Choose how to pay'),
    date: z.iso.date('Choose a date'),
    notes: z.string(),
    isNewsletterWanted: z.boolean(),
    isAccepted: z.literal(true, 'Accept the terms'),
  })
  .refine((booking) => booking.password === booking.passwordConfirmation, {
    path: ['passwordConfirmation'],
    error: 'The passwords do not match',
    when: () => true,
  });

type BookingValues = z.input<typeof bookingSchema>;

const validBooking = {
  name: 'Ada',
  password: 'lamp',
  passwordConfirmation: 'lamp',
  room: 'small',
  payment: 'card',
  date: '2026-03-01',
  notes: '',
  isNewsletterWanted: false,
  isAccepted: true,
} as const;

interface BookingFormProps {
  defaultValues?: Partial<BookingValues>;
  onSubmit?: () => Promise<void>;
}

/** Uses every kind of field once, the way a feature would. */
function BookingForm({ defaultValues, onSubmit = () => Promise.resolve() }: BookingFormProps) {
  const form = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { ...validBooking, ...defaultValues },
  });
  const { control } = form;
  const { isSubmitting } = useFormState({ control });

  async function submit() {
    try {
      await onSubmit();
    } catch (error) {
      applyApiError(form, error);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(submit)} noValidate aria-label="Booking">
      <FormError control={control} />
      <TextField control={control} name="name" label="Name" description="As on your passport" />
      <PasswordField
        control={control}
        name="password"
        label="Password"
        autoComplete="new-password"
        dependents={['passwordConfirmation']}
      />
      <PasswordField
        control={control}
        name="passwordConfirmation"
        label="Repeat password"
        autoComplete="new-password"
      />
      <SelectField
        control={control}
        name="room"
        label="Room"
        options={[
          { value: 'small', label: 'Small room' },
          { value: 'large', label: 'Large room' },
        ]}
      />
      <RadioGroupField
        control={control}
        name="payment"
        label="Payment"
        options={[
          { value: 'card', label: 'Card' },
          { value: 'invoice', label: 'Invoice', description: 'Within 14 days' },
        ]}
      />
      <DateField control={control} name="date" label="Date" />
      <TextareaField control={control} name="notes" label="Notes" isOptional />
      <SwitchField control={control} name="isNewsletterWanted" label="Newsletter" />
      <CheckboxField control={control} name="isAccepted" label="I accept the terms" />
      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Booking">
        Book
      </SubmitButton>
    </form>
  );
}

function getSubmitButton() {
  return screen.getByRole('button', { name: /^Book/ });
}

describe('form fields', () => {
  it('have a name and a hint for assistive technology', async () => {
    const { container } = render(<BookingForm />);

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAccessibleDescription(
      'As on your passport',
    );
    expect(screen.getByRole('combobox', { name: 'Room' })).toHaveTextContent('Small room');
    expect(screen.getByRole('radiogroup', { name: 'Payment' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Invoice' })).toHaveAccessibleDescription(
      'Within 14 days',
    );
    expect(screen.getByLabelText('Date')).toHaveValue('2026-03-01');
    expect(screen.getByRole('switch', { name: 'Newsletter' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'I accept the terms' })).toBeChecked();
    expect(await findAccessibilityProblems(container)).toEqual([]);
  });

  it('can all be changed', async () => {
    const user = userEvent.setup();
    render(<BookingForm />);

    await user.click(screen.getByRole('combobox', { name: 'Room' }));
    await user.click(screen.getByRole('option', { name: 'Large room' }));
    await user.click(screen.getByText('Invoice'));
    await user.click(screen.getByText('Newsletter'));
    await user.type(screen.getByRole('textbox', { name: /^Notes/ }), 'Ground floor');

    expect(screen.getByRole('combobox', { name: 'Room' })).toHaveTextContent('Large room');
    expect(screen.getByRole('radio', { name: 'Invoice' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Newsletter' })).toBeChecked();
    expect(screen.getByRole('textbox', { name: /^Notes/ })).toHaveValue('Ground floor');
  });

  it('shows and hides a password', async () => {
    const user = userEvent.setup();
    render(<BookingForm />);
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });
});

describe('validation', () => {
  it('names every problem next to its field and moves to the first one', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const { container } = render(
      <BookingForm defaultValues={{ name: '', date: '' }} onSubmit={onSubmit} />,
    );

    await user.click(getSubmitButton());

    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(name).toBeInvalid();
    expect(name).toHaveAccessibleDescription('As on your passport Enter a name');
    expect(name).toHaveFocus();
    expect(screen.getByLabelText('Date')).toHaveAccessibleDescription('Choose a date');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await findAccessibilityProblems(container)).toEqual([]);
  });

  it('checks a dependent field again when the field it looks at changes', async () => {
    const user = userEvent.setup();
    render(<BookingForm defaultValues={{ passwordConfirmation: 'lamps' }} />);
    await user.click(getSubmitButton());
    expect(screen.getByText('The passwords do not match')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Password'), 's');

    expect(screen.queryByText('The passwords do not match')).not.toBeInTheDocument();
  });
});

describe('submission', () => {
  it('cannot be started twice', async () => {
    const user = userEvent.setup();
    const request = createDeferred();
    const onSubmit = vi.fn(() => request.promise);
    render(<BookingForm onSubmit={onSubmit} />);

    await user.click(getSubmitButton());
    expect(screen.getByRole('button', { name: 'Booking' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Booking' }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), '{Enter}');

    request.resolve();
    expect(await screen.findByRole('button', { name: 'Book' })).not.toHaveAttribute(
      'aria-disabled',
    );
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('shows what the server says about a field at that field', async () => {
    const user = userEvent.setup();
    const error = new ApiError({
      kind: 'http',
      status: 422,
      message: 'Some values are not valid.',
      fieldErrors: { name: ['This name is taken'] },
    });
    render(<BookingForm onSubmit={() => Promise.reject(error)} />);

    await user.click(getSubmitButton());

    const name = screen.getByRole('textbox', { name: 'Name' });
    expect(name).toHaveAccessibleDescription('As on your passport This name is taken');
    expect(name).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows what the server says about other values above the form', async () => {
    const user = userEvent.setup();
    const error = new ApiError({
      kind: 'http',
      status: 422,
      message: 'Some values are not valid.',
      fieldErrors: { name: ['This name is taken'], companyId: ['Your company has no rooms left'] },
    });
    render(<BookingForm onSubmit={() => Promise.reject(error)} />);

    await user.click(getSubmitButton());

    expect(screen.getByText('This name is taken')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Your company has no rooms left');
  });

  it('shows every other failure above the form and removes it on the next try', async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new ApiError({ kind: 'network', message: 'You are offline.' }))
      .mockResolvedValueOnce();
    render(<BookingForm onSubmit={onSubmit} />);

    await user.click(getSubmitButton());
    expect(screen.getByRole('alert')).toHaveTextContent('You are offline.');

    await user.click(getSubmitButton());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
