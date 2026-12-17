# React Hook Form and Zod

## Problem

A form has to check values, explain mistakes, send itself once, and show what the server did not like. Written by hand, each form forgets something different.

## Incorrect implementation

```tsx incorrect
function UserForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit() {
    if (!email.includes('@')) {
      setError('Invalid input');
      return;
    }
    await fetch('/api/users', { method: 'POST', body: JSON.stringify({ email }) });
  }

  return (
    <div>
      <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <p style={{ color: 'red' }}>{error}</p>
      <button onClick={handleSubmit}>Save</button>
    </div>
  );
}
```

What goes wrong:

- Two clicks create two users.
- The Enter key does nothing, because there is no `form`.
- A placeholder is not a label, and the error belongs to no field, so a screen reader reads neither.
- When the server rejects the address, nothing happens on screen.
- Every key renders the whole form.

## Recommended implementation

The rules are in a schema, in a file of their own. The types come from it:

```ts
// src/features/auth/schemas/registration.schema.ts
export const registrationSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name').max(80, 'Use 80 characters or fewer'),
    email: emailSchema,
    ...newPasswordFields,
  })
  .refine(arePasswordsEqual, PASSWORDS_DIFFER);
```

A rule about two fields says where its message belongs. This one is in a file of its own, because resetting a password needs it as well:

```ts
// src/features/auth/schemas/new-password.schema.ts
export const PASSWORDS_DIFFER = {
  path: ['passwordConfirmation'],
  error: 'The passwords do not match',
  // Without this, Zod would compare the passwords only after every other field is valid.
  when: ({ value }: { value: unknown }) => newPasswordSchema.safeParse(value).success,
};
```

The form connects the schema, the fields and the server. One function handles a rejection:

```tsx
// src/features/users/components/CreateUserForm.tsx
async function submitUser(user: NewUser) {
  try {
    await onSubmit(user);
  } catch (error) {
    applyApiError(form, error);
  }
}
```

```tsx
// src/features/users/components/CreateUserForm.tsx
<SubmitButton isSubmitting={isSubmitting} pendingLabel="Adding user">
  Add user
</SubmitButton>
```

## Explanation

- **One source of truth.** The schema checks the values, changes them into what the API needs, and provides the types. `z.input` is what the fields hold, `z.output` is what gets sent.
- **No double submission.** `SubmitButton` does nothing while the form is being sent, and neither does the Enter key. It keeps the focus, so people with a keyboard stay where they are.
- **Errors from the server look like all others.** `applyApiError` puts them next to their field, or above the form when they belong to none. The first one gets the focus.
- **A form that edits sends only what was changed.** `pickDirtyValues()` leaves out the rest. Otherwise the form would undo what someone else has saved in the meantime. `EditUserForm` shows it.
- **`dependents` refreshes rules about two fields.** When the password changes, the confirmation is checked again, so an old message does not stay.
- **The fields are accessible.** Label, hint and error are connected in `FormField`, and `name` only accepts fields with the right type.
- **Checks in the browser are a service.** They save time. The server has to check everything again.

## When to use

For every form with more than one field, and for every form that can be rejected.

## When not to use

- A search field or a filter. Its value belongs in the URL: see [URL state](../state-management/url-state.md).
- A single switch that saves at once, as on the settings page.

## Working TypeScript example

A form for a new product. Prices are text while someone types, and numbers when they are sent. The sale price is optional, and has to be lower than the price.

```ts
// src/features/products/schemas/product-form.schema.ts
import { z } from 'zod';

const PRICE_MESSAGE = 'Enter a price such as 49.90';

/** Accepts a point and a comma, because people type what they are used to. */
const priceSchema = z
  .string()
  .trim()
  .regex(/^\d+([.,]\d{1,2})?$/, PRICE_MESSAGE)
  .transform((price) => Number(price.replace(',', '.')));

const productFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(80, 'Use 80 characters or fewer'),
  price: priceSchema,
  // An empty field holds an empty text. The API expects null.
  salePrice: z.union([z.literal('').transform(() => null), priceSchema], PRICE_MESSAGE),
});

export const productFormSchema = productFieldsSchema.refine(
  ({ price, salePrice }) => salePrice === null || salePrice < price,
  { path: ['salePrice'], error: 'The sale price has to be lower than the price' },
);

/** What the fields hold, and what is sent to the server. */
export type ProductFormValues = z.input<typeof productFormSchema>;
export type NewProduct = z.output<typeof productFormSchema>;
```

```tsx
// src/features/products/components/ProductForm.tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFormState } from 'react-hook-form';

import { FormError } from '@/components/forms/FormError';
import { SubmitButton } from '@/components/forms/SubmitButton';
import { TextField } from '@/components/forms/TextField';
import { applyApiError } from '@/lib/forms/applyApiError';

import {
  productFormSchema,
  type NewProduct,
  type ProductFormValues,
} from '../schemas/product-form.schema';

interface ProductFormProps {
  /** Rejects when the server does not accept the product. The form then shows the reason. */
  onSubmit: (product: NewProduct) => Promise<void>;
}

export function ProductForm({ onSubmit }: ProductFormProps) {
  const form = useForm<ProductFormValues, unknown, NewProduct>({
    resolver: zodResolver(productFormSchema),
    defaultValues: { name: '', price: '', salePrice: '' },
  });
  const { isSubmitting } = useFormState({ control: form.control });

  async function submitProduct(product: NewProduct) {
    try {
      await onSubmit(product);
    } catch (error) {
      applyApiError(form, error);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(submitProduct)} noValidate className="flex flex-col gap-5">
      <FormError control={form.control} />
      <TextField control={form.control} name="name" label="Name" autoComplete="off" />
      <TextField
        control={form.control}
        name="price"
        label="Price"
        inputMode="decimal"
        dependents={['salePrice']}
      />
      <TextField
        control={form.control}
        name="salePrice"
        label="Sale price"
        inputMode="decimal"
        isOptional
      />
      <SubmitButton isSubmitting={isSubmitting} pendingLabel="Saving product">
        Save product
      </SubmitButton>
    </form>
  );
}
```

The [component test](../testing/component-testing.md) shows what happens when someone makes a mistake.
