---
"@8gn1/ui": minor
---

**What you must change.** The same text, with the steps of an update, is in the [Upgrade Guide](https://8gn1.dev/upgrade/).

**1. Markdown moves to a plug-in.** Install 0.2.0 of `@8gn1/ui` first: beside 0.1.1, npm refuses the plug-in. Then install the plug-in, and change the imports.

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
