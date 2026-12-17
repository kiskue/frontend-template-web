/**
 * A ref for parts of a page that can disappear under the hands of their users, such as an error
 * message after "Try again". The focus moves to the closest element around it with tabindex="-1", and
 * every layout has one: <main>. Without this, people with a keyboard start again at the top.
 */
export function handFocusOver(element: HTMLElement | null) {
  return () => {
    if (!element?.contains(document.activeElement)) return;

    element.parentElement?.closest<HTMLElement>('[tabindex="-1"]')?.focus({ preventScroll: true });
  };
}
