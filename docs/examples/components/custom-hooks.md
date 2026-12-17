# Custom hooks

## Problem

Logic with state gets copied, because it looks as if it belonged to the component. The copies differ a little, and the same mistake has to be fixed in each of them.

## Incorrect implementation

```tsx incorrect
function Sidebar() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    function check() {
      setIsMobile(window.innerWidth < 1024);
    }
    check();
    window.addEventListener('resize', check);
  }, []);

  // ...
}
```

What goes wrong:

- The first render always assumes a large screen, so a phone shows the wrong layout for a moment.
- The listener is never removed.
- It runs for every pixel while someone changes the size of the window.
- The next component that needs the same answer gets a copy of all this.

## Recommended implementation

A hook with a name that says what it returns:

```ts
// src/hooks/useMediaQuery.ts
/** Returns whether a CSS media query matches, and re-renders when the answer changes. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener('change', onChange);

      return () => mediaQueryList.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
}
```

Hooks can use each other. This one combines a store with the hook above:

```ts
// src/hooks/useResolvedTheme.ts
export function useResolvedTheme(): 'light' | 'dark' {
  const theme = useThemeStore((state) => state.theme);
  const isDarkPreferred = useMediaQuery('(prefers-color-scheme: dark)');

  if (theme !== 'system') return theme;

  return isDarkPreferred ? 'dark' : 'light';
}
```

## Explanation

- **`useSyncExternalStore` is made for this.** It reads the right value for the first render and follows the changes. `useEffect` with `useState` is always one render late.
- **A hook shares logic, not state.** Two components that call `useMediaQuery` have two subscriptions. To share a value, use a [store](../state-management/zustand-store.md).
- **Return what the caller needs and nothing more.** One value, or an object with names when there are several.

| Hook                                      | Place                       |
| ----------------------------------------- | --------------------------- |
| does not know the business                | `src/hooks`                 |
| belongs to a feature, also every mutation | `src/features/<name>/hooks` |
| only makes sense with one component       | next to that component      |

## When to use

- A second component needs the same state logic.
- The logic hides something that is not obvious, such as subscriptions, timers or focus.
- A component is hard to read, and a part of it has a clear name.

## When not to use

- The function does not call any hook. Then it is a normal function, and normal functions are easier to use.
- The name would be `useUserPageLogic`. Moving everything out of a component into one hook only moves the problem.

## Working TypeScript example

```ts
// src/hooks/useIsOnline.ts
import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);

  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** Returns whether the device has a connection. It does not say that our server can be reached. */
export function useIsOnline(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine);
}
```

```tsx
// src/components/feedback/OfflineNotice.tsx
import { useIsOnline } from '@/hooks/useIsOnline';

import { Alert } from './Alert';

export function OfflineNotice() {
  const isOnline = useIsOnline();

  if (isOnline) return null;

  return (
    <Alert variant="warning" isAnnounced>
      You are offline. What you see may be out of date.
    </Alert>
  );
}
```

The test changes the world around the hook, and not the hook:

```ts
// tests/unit/hooks/useIsOnline.test.ts
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useIsOnline } from '@/hooks/useIsOnline';

it('follows the connection of the device', () => {
  const isOnline = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  const { result } = renderHook(() => useIsOnline());
  expect(result.current).toBe(true);

  isOnline.mockReturnValue(false);
  act(() => void window.dispatchEvent(new Event('offline')));

  expect(result.current).toBe(false);
});
```
