## 0.2.0
0.1.1

A large step. Names go, two families of components move into plug-ins, and screens look different: there is more room, controls are taller and text is larger. Do the steps in this order, then run your type check, your build and the checker.

### You must change

**1. Markdown moves to a plug-in.** Install 0.2.0 of `@8gn1/ui` first, with `npm install @8gn1/ui@0.2.0`: beside 0.1.1, npm refuses the plug-in. Then install the plug-in, and change the imports.

```sh
npm install @8gn1/plugin-markdown \
  react-markdown@~10.1.0 \
  remark-gfm@~4.0.1 \
  @milkdown/kit@~7.23.0
```

`@milkdown/kit` is for the editor's Rich mode. Without it the editor is the Markdown mode, with its preview. In your CSS, after the theme:

```css
@import "@8gn1/plugin-markdown/styles.css";
```

| Before | Now |
|---|---|
| `Markdown`, `MarkdownEditor` and every name that came with them, from `@8gn1/ui` | `@8gn1/plugin-markdown` |
| `@8gn1/ui/components/markdown` and `…/components/markdown-editor` | `@8gn1/plugin-markdown` |
| `@8gn1/ui/rich-markdown` | `@8gn1/plugin-markdown/rich` |
| `@8gn1/ui/docs/markdown.md` and `…/docs/markdown-editor.md` | `@8gn1/plugin-markdown/docs/…`, the same file names |
| `richPreset` | Gone. Nothing takes its place |

**2. Components that changed their name or shape.**

| Before | Now |
|---|---|
| `<Modal>`, `<ModalTrigger>`, `<ModalTitle>`, `<ModalDescription>`, `<ModalClose>` | The same names with `Dialog` for `Modal` |
| `<ModalContent>` | `<DialogContent size="lg">`, with `DialogHeader`, `DialogBody` and `DialogFooter` inside. It has its own close button: take yours out of the header |
| `<FieldRow label="Owner">` | `<Field label="Owner" orientation="horizontal">` |
| `<InlineDate boxed … onCommit={save} />` | `<DateField … onValueChange={save} />` |
| `<InlineDate … onCommit={save} />` | `<DateField inline … onValueChange={save} />` |
| `<InlineValue>High</InlineValue>` | `<Button variant="inline" size="sm">High</Button>` |
| `INLINE_VALUE` | `buttonVariants({ variant: "inline" })` |
| `<Splash />`, `SplashProps`, `…/components/splash`, `…/docs/splash.md` | `<ShellSplash />`, `ShellSplashProps`, `…/components/shell`, `…/docs/shell.md` |

**3. `Button`.**

| Before | Now |
|---|---|
| `<Button size="icon" aria-label="Add">` | `<Button iconOnly aria-label="Add">`, at any size |
| `buttonVariants({ variant: "ghost", className })` | `cn(buttonVariants({ variant: "ghost" }), className)` |
| `avatarVariants({ className })` | `cn(avatarVariants(), className)` |
| `width` and `height` on an icon inside a `Button` | Remove them. The button sizes its icon |

**4. `Badge` is a new component with the old name.** It no longer names a state or a priority.

| Before | Now |
|---|---|
| `<Badge variant="done">Done</Badge>` | `<Badge tone="success">Done</Badge>` |

The tones are `neutral`, `success`, `warning`, `danger` and `accent`. Map each of your states to one. `badgeVariants` is gone.

**5. `PeoplePicker` is now a field that you type in.**

```tsx
// Before
<PeoplePicker
  groups={{ me, project, everyone }}
  value={owner}
  onChange={(id) => setOwner(id)}
  query={query}
  onQueryChange={setQuery}
  viewerId={me.id}
  projectKey="HBR"
  canGrantAccess={false}
>
  <button>Owner</button>
</PeoplePicker>

// Now
<PeoplePicker
  aria-label="Owner"
  value={owner}
  onValueChange={setOwner}
  me={me}
  nobodyLabel="Unassigned"
>
  <PeopleGroup label="This project" people={project} />
  <PeopleGroup label="Everyone else" people={everyone} />
</PeoplePicker>
```

| Gone | Instead |
|---|---|
| A `children` control that opens it | Nothing: it is a field. For a value that reads as text, set `inline` and `aria-label` |
| `groups`, and `groups.open` | `me`, and one `PeopleGroup` for each group, with your own heading. Every group is open |
| `onChange(id, { grantAccess })` | `onValueChange(id)` |
| `query`, `onQueryChange` | Nothing: it finds by name. For a search on a server, `filter={false}` and `onInputValueChange` |
| `viewerId` | `me` |
| `projectKey`, `canGrantAccess`, and a person's `canView` and `grantRole` | Ask with a `ConfirmDialog` after the choice. A person who cannot be picked is `disabled` |
| A person's `recent` | Write it in `detail` |
| "Unassigned", always there | `nobodyLabel="Unassigned"` |
| `labels` other than `empty` | Gone with what they named. `you`, `nobody`, `matches`, `remove` and `chosen` are new. `empty` now reads "Nobody matches." |
| `PickerPerson`, `PickerGroups` | `Person`, `PeopleGroupProps` |

It needs a name: a `Field` with `htmlFor` and the same `id`, or `aria-label`.

**6. Components that are gone.** Keep your own copy, or stay on 0.1.1.

- `StateIcon`, `PriorityIcon`, `TypeIcon`, `GitIcon`, `TimeStrip`, `BurnupChart`, `DotStrip`, and `BarChart` (the plug-in `@8gn1/plugin-chart` has a new `BarChart`, with other options).
- Their values and types: `TYPE_LABEL`, `GIT_ICON_LABEL`, `gitIconVariants`, `priorityIconVariants`, `typeIconVariants`, `niceMax`, `Bar`, `BarChartProps`, `BurnupChartProps`, `BurnupPoint`, `Dot`, `DotStripProps`, `GitIconKind`, `GitIconProps`, `PriorityIconProps`, `StateCategory`, `StateIconProps`, `TaskPriority`, `TimeStripProps`, `TimeStripSegment`, `TimeStripTone`, `TypeIconProps`, `WorkItemTypeKey`.
- `OptionPicker`, `OptionMark`, `PickOption`. Build the "Choose and confirm" block: `dist/blocks/choose-and-confirm/`.
- `ScreenSettings`, `SettingsSwitch`, `SettingsAction`, `ModeMark`. Build the "A screen's settings" block: `dist/blocks/screen-settings/`. Its `@8gn1/ui/components/settings-row` (`SETTINGS_ROW`, `SettingsWords`) is gone too. A `SettingsSwitch` becomes a `DropdownMenuSwitchItem`, a `SettingsAction` a `DropdownMenuItem` with `detail`.

**7. Options that are gone.** The parts stand on the browser's own dialog and popover now.

| Part | Gone |
|---|---|
| `Dialog` | `modal` |
| `DialogContent` | `asChild`, `deferPointerDownOutside`, `forceMount`, `onFocusOutside`, `onInteractOutside`, `onPointerDownOutside` |
| `DropdownMenu` | `modal`, `dir` |
| `DropdownMenuContent` | `alignOffset`, `arrowPadding`, `asChild`, `avoidCollisions`, `collisionBoundary`, `collisionPadding`, `collisionStrategy`, `forceMount`, `hideWhenDetached`, `loop`, `sticky`, `updatePositionStrategy`, `onCloseAutoFocus`, `onEscapeKeyDown`, `onFocusOutside`, `onInteractOutside`, `onPointerDownOutside` |
| Other menu parts | `asChild` (it stays on the trigger and the item), and `forceMount` on the indicator |
| `Popover`, `PopoverAnchor` | `modal`, `virtualRef` |
| `PopoverContent` | The list of `DropdownMenuContent` without `loop`, and `deferPointerDownOutside`, `loopFocus` |
| `HoverCardContent`, `TooltipContent`, `Hint` | `alignOffset`, `arrowPadding`, `asChild`, `avoidCollisions`, `collisionBoundary`, `collisionPadding`, `collisionStrategy`, `forceMount`, `hideWhenDetached`, `sticky`, `updatePositionStrategy`, `onEscapeKeyDown`, `onPointerDownOutside`; on `HoverCardContent` also `onFocusOutside`, `onInteractOutside` |
| `TooltipProvider`, `Tooltip` | `disableHoverableContent` |
| `ToastProvider` | `announcerContainer`, `label`, `swipeDirection`, `swipeThreshold` |
| `Toast` | `asChild`, `forceMount`, `type`, `onEscapeKeyDown`, `onPause`, `onResume`, `onSwipeStart`, `onSwipeMove`, `onSwipeCancel`, `onSwipeEnd` |
| `ToastViewport`, `ToastTitle`, `ToastDescription` | `asChild` |
| `Tabs` and its parts | `asChild` |
| `Avatar`, `Progress` | `asChild` (it never worked) |
| `Input`, `Select` | The native `size` number. `size` is now `xs`, `sm`, `md` or `lg` |
| CSS variables | All that begin with `--radix-`, and the attributes that begin with `data-radix-` |

Also: to keep a panel or dialog open, control it with `open`. To send the focus elsewhere after a choice in a menu, focus it in `onSelect`. `size`, `variant` and `kind` no longer take `null`: leave them out. A `ToastClose` stands in the title's row: take away classes that put it in a corner. `value={"40"}` on `Progress` draws nothing: give a number. The `ref` of `DialogContent` is an `HTMLDialogElement`, and that of `ToastViewport` a `div`.

**8. Old names in the theme.** Nothing warns you in CSS or in `var()`. The checker finds the old class names in your components.

```sh
git grep -nwE \
  -e "foreground-2|shadow-raised|elev-raised" \
  -e "never-compact|text-(xs|sm|base|lg|[2-9]?xl)" \
  -e "[a-z]+-(ok|warn|overload)(-bg)?" \
  -e "pri-(urgent|high|medium|low|none)"
git grep -nE \
  -e "--(color-)?(ok|warn|overload)(-bg)?([^a-z-]|$)" \
  -e "--(color-)?(pri-|foreground-2)" \
  -e "--text-(xs|sm|base|lg|[2-9]?xl)([^a-z]|$)"
```

| Before | Now |
|---|---|
| `text-xs` | `text-caption` |
| `text-sm` | `text-small` |
| `text-base` | `text-body` |
| `text-lg`, `text-xl` | `text-title` |
| `text-2xl` and larger | `text-heading` |
| `text-foreground-2` | `role-default`, or `role-subtle` for supporting text |
| `bg-foreground-2`, `border-foreground-2` | `bg-muted`, `border-muted` |
| `var(--foreground-2)` | `var(--foreground)` or `var(--muted)`. A brand that set `--foreground-2` sets `--neutral-text` |
| `ok`, `warn` (`bg-ok`, `text-warn`, `var(--ok-bg)`) | `success`, `warning` |
| `overload`, `overload-bg` | `danger`, `danger-bg`. A brand that set `--overload` sets `--danger` |
| `pri-*` colours | Gone. Define your own |
| `shadow-raised`, `var(--elev-raised)` | No shadow: `border border-border` |
| `never-compact` | `<Density value="comfortable">` around the part |
| `base.radius`, `base.space`, `base.font` from `@8gn1/ui` | `corner-sm`, `corner-md`, `corner-lg`; spacing classes; `var(--font-body)`, `var(--font-display)` |

No search finds a name that is put together from pieces, such as `text-${size}`: look for those by hand. An old class makes no CSS, and `@apply text-sm` or `--theme(--text-sm)` stops the build. To keep one of Tailwind's sizes, set it in your own `@theme` **after** our import, such as `@theme { --text-sm: 0.875rem; }`. One written before it is taken away.

**New names that may be yours already:** `--accent`, `--neutral`, `--success`, `--warning`, `--chart-1` to `--chart-6` and `--corner`, and classes such as `bg-accent`. We did not have them in 0.1.1. Where both are set only one wins, for your parts and for ours, and nothing warns you: a value of yours in `@layer base` loses. Rename yours.

**9. `capacityTone` answers with new words.** `"ok"` is now `"success"`, `"warn"` is `"warning"`, `"over"` is `"danger"`. TypeScript reports an old one. Plain JavaScript says nothing.

**10. Your own lines and rings.**

- **A line above the buttons of a card or a dialog.** Both have one now. Take yours away, or there are two. A `pt-0` on `CardFooter` now puts the buttons against our line.
- **Your own `--ring`.** Delete it. The focus ring follows `--brand-accent` and is much easier to see. Your old value still wins and stays faint. Keep one only if your brand colour is very light, and make it a darker shade. A box of yours that cuts what is in it (`overflow-hidden`) needs 4 pixels of room for the ring.
- **A width on `DialogContent`** (`className="max-w-…"`). The checker now refuses it. Choose `size="sm"`, `"md"` or `"lg"`.

**11. Styles of yours that hang on what is gone.** The class names under `.md-rich` are gone, so a rule of yours on them holds nothing. `MENU_PANEL_CLASS` has other classes. A large dialog with a header of your own that has a button at its right now has the close button over it: use `DialogHeader`, or put `pe-16` on yours. `className="p-0"` on a `DialogContent` with a `DialogFooter` makes the footer wider than the dialog: use `size="lg"`. If you mirrored a `Progress`, `Workload` or `LoadingBar` from right to left yourself, take that away: they now do it, and yours turns them back.

**12. If your app used a package that came with ours** (`@radix-ui/…`, `class-variance-authority`), install it yourself. `@8gn1/ui` no longer brings them.

**13. A `Popover` inside a `<form>`.** What is in its panel now belongs to that form. While it is open its fields are sent with the form, Enter in one of them sends it, and so does a button without `type="button"`, our `Button` too. In 0.1.1 none of this happened, and nothing warns you. Give the buttons `type="button"`, and give a field that is not the form's `form=""`, or write the popover outside the form.

### Look at

Take a new set of pictures. Nearly every screen changes.

**There is more room everywhere.** A page without `<Density>` is now comfortable: every gap, padding and height that is counted in spacing steps is a sixth larger, **also in your own layout**. To keep the tight step, put `<Density value="compact">` around your app. On a phone every region is comfortable all the same. A `Dialog` and a `Toast` take the page's step, not the step of the region they are written in. Your own `--spacing` still wins when it stands **after** our theme; one in an `@theme` before it no longer does.

**Heights and widths**, in pixels, measured in a browser. "Now" is a page with no `Density`; "compact" is inside `<Density value="compact">` at a desk.

| What | 0.1.1 | Now | Compact |
|---|---|---|---|
| `Button` `sm` | 18.75 | 26.25 | 22.5 |
| `Button`, no size | 22.5 | 35 | 30 |
| `Button` `lg` | 26.25 | 43.75 | 37.5 |
| `Button size="icon"`, now `iconOnly` | 26.25 | 35 | 30 |
| `Input` | 32 | 35 | 30 |
| `Select` | 26.25 | 35 | 30 |
| `Textarea`, 2 rows | 60 | 70 | 60 |
| `Checkbox` | 13.13 | 15.31 | 13.13 |
| `Switch` | 15 | 17.5 | 15 |
| `SegmentedControl` | 32 | 35 | 30 |
| `TabsList` | 35.75 | 39.5 | 37 |
| `Badge` | 18.75 | 21.88 | 18.75 |
| `Avatar` `sm`, `md`, `lg` | 15, 18.75, 26.25 | 17.5, 21.88, 30.63 | 15, 18.75, 26.25 |
| `Progress` | 5.63 | 6.56 | 5.63 |
| `Card` with a title and one line | 82.63 | 94.44 | 87.88 |
| `Table`, head row | 30 | 37.5 | 35 |
| `Table`, body row of one line | 41.25 | 48.25 | 44.5 |
| `EmptyState` with a title and a hint | 142.5 | 168.88 | 150.75 |
| `EmptyState compact` | 45 | 55 | 50 |
| `DateField` (was `InlineDate`) | 26.25 | 35; `size="sm"` is 26.25 | 30 |
| `DropdownMenu` item | 30 | 33.13; on a phone 52.5 | – |
| `DropdownMenu` and `Popover`, least width | 176 | 210 | – |
| `Dialog`, width | 420; 360 on a phone 390 wide | 490; 355 on that phone | – |
| `Markdown`, a heading and one line | 46.19 | 53.75 | 52.5 |
| `MarkdownEditor`, a short text | 200.75 | 227.13 | 220.25 |
| `HoverCard`, width | 298 | 350 | 300 |
| `Tooltip`, greatest width | 248 | 280 | 240 |
| `Toast`, width | 300 | 420, the whole width on a phone | – |

**Text is larger.** Fields, buttons and table cells are 15 pixels (13.125). A card's title is 16.875 and semibold (13.125). A column heading is 13.125 (11.25). Markdown text is 15 (13.125), and in a field on a phone 16.875.

**The other looks**

- Corners are 3.75 on controls (6) and follow `data-corners` on the root. Cards have no shadow.
- `Dialog`, `ConfirmDialog` and `CardFooter` have a line above the buttons. A dialog closes with a short movement.
- `CardFooter` and `DialogFooter` wrap their buttons. An `Input` or a long text beside them takes a row of its own: give it `flex-1`.
- The `Switch` that is off has a stronger track. Disabled fields and tabs look disabled. An invalid `Select` has the red edge.
- Supporting table cells written with `role-subtle` are lighter than `foreground-2` was. A `TableHead` with a colour class turns bold: give it a role. Muted words in the row under the pointer turn stronger, and the row sets `--muted` while it does.
- `AvatarStack`: discs overlap less and the stack is wider. A person's avatar no longer shrinks in a row (`className="shrink"` gives that back).
- `MarkdownEditor` is one frame with one row of tools. "Write" is now the switch "MD", "Preview" stands beside it in that mode, and headings, quote, code block, table and task list are under "Insert". "Link" is new.
- A `Table` that is wider than its space shows a shade at the side that goes on. Tabs that do not fit scroll in one row, and a grid or wrapping of your own gives way until they fit. A `SegmentedControl` takes a second row. A row that holds a segmented control beside other things needs `flex-wrap`.
- No panel is larger than the window. In a browser without the popover feature (iOS before 17, Chrome before 114, Firefox before 125) panels open plainly, without movement, and a box that cuts what is in it may cut them.
- The light theme now says `color-scheme: light`, so the browser's own controls stay light on it.
- With forced colours (Windows' contrast themes) chosen, disabled, invalid and focused things can now be told apart. A `forced-colors:` colour or edge of your own on one of our parts may now lose, and a mark of your own stands twice.

**The other behaviour**

- What your page adds at the end of `body` (another library's list or toast) now lies **behind** an open dialog and cannot be pressed. Let that library draw into the dialog, or use ours.
- A dialog can no longer be built to close by its close button only. The backdrop, that button and `DialogClose` all call `onOpenChange(false)`. A dialog does not open with the focus on a control that is not in sight.
- A menu, a popover and a dropdown lie in the page beside their trigger: do not put one in a paragraph. The page behind an open menu scrolls, and one press outside closes the menu and does its own work. Stop a trigger's click on the cell around the menu if a row has its own `onClick`. Put a `Dialog` beside a `DropdownMenu`, not inside it.
- Toasts stand in a pile, at most three. Escape closes one only when the focus is in it. Nothing has `role="status"`: find a toast by its text or `[data-8gn1-toast]`.
- In `lg`, a dialog puts the focus on the first control of your content, not on the close button. Focus that your code moves right after a dialog closes does not arrive: prevent `onCloseAutoFocus` and focus there. In a dialog or a popover, a control that is disabled or hidden while it has the focus leaves the focus on the window, not on the page.
- A `Dialog` written inside a `Popover` lies in its panel: it takes the density and theme there, and its fields are not part of a form around the popover. A popover that is open from the start in a dialog takes the focus.
- Content that loads late (`React.lazy`) in a panel, dialog or toast no longer shows your outer `Suspense` fallback. Until it comes, the panel is not seen or cannot be used. For a spinner, put a `Suspense` inside the panel.
- A finger opens no `Tooltip` and no `HoverCard`.
- Tabs: focus that comes from outside the row selects nothing. Open a tab with `value`.
- `DateField` reports only whole dates with a four-digit year, and none before 1000. Give a framed one in a dialog `onEscapeKeyDown={keepOpenWhileEditing}`.
- `AvatarStack` is one `img` with its names (it was a `group`). `label=""` if the same words stand beside it.
- `MarkdownEditor`: in Rich, Ctrl or Cmd with K opens a link panel, and `/` at the start of a line opens the blocks. In the Markdown mode Ctrl or Cmd with E writes code and with K a link. A new `value` from outside starts Undo again: give the editor a `key` that names the record. Undo does nothing under the preview. While your build runs, Tailwind may warn that `highlight` is not a pseudo-element; it does no harm.
- On a phone, small controls are pressed over 44 by 44 pixels. Make rows that hold them 40 pixels high or more. Where two stand in one parent, the parent keeps its own stacking order: write a panel of your own outside it.
- A person's larger text setting now works: `--root-fs` is `93.75%` (it was `15px`, the same at the usual setting). `calc(var(--root-fs) * 20)` is no longer a length: write `20rem`. `usePhone` asks `(width < 40rem)`: a `matchMedia` stand-in in your tests must know it.
- On React 18.3 a closing `Collapse` is now `inert`.

**Your tests** will find other roles and names: the editor has no `tablist`, a `Dialog` in a real browser sets no `aria-hidden` on what is beside it, and a `DialogBody` or a `Table` that scrolls is a `group` and a Tab stop.

### You may change

- **Components that are new:** `Shell`, `Density`, `Banner`, `Breadcrumbs`, `Combobox`, `DateField`, `DialogBody`, `Link`, `NumberInput`, `Pagination`, `RadioGroup`, `Spinner`, `DropdownMenuSwitchItem`.
- **Options that are new:** `Button` `loading`, `pressed`, `iconOnly`, `variant="inline"` and `size="xs"`; `detail` on menu items; `size` on `Input`, `Select`, `SegmentedControl` and `DialogContent`; `multiple` on `PeoplePicker` and `Combobox`.
- **Charts:** the plug-in `@8gn1/plugin-chart`, with `BarChart`, `LineChart`, `PieChart` and `Sparkline`. It needs `recharts@~3.11.3` and `@import "@8gn1/plugin-chart/styles.css";`.
- **Blocks**, recipes that you build from our parts: `dist/blocks/`.
- **In the theme:** tones (`success`, `warning`, `danger`, `neutral`, `accent`), text roles, a text ladder, a corner dial, control heights, six chart colours and the class `mirrored`. `data-corners` on the root is `sharp`, `default` or `soft`. If you have your own `mirrored` class or `--mirror` variable, rename it.
- **For your own parts, in Windows' contrast themes:** the classes `forced-chosen`, `forced-off`, `forced-edge`, `forced-edge-2`, `forced-no-edge`, `forced-line` and `forced-waiting`.
- **For plug-ins of your own:** `@8gn1/ui/plugin`. It is for plug-ins, not apps: the checker's rule `8gn1/plugin-door` reports an import of it, so switch it off in the plug-in's own files.
- **A new Vite project on TypeScript 7** can run the checker with oxlint 1.80 or newer. Add `"extends": ["./node_modules/@8gn1/ui/oxlint.json"]` to `.oxlintrc.json`. The project still needs `tailwindcss` and `@tailwindcss/vite`. On TypeScript 5 or 6.0, ESLint works as before.
- **Server components** can now draw `ConfirmDialog` and `Switch` with server actions.
- **By hand no longer:** a second line of Markdown or dialog styles, a scrolling body of your own in a large dialog (`DialogBody`), `overflow-x-auto` on tabs or segments, your own message wiring on a `Field` with `htmlFor` (a screen reader would say it twice).

## 0.1.1
0.1.0

### You must change

Nothing. Every name, every import path and every component's look is as it was in 0.1.0.

### Look at

- **Your pictures.** None of them should change.
- **A `MarkdownEditor` with an `id`.** The `id` is now also on the editing box in Rich. Nothing else on the page may use the same one, and a test that looks for a text area by that `id` needs a look.
- **A script that reads the file path in the checker's messages.** The path may now be a different, correct one.

### You may change

- **The theme import can be one line.** `@import "@8gn1/ui/styles/theme.css";` is enough. A separate line for Tailwind before it does no harm.
- **A test that reads the rich editor's built file by its path** can import from `@8gn1/ui/rich-markdown` instead.
- **The note your agent reads** can name the rule book too: `node_modules/@8gn1/ui/dist/components/rules.md`.
