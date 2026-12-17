# Bad and good components

## Problem

A component that loads data, decides what it means and draws it is quick to write. It is hard to test, impossible to reuse, and every change puts all of its jobs at risk.

## Incorrect implementation

```tsx incorrect
export function Products() {
  const [data, setData] = useState<any>([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetch('https://api.example.com/v1/products')
      .then((res) => res.json())
      .then((json) => setData(json));
  }, []);

  return (
    <div>
      <input onChange={(e) => setFilter(e.target.value)} />
      {data
        .filter((item: any) => item.name.includes(filter))
        .map((item: any, i: number) => (
          <div key={i} onClick={() => (window.location.href = '/products/' + item.id)}>
            {item.name}{' '}
            <span style={{ color: item.stock === 0 ? 'red' : item.stock < 6 ? 'orange' : 'green' }}>
              {item.stock === 0 ? 'Sold out' : item.stock < 6 ? 'Almost sold out' : 'Available'}
            </span>
          </div>
        ))}
    </div>
  );
}
```

What goes wrong:

- A failed request leaves an empty page. Nobody learns why.
- `any` hides typing mistakes until someone opens the page.
- The rule "fewer than 6 is almost sold out" exists twice in this component, and probably again elsewhere.
- The list cannot be used with a keyboard, and the input has no label.

## Recommended implementation

Give each job its own place, and keep the component to what it is good at: turning props into a screen. This is the complete badge for the status of a user:

```tsx
// src/features/users/components/UserStatusBadge.tsx
const VARIANT_BY_STATUS: Record<UserStatus, ComponentProps<typeof Badge>['variant']> = {
  active: 'success',
  invited: 'info',
  suspended: 'warning',
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  return <Badge variant={VARIANT_BY_STATUS[status]}>{getStatusLabel(status)}</Badge>;
}
```

## Explanation

| Job                       | Place                                       |
| ------------------------- | ------------------------------------------- |
| Load and check the data   | `api/` and `schemas/`, read with `useQuery` |
| Decide what a value means | a function in `utils/`, without React       |
| Draw one thing            | a small component                           |
| Put the parts together    | the page component                          |

`Record<UserStatus, ...>` is a safety net. When the API gets a new status, this file stops compiling until someone has chosen a color for it. A chain of `? :` would silently pick the last one.

## When to use

- A component does two of these jobs: loading, deciding, drawing.
- The same condition appears in a second place.
- You cannot describe the component in one short sentence.

## When not to use

- Do not split a component only because it is long. A long form with twenty simple fields is easier to read in one piece.
- A condition that appears once and needs no explanation can stay where it is.

## Working TypeScript example

The rule is a function that anyone can read and test:

```ts
// src/features/products/utils/getStockLevel.ts
export type StockLevel = 'available' | 'low' | 'sold-out';

const LOW_STOCK_LIMIT = 5;

export function getStockLevel(stock: number): StockLevel {
  if (stock === 0) return 'sold-out';

  return stock <= LOW_STOCK_LIMIT ? 'low' : 'available';
}
```

The component only translates the result into words and a color:

```tsx
// src/features/products/components/StockBadge.tsx
import type { ComponentProps } from 'react';

import { Badge } from '@/components/ui/badge';

import { getStockLevel, type StockLevel } from '../utils/getStockLevel';

interface BadgeContent {
  label: string;
  variant: ComponentProps<typeof Badge>['variant'];
}

const CONTENT_BY_LEVEL: Record<StockLevel, BadgeContent> = {
  available: { label: 'Available', variant: 'success' },
  low: { label: 'Almost sold out', variant: 'warning' },
  'sold-out': { label: 'Sold out', variant: 'destructive' },
};

export function StockBadge({ stock }: { stock: number }) {
  const { label, variant } = CONTENT_BY_LEVEL[getStockLevel(stock)];

  return <Badge variant={variant}>{label}</Badge>;
}
```

The [unit test](../testing/unit-testing.md) for the rule needs no component at all.
