# Composition patterns

## Problem

A shared component gets an option for every wish. After a year it has thirty props, some of them contradict each other, and nobody dares to change it.

## Incorrect implementation

```tsx incorrect
<PageHeader
  title="Users"
  showAddButton
  addButtonLabel="Add user"
  onAdd={openDialog}
  showExportButton={isAdmin}
  onExport={exportUsers}
  isExportDisabled={isExporting}
  exportIcon="download"
  hideButtonsOnMobile
/>
```

The header knows about adding and exporting. The next page wants a menu in this place, so `showMenu` and `menuItems` follow.

## Recommended implementation

Leave a gap and let the caller fill it. The header decides where the actions go, and not what they are:

```tsx
// src/components/shared/PageHeader.tsx
  /** The main things to do on this page. They wrap below the title on small screens. */
  actions?: ReactNode;
// ...
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
```

```tsx
// src/features/users/components/UsersPage.tsx
<PageHeader
  title="Users"
  description="Everyone who can sign in, and what they are allowed to do."
  actions={
    <Button onClick={() => setOpenDialog({ type: 'create' })}>
      <PlusIcon aria-hidden="true" />
      Add user
    </Button>
  }
/>
```

## Explanation

This project uses four patterns:

| Pattern | Use it when | Example |
| --- | --- | --- |
| `children` | there is one gap | `PageContainer`, `Card` |
| Named slots | there are several gaps | `actions` in `PageHeader`, `start` and `end` in `AppHeader` |
| A render function | the content needs a value that only the component has | `renderRowActions` in `DataTable` |
| Small parts | the caller should decide about order and number | `CardHeader`, `CardTitle`, `CardContent` |

Hooks are composed in the same way: `useResolvedTheme` combines `useMediaQuery` and the theme store, and neither of them knows the other.

The caller writes a little more. In return, a new wish changes the page that has it, and not the component that everyone shares.

## When to use

- You are about to add a second `show...` prop.
- Two pages need the same layout with different content.
- A prop only exists to be passed on to a component inside.

## When not to use

- When the content always has to be the same, a prop is better. `ConfirmDialog` takes `confirmLabel` as text, because its buttons have to look and behave alike everywhere.
- Do not prepare gaps that nobody needs yet. Adding one later does not break any caller.

## Working TypeScript example

The layout has two gaps and no idea what will be in them:

```tsx
// src/components/shared/Toolbar.tsx
import type { ReactNode } from 'react';

interface ToolbarProps {
  /** Read by screen readers, for example "Product filters". */
  label: string;
  /** Search and filters. */
  children: ReactNode;
  /** Buttons at the end of the row. */
  actions?: ReactNode;
}

/** A row of controls above a list. It wraps on small screens. */
export function Toolbar({ label, children, actions }: ToolbarProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      {children}
      {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
    </div>
  );
}
```

The feature fills them:

```tsx
// src/features/products/components/ProductsToolbar.tsx
import { SearchInput } from '@/components/shared/SearchInput';
import { Toolbar } from '@/components/shared/Toolbar';
import { Button } from '@/components/ui/button';

import type { ProductSearch } from '../schemas/product-search.schema';

interface ProductsToolbarProps {
  search: ProductSearch;
  onSearchChange: (changes: Partial<ProductSearch>) => void;
  onAdd: () => void;
}

export function ProductsToolbar({ search, onSearchChange, onAdd }: ProductsToolbarProps) {
  return (
    <Toolbar label="Product filters" actions={<Button onClick={onAdd}>Add product</Button>}>
      <SearchInput
        label="Search products"
        value={search.search}
        onSearch={(value) => onSearchChange({ search: value })}
      />
    </Toolbar>
  );
}
```

`ProductSearch` comes from the example about [URL state](../state-management/url-state.md).
