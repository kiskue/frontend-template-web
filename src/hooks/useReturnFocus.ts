import { useRef } from 'react';

/** Safari does not focus a button that is clicked, so the last one is remembered here. */
let lastClickedButton: Element | null = null;

document.addEventListener(
  'click',
  ({ target }) => {
    lastClickedButton = target instanceof Element ? target.closest('button') : null;
  },
  { capture: true },
);

/** The button that has opened a menu. For a submenu that is an item of another menu, and so on. */
function findMenuButton(element: Element | null): Element | null {
  const menuButtonId = element?.closest('[role="menu"]')?.getAttribute('aria-labelledby');
  const menuButton = menuButtonId ? document.getElementById(menuButtonId) : null;

  return menuButton && (findMenuButton(menuButton) ?? menuButton);
}

function findOpener(): Element | null {
  const { activeElement } = document;
  if (activeElement === document.body) return lastClickedButton;

  // Menus disappear when one of their items opens a dialog. Their button takes the item's place.
  return findMenuButton(activeElement) ?? activeElement;
}

/**
 * Puts the keyboard focus back where it was when a dialog closes. Radix only does this for its own
 * trigger component. Dialogs that are opened by state have none, and their users would have to start
 * again at the top of the page.
 */
export function useReturnFocus() {
  const originRef = useRef<{ opener: Element | null; path: string } | null>(null);

  return {
    onOpenAutoFocus() {
      originRef.current = { opener: findOpener(), path: window.location.pathname };
    },
    onCloseAutoFocus(event: Event) {
      event.preventDefault();

      const origin = originRef.current;
      const opener = origin?.opener;
      // The opener is gone when its row was deleted, and out of place when a link was followed.
      const canReturn =
        opener instanceof HTMLElement &&
        opener.isConnected &&
        origin?.path === window.location.pathname;
      const target = canReturn ? opener : document.querySelector('main');
      target?.focus({ preventScroll: true });
    },
  };
}
