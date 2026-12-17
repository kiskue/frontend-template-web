# Accessibility

The goal is WCAG 2.2, level AA. That covers people who use a keyboard, a screen reader, a magnifier or voice control, and everyone who holds a phone in bright sunlight.

Tools find less than half of all problems. This project automates what can be automated, and this page lists what a person has to check.

## What you get for free

| Topic | How it works | Where |
| --- | --- | --- |
| Landmarks | Every page has one `main`, one `h1`, and a link that jumps over the navigation. | `src/app/layouts`, `src/components/shared/SkipLink.tsx` |
| Page changes | The focus moves to the new page. A change of a filter or tab leaves it alone. | `src/app/router/useFocusAfterNavigation.ts` |
| Dialogs | The focus stays inside and goes back to the button that opened the dialog. | Radix UI, `src/hooks/useReturnFocus.ts` |
| Keyboard focus | It stays on a button that is waiting, and moves to the area around one that disappears. | `src/components/ui/button.tsx`, `src/lib/utils/handFocusOver.ts` |
| Forms | Labels, hints and errors are connected to their field. The first invalid field gets the focus. | `src/components/forms/FormField.tsx` |
| Status messages | Loading states use `role="status"`, errors use `role="alert"`. Toasts and a new number of results are announced. | `src/components/feedback`, `src/components/data-display/DataTablePagination.tsx` |
| Tables | Real table elements with a caption. Headers say how the column is sorted. | `src/components/data-display/DataTable.tsx` |
| Contrast | A test measures every pair of colors: 4.5 for text, 3 for controls and the focus ring. | `tests/unit/project/design-tokens.test.ts` |
| Contrast themes | The focus, charts and chosen options stay visible when Windows replaces all colors. | `src/styles/globals.css` |
| Time limits | Two minutes before somebody is signed out for inactivity, a dialog asks them. One key is enough to stay. | `src/features/auth/components/InactivityGuard.tsx` |
| Sign-in | Password managers can fill in every field, so nobody has to remember or copy anything. | `src/components/forms/PasswordField.tsx` |
| Touch | Buttons, fields and entries of a menu are at least 44 pixels high on touch screens, and so is the area around a checkbox. WCAG asks for 24. | `src/components/ui` |
| Bars at the edges | The header and the bar at the bottom do not cover the element with the focus. The bar disappears when the page is magnified so much that it would take too much room. | `src/styles/globals.css`, `src/app/layouts/DashboardLayout.tsx` |
| Motion | Animations stop when the device asks for reduced motion. | `src/styles/globals.css` |

## Rules for new code

1. **Use the element that does the job.** A `button` for actions, a link for addresses, lists for lists. A `div` with `onClick` does not work with a keyboard.
2. **Every control has a name.** An icon button needs `aria-label`, and the name should say what it acts on: "Actions for Priya Nair" and not "More".
3. **Use ARIA last.** No ARIA is better than wrong ARIA. Radix UI already sets it for menus, tabs and dialogs.
4. **Never use color alone.** `UserStatusBadge` says "Suspended", and the color only supports the word.
5. **Headings form an outline.** One `h1` per page, `h2` for sections. Choose the level for the structure and the size with a class.
6. **Say what went wrong and how to fix it.** "Enter an email address like name@example.com" helps. "Invalid input" does not.
7. **Hide decoration** with `aria-hidden="true"`.
8. **Use `useReturnFocus()`** for a dialog that is opened by state and not by a trigger. `ConfirmDialog` does it for you.
9. **Never lose the focus.** Use `isInactive` and not `disabled` for a button that waits for an answer, and `handFocusOver` for one that disappears after a click.
10. **Do not rely on backgrounds and shadows alone.** The contrast themes of Windows remove both. Add `forced-colors:bg-[CanvasText]` to a bar or a marker that has to stay visible.

## Automatic checks

| When | What |
| --- | --- |
| While you type | ESLint with the strict rules of `jsx-a11y` |
| In Storybook | axe checks every story. Open the "Accessibility" panel to see the result. |
| In component tests | `findAccessibilityProblems()`, and every query by role and name |
| In end-to-end tests | axe checks every page, a dialog with errors and an open menu, in both themes and screen sizes |
| In end-to-end tests | a user is added with the keyboard alone, and the focus is visible in a contrast theme |

Add a new page to the list in `tests/e2e/accessibility.spec.ts`.

## Checks by hand

Do this for every new page. It takes a few minutes.

**With the keyboard.** Put the mouse away.

- [ ] Tab reaches everything that can be used, in the order in which you read it. Safari skips links until you turn on "Press Tab to highlight each item on a webpage" in its advanced settings.
- [ ] You always see where the focus is.
- [ ] Enter follows links and presses buttons, the space bar presses buttons and checkboxes, and the arrow keys move inside menus, tabs and radio groups.
- [ ] Escape closes what is open, and the focus goes back to where it was.
- [ ] Nothing traps you.

**With your eyes.**

- [ ] At 200 % and 400 % zoom everything is still readable, and only tables scroll sideways.
- [ ] The page works in both themes, and with reduced motion.
- [ ] Long names and translated texts do not cover anything.

**With a screen reader.** NVDA on Windows and VoiceOver on a Mac (Command + F5) are free.

- [ ] The list of headings describes the page.
- [ ] Each field says its label, its hint and its error.
- [ ] Results that appear later are announced: a message, a new number of results.

## Known limits

- The date field uses the date picker of the browser. Its look and its keyboard shortcuts differ between browsers, and it is usable in all of them.
- Safari before version 27 does not scroll far enough when somebody uses the Tab key, so the header or the bar can cover the element with the focus until the page is moved ([WebKit bug 290096](https://bugs.webkit.org/show_bug.cgi?id=290096)).
- Nobody has tested the template with people who depend on assistive technology. Plan that for your product, and before you claim that it conforms.

## More

- [WCAG 2.2 quick reference](https://www.w3.org/WAI/WCAG22/quickref/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/), patterns with the expected keys
- [Component tests](examples/testing/component-testing.md)
