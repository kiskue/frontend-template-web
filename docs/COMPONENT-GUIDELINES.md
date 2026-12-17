# Component guidelines

`pnpm storybook` shows the shared components, their states and both themes. Look there before you build something new.

## Which folder?

| Folder | For | Knows about |
| --- | --- | --- |
| `src/components/ui` | shadcn/ui building blocks on top of Radix UI | design tokens |
| `src/components/shared` | parts of a page: headers, sidebar, dialogs | `ui` |
| `src/components/forms` | fields that are connected to React Hook Form | `ui`, form libraries |
| `src/components/feedback` | loading, errors, empty lists, messages | `ui` |
| `src/components/data-display` | tables and lists of values | `ui`, TanStack Table |
| `src/features/<name>/components` | everything that knows what a user or an order is | its own feature |

Start in the feature. Move a component out when a second feature needs it, and remove every business word from its props on the way: `UserList` becomes a `DataTable` that has never heard of users.

## Props

- **Data in, events out.** A component gets values and reports what happened: `value` and `onValueChange`, `isOpen` and `onOpenChange`.
- **Name states as questions:** `isPending`, `isDestructive`, `hasFilters`.
- **Let the caller decide the words.** `confirmLabel="Delete user"` says more than a built-in "OK".
- **Prefer `children` and slots to switches.** `PageHeader` has an `actions` slot and not a `showAddButton` prop. See [Component composition](examples/components/component-composition.md).
- **Extend the native element** in `ui` components with `React.ComponentProps<'button'>`, so that `aria-*`, `ref` and `type` just work.
- Accept a `className` only where the layout around the component needs it.

## Every state

Data that comes from a server can be missing in three ways. Each one has a component:

| State | Component | Rule |
| --- | --- | --- |
| Loading | `Skeleton` when the layout is known, `LoadingState` when it is not | The page must not jump when the data arrives. |
| Failed | `ErrorState` with `onRetry` | Say what did not work, and offer the way out. |
| Empty | `EmptyState` with an `action` | Say why it is empty and what to do next. |

A button can be off in two ways. Use `disabled` for an action that is not available. Use `isInactive` while an answer is on its way, or at the end of a list: the button does nothing then, but it keeps the keyboard focus. `SubmitButton` and `ConfirmDialog` do this for you and change their label.

A button that disappears after a click would lose the focus as well. `ref={handFocusOver}` gives it to the closest area around it with `tabIndex={-1}`.

## Variants

Use `class-variance-authority` for looks that exclude each other, and nothing else. This is how `Badge` does it:

```tsx
// src/components/ui/badge.tsx
        success: 'bg-success/10 text-success dark:bg-success/20',
        warning: 'bg-warning/10 text-warning dark:bg-warning/20',
        info: 'bg-info/10 text-info dark:bg-info/20',
```

`cn()` from `@/lib/utils/cn` joins class names, and later classes win over earlier ones.

## Design tokens

`src/styles/tokens.css` is the only place for colors, type sizes and radii. Components use the names and never a value:

| Group | Utilities |
| --- | --- |
| Surfaces | `bg-background`, `bg-card`, `bg-popover`, `bg-muted`, `bg-accent` |
| Text | `text-foreground`, `text-muted-foreground` |
| Actions | `bg-primary`, `bg-secondary`, `bg-destructive`, each with a `-foreground` partner for the text on top |
| Feedback | `success`, `warning`, `info`, `destructive`, always together with words or an icon |
| Lines | `border` for separators, `border-input` around controls, `ring` for the focus |
| Type scale | `text-display`, `text-title` (h1), `text-heading` (h2), `text-figure`, `text-body`, `text-label`, `text-caption` |
| Radius | `rounded-sm` to `rounded-2xl`, all derived from `--radius` |
| Shadows | from the Tailwind scale: `shadow-xs` on fields and buttons, `shadow-md` on open menus. Cards have a border instead. |

A step of the type scale sets size, line height, weight and spacing together. `text-title` is everything a page title needs.

**Spacing** uses the Tailwind scale. `gap-2` between related controls, `gap-4` between rows, `gap-6` between sections. `PageContainer` sets the outer margins and the distance between sections, so pages never add their own.

**A new look** needs one file. Change the values in `:root` and `.dark`, then run `pnpm test:unit`. A test measures the contrast of every pair of colors and names the ones that are too weak. Copy the new `--background` into `index.html` as well; the same test reminds you.

## Mobile first

Classes without a prefix are for the phone. Add `sm:`, `md:` and `lg:` for what changes when there is more room, and avoid `max-sm:`, which works in the other direction.

| From | Prefix | What changes |
| --- | --- | --- |
| 0 | none | one column, the bar with the navigation at the bottom, dialogs at the bottom edge |
| 640 pixels | `sm:` | dialogs in the middle, two columns in forms, all breadcrumbs, more columns in tables |
| 1024 pixels | `lg:` | the sidebar takes the place of the bar |

**Navigation.** The entries of the bar, the drawer and the sidebar come from `src/app/config/navigation.ts`. Their order counts: the bar has five places. With more pages, it shows the first four and the button "More", which opens the drawer with all of them. Choose short names, because long ones break into two lines. A window that is less than 480 pixels high has no bar, for example a phone on its side. A button in the header opens the drawer there.

**The bottom edge.** `var(--bottom-inset)` is the height of everything that covers the page there: the bar, or the line at the bottom of an iPhone. Use it for anything that you pin to that edge, for example `bottom-(--bottom-inset)`. Messages, the focus and the end of a page already stay clear of it.

**Tables.** Leave out minor columns instead of shrinking them: `meta: { className: 'hidden md:table-cell' }`. When one of them matters on a phone, repeat it below the name, as `src/features/users/components/user-columns.tsx` does with the role.

**Dialogs.** `DialogContent` and `ConfirmDialog` come up from the bottom edge, where the thumb reaches the buttons. From 640 pixels on, they are in the middle. They scroll when they are higher than the window.

**Forms.** One column, and `sm:grid-cols-2` for short fields that belong together. Text in a field has 16 pixels on a phone, because Safari zooms into the page when it is smaller.

**Fingers.** Give a button or an entry 44 pixels on a touch screen: `pointer-coarse:min-h-11`, or a larger invisible area around it. On a desktop it can be smaller. Never show something only on hover: a finger cannot do that.

**Long text.** Names are longer than you think: `min-w-0` together with `truncate` or `wrap-break-word`. The end-to-end tests open every page at 320 pixels, and again with text that is twice as large. They fail when a page scrolls sideways.

**Browsers.** Look up every CSS property and browser function that is new to this project on [caniuse.com](https://caniuse.com), Safari first. It has to work in Chrome and Edge 126, Firefox 128 and Safari 18. Tailwind CSS 4 and `URL.parse`, which checks links, need at least these.

## Forms

Use the fields from `src/components/forms`. Each one brings its label, hint and error message, and connects them for screen readers.

| Field | Use it for |
| --- | --- |
| `TextField`, `PasswordField`, `TextareaField` | text; `type="email"` and so on choose the keyboard |
| `SelectField` | five or more options, or little space |
| `RadioGroupField` | two to four options that people should compare |
| `CheckboxField` | agreeing to something, yes or no |
| `SwitchField` | turning something on or off |
| `DateField` | a calendar date, with the date picker of the browser |

`name` only accepts fields with the right type: `<CheckboxField name="email" />` does not compile. More: [React Hook Form and Zod](examples/forms/react-hook-form-zod.md).

## Tables

The table is a set of parts and not one big component with fifty props:

| Part | Job |
| --- | --- |
| `dataTableFeatures` | registers what the parts below need in TanStack Table |
| `DataTable` | draws the rows, or the loading, error and empty state |
| `DataTableEmptyState` | says why the table is empty: nothing there yet, too many filters, or a page after the last one |
| `sortableHeader()` | a header that sorts |
| `createSelectionColumn()` | checkboxes |
| `DataTableColumnsMenu` | shows and hides columns |
| `DataTableFilter`, `SearchInput` | filters above the table |
| `DataTablePagination` | number of results, page, rows per page. Render it all the time, so that screen readers announce a new number. |

The feature creates the table with `useTable()` and decides what sorting and paging mean. `src/features/users/hooks/useUsersTable.ts` lets the server do both. `src/components/data-display/DataTable.stories.tsx` shows the same table with data that is already in the browser. In the route, `useListPage()` connects the filters and the page number to the URL.

Two rules follow from the React Compiler:

1. **Define columns outside of the component.** New column objects would rebuild every cell on every render. Use `renderRowActions` for menus that need a callback.
2. **Write `header` and `cell` as arrow functions without a name.** The compiler treats a named function like a component and may keep an old result.

Add virtualization (`@tanstack/react-virtual`) when a page shows several hundred rows at once. Pages of 10 to 50 rows do not need it.

## shadcn/ui

The components in `src/components/ui` are ours: the CLI copies them into the project, and you change them like any other file.

```sh
pnpm dlx shadcn@latest add accordion
```

Afterwards:

1. Run `pnpm lint:fix` and `pnpm format`. If ESLint reports an import from `cn`, change it to `@/lib/utils/cn`.
2. Replace colors that are not tokens.
3. Do not overwrite components that exist. They contain fixes, for example for touch targets in `src/components/ui/table.tsx`.
4. Write a story.

## Stories

A story is a component in one state. Put it next to the component as `<Name>.stories.tsx`:

```tsx
// src/components/ui/badge.stories.tsx
const meta = preview.meta({ component: Badge, args: { children: 'Active' } });

export const Default = meta.story();
// ...
export const Dark = meta.story({ ...Variants.input, globals: { theme: 'dark' } });
```

Show the states that are hard to reach in the app: loading, failed, empty, disabled, very long text, a phone. Storybook checks each one for accessibility problems. A component with links needs `decorators: [withRouter('/dashboard')]` from `.storybook/with-router.tsx`.

## More

- [Reusable components](examples/components/reusable-components.md)
- [Custom hooks](examples/components/custom-hooks.md)
- [Component composition](examples/components/component-composition.md)
- [Accessibility](ACCESSIBILITY.md)
