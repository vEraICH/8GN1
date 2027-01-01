# 8GN1 design reference (`@8gn1/ui`)

A **brand-neutral structural** layer (tokens + components) that any brand reskins through
one accent variable. Product-minimal and dark-first. Feature UI is built only from these components.

This page is the repository's own reference and keeps some of the package's history. It does
not ship. What an agent reads is in the package: `src/components/rules.md` for the rules that
hold everywhere, `src/components/index.md` for the list, and one file per component.

- **Structure vs. skin:** the system owns spacing, type, component anatomy, and the
  semantic color roles. A brand owns only the accent (and logo/name). Swapping brand
  changes `--brand-accent`; nothing else moves.
- **Aesthetic:** dense flat neutrals: near-achromatic layered surfaces, hairline borders.
  Inter Variable UI face; Space Grotesk only for a product's name.
- **Sizes:** the root is 15px (`--root-fs: 93.75%`). Room and height are counted in steps.
- **Two densities.** A page starts comfortable: a step is 4.375px. In a compact region
  (`Density`) it is 3.75px. Text is one size in both. A phone is always comfortable.
- **Control heights:** `xs`, `sm`, `md` (default), `lg`: 21.875, 26.25, 35 and 43.75px
  comfortable; 18.75, 22.5, 30 and 37.5px compact.
- **Text ladder:** `text-caption` 11.25 on 16, `text-small` 13.125 on 20, `text-body` 15 on 22,
  `text-title` 16.875 on 24, `text-heading` 22.5 on 28.
- **Text roles:** `role-default`, `role-strong`, `role-subtle`. `text-label` is the small capital
  label, a named option that no screen uses unasked.
- **Corners:** `corner-sm` 3.75px (controls, badges), `corner-md` 7.5px (cards, menus, messages),
  `corner-lg` 11.25px (dialogs). `data-corners` on the root picks `sharp`, `default` or `soft`.
- **One shadow,** `shadow-overlay`, for what floats above a live page. What lies on the page has
  a border and no shadow; a dialog has `border-dialog` and no shadow.
- **No monospace anywhere**: numerics align via
  `font-variant-numeric: tabular-nums` on the body face.

## Theming

Two modes, selected by a `data-theme` attribute on `<html>`: `light` (default) and `dark`.
Import the stylesheet once, in one of the app's `.css` files. It brings Tailwind in itself, so
this one line is the whole set-up. Do not import it from JavaScript: the checker reads the
theme's colours from the `.css` file.

```css
@import "@8gn1/ui/styles/theme.css";
```

Then set the mode and inject the brand accent:

```tsx
// <html data-theme="dark" style={{ ["--brand-accent" as string]: brand.colors.accent }}>
//   ...app...
// </html>
```

- `theme.css` uses Tailwind v4 (`@import "tailwindcss"` + `@theme inline`) and maps the
  semantic CSS variables to utility classes (`bg-background`, `text-danger`, `bg-primary`).
- `--primary` is defined as `var(--brand-accent)`, so a brand override reskins every
  component.

## Tokens

Semantic tokens (values per mode):

| Token | Light | Dark |
|---|---|---|
| `--background` (app canvas) | `#EFF0F0` | `#0E0F10` |
| `--surface` (content plane) | `#FFFFFF` | `#141515` |
| `--surface-2` (wells, bands) | `#F4F5F5` | `#181A1B` |
| `--surface-3` (deepest well) | `#ECEDED` | `#26292A` |
| `--sidebar` | `#F5F6F8` | `#131417` |
| `--foreground` | `#1D1F20` | `#E4E6E7` |
| `--muted` (second-level: IDs, meta) | `#676C6F` | `#8E9396` |
| `--placeholder` | `#8A9093` | `#6E7477` |
| `--border` (hairline) | `#EAEBEB` | `#222425` |
| `--border-strong` | `#DADCDD` | `#36393A` |
| `--primary` (`= --brand-accent`) | `#6E4FD4` | `#7C5CE0` |
| `--success` / `--warning` / `--danger` (the mark of a tone: an icon or a dot) | `#46A758` / `#F59E0B` / `#CE433C` | `#5CBB6E` / `#F5B21B` / `#E25C55` |
| `--<tone>-bg` and `--<tone>-text` (a tone's pale fill, and the shade for words on it) for `neutral`, `success`, `warning`, `danger`, `accent` | see `theme.css` | see `theme.css` |
| `--review` (In-review / agent hue) | `#8B5CF6` | `#A78BFA` |
| `--chart-1` (chart series 1) | `#257de0` | `#338ced` |
| `--chart-2` (chart series 2) | `#f47230` | `#e76624` |
| `--chart-3` (chart series 3) | `#00b894` | `#00a888` |
| `--chart-4` (chart series 4) | `#f2a600` | `#d28e05` |
| `--chart-5` (chart series 5) | `#ee7fac` | `#e24d8b` |
| `--chart-6` (chart series 6) | `#008a17` | `#0aac23` |

Plus the one shadow (the `shadow-overlay` utility) and interaction tints
(`--hover`, `--active`).

**Chart colours.** The series of a chart take `--chart-1` to `--chart-6` (classes such as `bg-chart-1`, `fill-chart-1`, `stroke-chart-1`), in that order; one series alone takes the accent. There are six: a seventh is never made up, and the rest are grouped as "Other". A tone is never a series colour, and a series colour never says that something is good or wrong. In light, 2 to 5 are pale on white, so a chart also has its labels and its table.

Signal colors (`success/warning/danger/review`) are **separate from the accent** — never
use the accent to signal state, and never signal state with a raw hex.
`--brand-accent-contrast` (primary-button text) is **white in every theme**
(decision 2026-07-11): a brand's dark accent must be deep enough to carry white.

**Words in the brand colour use `--accent-text` (`text-accent-text`)**, such as a link's.
`--primary` is for fills, borders and marks: as small words it is under 4.5 to 1 in the dark theme.

## Components

Import from the package root: `import { Button, Card, Workload } from "@8gn1/ui";`

### Button
`variant`: `primary` | `secondary` | `outline` | `ghost` | `destructive`. `size`: `xs` | `sm` | `md` (default) | `lg`, the same four names and heights as every control. `iconOnly` for a square button with one icon. `asChild` to render a child element. Primary text is white in every theme.
```tsx
<Button variant="primary">Create task</Button>
<Button asChild><a href="/x">Open</a></Button>
```

### Input / Textarea / Field
`Input` and `Select` have a `size`: `xs`, `sm`, `md` (default) or `lg`. `Field` wraps a control with a label, and either a `hint` or an `error`. `orientation="horizontal"` puts the label on the left, for a panel of details. Set `aria-invalid` on the control for the error style.
```tsx
<Field htmlFor="est" label="Estimate" error="Must be positive">
  <Input id="est" aria-invalid />
</Field>
```

### Shell
The frame of an app, with the navigation in a column beside the page or, with `nav="top"`, in a row above it: `Shell` + `ShellNav` (`ShellBrand`, `ShellNavGroup`, `ShellNavItem`, `ShellNavSection`, `ShellNavFooter`) / `ShellBar` (`ShellActions`) / `ShellMain`. Only `ShellMain` scrolls. The navigation folds to icons: whether it does is one attribute, `data-nav-folded`, and "auto" is worked out by the stylesheet at `lg`, so a page drawn on a server does not move when it wakes up. `ShellNavSection` is the second and last level: open, its places stand under it; folded, its icon opens them in a floating panel beside the navigation. Without a word from the app it is open when the current place is inside, and the stylesheet sees that with `:has()` too. In the top frame the row measures itself (`top-row.ts`): every place is put into it, and they leave from the end while it is wider than it can show, never the current one. The browser does the arithmetic, so names, text size and direction need no rule. A place that has left stays in the row, unseen, and draws a copy of itself into the panel of "More" while that is open. A server cannot measure, so what it draws is one row that hides what runs out of it, with the account held at the far end. On a phone the same navigation is a drawer: the `nav` always stands inside one `dialog`, which has no box at a desk, so each place is on the page once. The actions that are not the main one go into a `DropdownMenu`. Without a `ShellNav` the bar is the whole frame, with `ShellBrand` at its start and the trail as one step back and the title; the stylesheet sees it with `:has()`. `ShellSplash` is what the app shows before the frame is there. Which frame to choose, its parts and their order are in `shell.md`; the design is `docs/design/0.2.0-shell.md`.
```tsx
<Shell nav="side">
  <ShellNav label="Main"><ShellBrand name="Harbour" logo={logo} href="/" /><ShellNavItem href="/tasks" icon={<ListIcon />} current>Tasks</ShellNavItem></ShellNav>
  <ShellBar>…</ShellBar>
  <ShellMain>{page}</ShellMain>
</Shell>
```

### Card
`Card` + `CardHeader` / `CardTitle` / `CardDescription` / `CardContent` / `CardFooter`. A card lies on the page: a border, the middle corner, no shadow. Its parts and their order are in `card.md`, "Composition".
```tsx
<Card><CardHeader><CardTitle>TASK-018</CardTitle></CardHeader><CardContent>Workload view</CardContent></Card>
```

### Avatar
`fallback` initials; `size`: `sm` (17.5 pixels) | `md` (21.875, default) | `lg` (30.625), a seventh less in compact. `kind="agent"` marks agent assignees (square + `--review` hue) distinct from humans. With `src`, the picture appears when it has loaded. Our own code.
```tsx
<Avatar fallback="PL" size="lg" />
<Avatar fallback="CC" kind="agent" />
```

### Tabs
`Tabs` + `TabsList` / `TabsTrigger` / `TabsContent` (keyboard-navigable: arrow keys, Home and End; our own code).
```tsx
<Tabs defaultValue="details">
  <TabsList><TabsTrigger value="details">Details</TabsTrigger></TabsList>
  <TabsContent value="details">…</TabsContent>
</Tabs>
```

### Dialog
`Dialog` + `DialogTrigger` / `DialogContent` / `DialogHeader` / `DialogTitle` / `DialogDescription` / `DialogBody` / `DialogFooter` / `DialogClose`. `size`: `sm`, `md` (default) or `lg`, for a whole record. What is between header and footer stands in `DialogBody`, which scrolls while they stay. Escape and a press outside close it.
```tsx
<Dialog><DialogTrigger>Open</DialogTrigger>
  <DialogContent><DialogTitle>Move to In Review?</DialogTitle></DialogContent>
</Dialog>
```

### Toast
`ToastProvider` + `ToastViewport` at the app root; render `Toast` (`variant`: `default` | `ok` | `warn` | `danger`) with `ToastTitle` / `ToastDescription`, `ToastAction` and `ToastClose`. The mutation-feedback surface; most apps use `ToasterProvider` and `useToast` instead. Tone reads through a leading dot, never a colored side stripe. Several stand in a pile that opens when it is pointed at, tapped or focused; a `danger` one stays whole above it. It goes into an open dialog by itself.
```tsx
<Toast open variant="ok"><ToastTitle>Moved to In Review</ToastTitle></Toast>
```

### Table
`Table` + `TableHeader` / `TableBody` / `TableRow` / `TableHead` / `TableCell`. Scrolls horizontally within its own container; cells use `tabular-nums`. The frame has a border, the middle corner and no shadow; a row's height follows the density of its region. Cells take `role-default` or `role-subtle`; its parts are in `table.md`, "Composition".

### Breadcrumbs
`Breadcrumbs` + `Breadcrumb` (`href`, `asChild`, `current`): where a page lives, as a trail. Four names at most in the row; the middle ones of a longer trail wait in a `Popover` behind three dots, and so does a name with no room for about three letters. A cut name has its full words as a tooltip. In a `ShellBar` the last name is the page's heading of level 1; it hears where it stands from `shell/in-shell-bar.ts`. Its parts are in `breadcrumbs.md`, "Composition".
```tsx
<Breadcrumbs>
  <Breadcrumb href="/projects">Projects</Breadcrumb>
  <Breadcrumb current>Quay repairs</Breadcrumb>
</Breadcrumbs>
```

### Markdown and MarkdownEditor
They are in a plug-in, `@8gn1/plugin-markdown`. How they are designed is in its own `Design.md`.

### Progress / Workload
`Progress` (`value` 0–100, or 0 to `max`) for generic progress. `Workload` (`percent`, optional `warnThreshold` default 90, optional `scale` default 1.6) is the capacity bar: fills `success` under threshold, `warning` near capacity, and `danger` above 100%. The track spans 0→`scale`×capacity with a **capacity marker**, so an over-capacity fill **spills past the marker** rather than being capped. Bar only — compose person/numbers/scale labels around it. `capacityTone(percent, warnThreshold?)` returns `"success"|"warning"|"danger"` so numbers can match the bar.
```tsx
<Workload percent={150} /> {/* overloaded — fill crosses the capacity marker */}
```

## Rules

- Components use **semantic utility classes only** — never a raw hex, never a brand hex.
- Signal state with `success`/`warning`/`danger`, never the accent.
- A table or a long list at a desk stands in a compact region: `<Density value="compact">` around it. A phone stays comfortable by itself. Forms, dialogs and pages of one record stay comfortable.
- A list opens on what needs doing; what is finished or ended comes last, or behind a filter.
- Agent assignees use the agent Avatar variant.
- Workload crossing 100% must read as overload at a glance.
- New components extend this system; apps do not hand-roll styled components.
