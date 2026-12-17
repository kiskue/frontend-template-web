# Component composition

## Problem

A card needs a title, then a subtitle, then a button, then a title that is a link. If the component has to foresee every combination, it never ends.

## Incorrect implementation

```tsx incorrect
<Card
  title="Lamp"
  titleHref="/products/lamp"
  subtitle="3 left"
  subtitleColor="orange"
  icon={LampIcon}
  iconPosition="left"
  footerButtonLabel="Order"
  footerButtonVariant="outline"
  onFooterButtonClick={order}
  isFooterSeparated
>
  ...
</Card>
```

Each prop describes a piece of HTML from a distance. The order of the parts is fixed, a second button is impossible, and the component grows with every page.

## Recommended implementation

Small parts that fit together. `Card` provides the frame, and the caller decides what is in it and in which order:

```tsx unchecked
<Card>
  <CardHeader>
    <CardTitle>Lamp</CardTitle>
    <CardDescription>3 left</CardDescription>
  </CardHeader>
  <CardContent>...</CardContent>
</Card>
```

Some parts can lend their look and behavior to another element. With `asChild`, a menu item becomes a real link and keeps everything that a menu item can do:

```tsx
// src/app/layouts/DashboardLayout.tsx
<DropdownMenuItem asChild>
  <Link to="/dashboard/settings">
    <SettingsIcon aria-hidden="true" />
    Settings
  </Link>
</DropdownMenuItem>
```

## Explanation

- **The parts share a look and not a state.** `CardTitle` works without knowing which card it is in.
- **The structure stays visible.** You read the page in the order in which it appears.
- **`asChild` keeps the right element.** A link that looks like a button is still a link: people can open it in a new tab, and screen readers announce it correctly. Never put a `button` into an `a`.
- **Parts that depend on each other** (a tab and its panel, a field and its label) come from Radix UI. It connects them, so that you do not have to.

## When to use

- The content differs from place to place, and the frame stays the same.
- You want to change the order or the number of parts.
- A component has props such as `titleHref`, `headerRight` or `renderFooter`.

## When not to use

- The same combination appears again and again. Make it a component of its own, as in the example below. Nobody should have to remember six parts to show a product.
- The parts have to be complete to work. `ConfirmDialog` is one component, because a dialog without a title or a way out would be a mistake.

## Working TypeScript example

A feature combines the parts once, and keeps one gap for what differs:

```tsx
// src/features/products/components/ProductCard.tsx
import type { ReactNode } from 'react';

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import type { Product } from '../types/product.types';

import { StockBadge } from './StockBadge';

interface ProductCardProps {
  product: Product;
  /** A button or a menu in the corner. */
  action?: ReactNode;
}

export function ProductCard({ product, action }: ProductCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{product.name}</CardTitle>
        <CardDescription>{product.stock} left</CardDescription>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>
        <StockBadge stock={product.stock} />
      </CardContent>
    </Card>
  );
}
```

One page shows the card alone, another one adds an action:

```tsx
// src/features/products/components/ProductComparison.tsx
import type { Product } from '../types/product.types';

import { CompareButton } from './CompareButton';
import { ProductCard } from './ProductCard';

export function ProductComparison({ products }: { products: readonly Product[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} action={<CompareButton product={product} />} />
        </li>
      ))}
    </ul>
  );
}
```

`CompareButton` is from the example about the [Zustand store](../state-management/zustand-store.md), and `StockBadge` from [Bad and good components](../clean-code/bad-vs-good-components.md).
