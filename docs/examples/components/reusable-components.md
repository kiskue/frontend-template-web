# Reusable components

## Problem

"We already have that" is only good news when the component fits. One that knows about users, loads its own data or decides where it stands on the page fits in one place.

## Incorrect implementation

```tsx incorrect
export function CopyInvoiceNumber({ invoice }: { invoice: Invoice }) {
  const { t } = useInvoiceTranslations();

  return (
    <div className="absolute top-4 right-4 mt-6">
      <span
        onClick={() => {
          navigator.clipboard.writeText(invoice.number);
          alert('Copied!');
        }}
      >
        <CopyIcon /> {t('copyInvoiceNumber')}
      </span>
    </div>
  );
}
```

What goes wrong:

- It needs an invoice, although it only copies a text.
- It decides its own position, so it looks wrong everywhere else.
- A `span` with `onClick` cannot be used with a keyboard.
- It says "Copied!" even when the browser has refused.

## Recommended implementation

A shared component asks for values, reports events and leaves its place to the caller. This is the complete interface of the empty state:

```tsx
// src/components/feedback/StateMessage.tsx
export interface StateMessageProps {
  title: string;
  description?: string;
  /** What to do next, usually a button. */
  action?: ReactNode;
  className?: string;
}
```

It knows how an empty list should look. Which list, why it is empty and what to do next comes from the feature:

```tsx
// src/features/users/components/UsersPage.tsx
<EmptyState
  icon={UsersIcon}
  title="No users yet"
  description="Use “Add user” to invite the first person."
/>
```

## Explanation

Read the props aloud. If one of them is a word from your business (user, invoice, order), the component belongs to that feature.

A component that others use also needs what one place can live without: a name for screen readers, a state for failures, and a story that shows how it looks. That is the price of sharing, and the reason to wait until a second place needs it. `DataTableEmptyState` was a part of the users page until the audit log became the second list with filters.

## When to use

- Two features need the same thing, and it means the same in both.
- The component hides something that is easy to get wrong, such as focus, keyboard control or error handling.

## When not to use

- Two things only look alike today. The card of a user and the card of a product will develop in different directions.
- You would need a prop for every place where it is used. Let the caller compose it: see [Component composition](component-composition.md).

## Working TypeScript example

```tsx
// src/components/shared/CopyButton.tsx
import { CopyIcon } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

interface CopyButtonProps {
  /** What ends up in the clipboard. */
  text: string;
  /** Says what is copied, for example "Copy invoice number". */
  label: string;
}

export function CopyButton({ text, label }: CopyButtonProps) {
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied');
    } catch {
      // The browser refuses without HTTPS, and when someone has denied the permission.
      toast.error('This could not be copied', { description: 'Select the text and copy it.' });
    }
  }

  return (
    <Button variant="ghost" size="icon" aria-label={label} onClick={copyText}>
      <CopyIcon />
    </Button>
  );
}
```

Show it in Storybook, so that others find it:

```tsx
// src/components/shared/CopyButton.stories.tsx
import preview from '@storybook-config/preview';

import { CopyButton } from './CopyButton';

const meta = preview.meta({
  component: CopyButton,
  args: { text: 'INV-2026-0042', label: 'Copy invoice number' },
});

export const Default = meta.story();
```

The invoice page uses it like this: `<CopyButton text={invoice.number} label="Copy invoice number" />`. The next feature passes its own text.
