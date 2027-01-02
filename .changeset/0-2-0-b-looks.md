---
"@8gn1/ui": minor
---

**What looks or works differently.**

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
