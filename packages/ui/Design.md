# 8GN1 design reference (`@8gn1/ui`)

A **brand-neutral structural** layer (tokens + components) that any brand reskins through
one accent variable. Product-minimal and dark-first. Feature UI is built only from these components.

This page is the repository's own reference and keeps some of the package's history. It does
not ship. What an agent reads is in the package: `src/components/rules.md` for the rules that
hold everywhere, `src/components/index.md` for the list, and one file per component.

- **Structure vs. skin:** the system owns spacing, type, component anatomy, and the
  semantic color roles. A brand owns only the accent (and logo/name). Swapping brand
  changes `--brand-accent`; nothing else moves.
- **Aesthetic:** dense flat neutrals — near-achromatic layered
  surfaces, hairline borders, whisper shadows (3–5% alpha). Inter Variable UI face;
  Space Grotesk only for the wordmark and quick-create title.
- **Density:** 15px root ⇒ `text-sm` ≈ 13px (UI text) and `text-xs` ≈ 11px (IDs,
  captions) — a dense UI type scale. 44px list rows, 24px base buttons, 4/6/8px radii.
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
| `--foreground-2` (secondary) | `#4E5355` | `#B9BDBF` |
| `--muted` (tertiary: IDs, meta) | `#676C6F` | `#8E9396` |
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

Plus elevation (`--shadow-raised`, `--shadow-overlay` utilities) and interaction tints
(`--hover`, `--active`).

**Chart colours.** The series of a chart take `--chart-1` to `--chart-6` (classes such as `bg-chart-1`, `fill-chart-1`, `stroke-chart-1`), in that order. There are six: a seventh is never made up, and the rest are grouped as "Other". A tone is never a series colour, and a series colour never says that something is good or wrong. In light, 2 to 5 are pale on white, so a chart also has its labels and its table.

Signal colors (`success/warning/danger/review`) are **separate from the accent** — never
use the accent to signal state, and never signal state with a raw hex.
`--brand-accent-contrast` (primary-button text) is **white in every theme**
(decision 2026-07-11): a brand's dark accent must be deep enough to carry white.

**Words in the brand colour use `--accent-text` (`text-accent-text`)**, such as a link's.
`--primary` is for fills, borders and marks: as small words it is under 4.5 to 1 in the dark theme.

## Components

Import from the package root: `import { Button, Card, Workload } from "@8gn1/ui";`

### Button
`variant`: `primary` | `secondary` | `outline` | `ghost` | `destructive`. `size`: `xs` | `sm` | `md` (default) | `lg`, the same four names and heights as every control: 18.75, 22.5, 30 and 37.5 pixels in compact, a sixth more in comfortable. `iconOnly` for a square button with one icon. `asChild` to render a child element. Primary text is white in every theme.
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
The frame of an app, with the navigation in a column beside the page: `Shell` + `ShellNav` (`ShellBrand`, `ShellNavGroup`, `ShellNavItem`, `ShellNavFooter`) / `ShellBar` (`ShellActions`) / `ShellMain`. Only `ShellMain` scrolls. The navigation folds to icons: whether it does is one attribute, `data-nav-folded`, and "auto" is worked out by the stylesheet at `lg`, so a page drawn on a server does not move when it wakes up. Which frame to choose, its parts and their order are in `shell.md`; the design is `docs/design/0.2.0-shell.md`.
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
`fallback` initials; `size`: `sm` (15 pixels) | `md` (18.75, default) | `lg` (26.25), a sixth more in comfortable. `kind="agent"` marks agent assignees (square + `--review` hue) distinct from humans. With `src`, the picture appears when it has loaded. Our own code.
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
`Dialog` + `DialogTrigger` / `DialogContent` / `DialogHeader` / `DialogTitle` / `DialogDescription` / `DialogFooter` / `DialogClose`. Focus-trapped, ESC to close.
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

### Markdown
`Markdown` is the one way the product draws markdown that a person or an agent wrote (descriptions, comments, agent notes, relay cards, a decision's why, the ship note). Safe by construction: **no raw HTML** (it shows as literal text), **no images** (not elements at all), links keep only `http:` / `https:` / `mailto:` / `#anchors` and open in a new tab with `rel="noopener noreferrer nofollow"`; GFM tables, task lists (read-only checkboxes), fenced code and strikethrough render; over 100 kB it is plain text with a note. Tokens only. A single newline inside a paragraph stays a visible line break. `decorateText` lets a caller dress plain text (the activity feed highlights `@mentions`) — never code or link text. Never render user text any other way (`dangerouslySetInnerHTML` is not an option).
```tsx
<Markdown>{item.description}</Markdown>
<Markdown decorateText={mentionRuns}>{comment.body}</Markdown>
```

### MarkdownEditor
`MarkdownEditor` is the one place markdown is **written**. Three modes, as tabs: **Rich** (Milkdown, the default when the text allows it), **Write** (a plain text box with a toolbar that inserts markdown around the selection and a `/` menu at the start of a line that inserts the same blocks as text) and **Preview** (`Markdown`). Controlled: `value` in, `onChange(value: string)` out; opening, switching modes, focusing and blurring never call `onChange` (a save with no change writes nothing); `onKeyDown` receives the keys the editor did not use (Ctrl+Enter to send); a paste inserts plain text only in every mode (HTML is never stored). Milkdown is a **dynamic import** (`markdown-editor.rich.tsx` is its only importer): a page that only reads markdown pays nothing; the lazy chunk is about 100 kB gzip (327 kB minified), on top of the ~70 kB gzip shell that `Markdown` already needs.
```tsx
<MarkdownEditor aria-label="Description" value={text} onChange={setText} rows={8} />
```
**The per-document safety net.** When a text is opened, the rich editor's own parse → document → serialize is run on it (`richRoundTrips`). Identical, after CRLF → LF and one trailing newline, and it opens in Rich. Anything else opens in **Write** with the line *"This text uses formatting the rich editor would change, so it opens as plain markdown."*, and the Rich tab stays off until the text is one Rich can keep (re-checked as the text is edited in Write, and again when Rich is chosen). So the rich editor never re-formats text its owner did not touch, whatever the text is.

**The editor gate (2 Nov 2026).** 74 real descriptions (in this repository: with every letter and digit replaced at random, keeping the Markdown structure) were pushed through each editor's own parse → document → serialize; allowed normalisation: CRLF → LF and one trailing newline.

| Editor | Round-trip | Why it failed | Bundle (min / gzip) |
|---|---|---|---|
| Milkdown 7.23, untuned | 72 / 74 | escapes every `[`: `[stretch, post-demo]` → `\[stretch, post-demo]` | 439 kB / 134 kB |
| **Milkdown 7.23 + two serializer settings — ships** | **74 / 74** | the bracket rule: `[` is escaped only where it can start a link, reference or definition (`[`…`]` then `(`, `[` or `:`); bullets are written `-`, a thematic break `---`, and the blank line before a list follows the document (two profiles) | lazy chunk 327 kB / 100 kB |
| Tiptap 3.32 + @tiptap/markdown | 66 / 74 | escapes `_` inside words (`build\_order`), `~` and `[+]` | 491 kB / 154 kB |
| Lexical 0.53 + @lexical/markdown | 58 / 74 | escapes `**` and `[`, writes `&#91;`, re-nests bold around links | 501 kB / 163 kB |

**What the 74 do not cover, measured (owner ruling, 2 Nov: write `-` bullets).** The 74 are prose with bold, links and code spans — no lists, tables or fences — so a second fixture set, `test/fixtures/structured-texts.json`, holds 68 texts with structure: 24 descriptions that have lists (all `-` and numbered lists), 36 sections of documentation that have tables, fences and numbered lists, and 8 generated ship notes. All with their letters and digits replaced the same way. How many open in Rich under the safety net (the rest open in Write, unchanged):

| Kind | Before `-` bullet | After `-` bullet | After profiles + `---` |
|---|---|---|---|
| the 74 prose descriptions | 74 / 74 | 74 / 74 | 74 / 74 |
| Descriptions with lists | 0 / 24 | 0 / 24 | **19 / 24** (all tight) |
| doc sections with tables | 0 / 16 | 0 / 16 | 0 / 16 |
| doc sections with code fences | 6 / 12 | 8 / 12 | **12 / 12** |
| doc sections with numbered lists | 3 / 8 | 6 / 8 | **8 / 8** |
| generated ship notes | 1 / 8 | 6 / 8 | 6 / 8 |

**Profiles (owner ruling, 2 Nov).** The document tree does not remember whether the author left a blank line between a heading or paragraph and the list under it, and both habits are common (ship notes, docs and people write *spaced*; plans, task descriptions and agent notes write *tight*). So the safety net tries each profile on the text being opened — `spaced` (Milkdown's own joins), then `tight` (no blank line before a list that follows a heading or paragraph) — and the editor is built under the first that gives the text back unchanged; a text neither keeps, such as one that mixes the two habits, opens in Write. The profile belongs to one open document: it lives in component state, is never stored (tested: no web storage, no cookie), and a new profile is a new editor. A thematic break is written `---` in both. Edits stay inside their own block: under the right profile one paragraph moves one block; under the wrong one the same edit would also re-space the lists, which is why the profile is chosen per document (tested).

**Known limit — tables (owner ruling, 2 Nov): a table always opens in Write.** Accepted for now; no custom table handler in the remark pipeline (that would be our own code to maintain). Writing a table in Write, and reading it in Preview or anywhere `Markdown` draws it, is unaffected.

What still keeps a text out of Rich: (1) **tables** — Milkdown re-pads every table (the docs write `|---|---|`); the setting that would stop it is not reachable from the stringify options; (2) characters GFM could read as something else, which Milkdown escapes: `workflow.md` (an autolink domain), `~150` (strikethrough), `/webhooks/*`; (3) a few literal backslashes (`\\d`). `*` and `+` bullet lists are the accepted trade: they open in Write. Every text that stays out of Rich opens in Write, unchanged.

The standing gate is `test/markdown-editor.roundtrip.test.ts` (it stays in CI): (A) all 74 through Milkdown's own parse → serialize, the safety net agreeing, and one paragraph edited through the live editor changing only one block; (B) the samples, listed; (C) `MarkdownEditor` itself never changes a character of the 74 or the samples, in whichever mode it opens; (D) the 68 structured texts: the table above is asserted exactly, nothing changes in any mode, and an edit moves one block. The evaluation harness is `tools/editor-gate-eval/`.

### Progress / Workload
`Progress` (`value` 0–100, or 0 to `max`) for generic progress. `Workload` (`percent`, optional `warnThreshold` default 90, optional `scale` default 1.6) is the capacity bar: fills `success` under threshold, `warning` near capacity, and `danger` above 100%. The track spans 0→`scale`×capacity with a **capacity marker**, so an over-capacity fill **spills past the marker** rather than being capped. Bar only — compose person/numbers/scale labels around it. `capacityTone(percent, warnThreshold?)` returns `"success"|"warning"|"danger"` so numbers can match the bar.
```tsx
<Workload percent={150} /> {/* overloaded — fill crosses the capacity marker */}
```

## Rules

- Components use **semantic utility classes only** — never a raw hex, never a brand hex.
- Signal state with `success`/`warning`/`danger`, never the accent.
- Agent assignees use the agent Avatar variant.
- Workload crossing 100% must read as overload at a glance.
- New components extend this system; apps do not hand-roll styled components.
