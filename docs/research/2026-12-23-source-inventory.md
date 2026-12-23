# Source inventory

Inventory note, 23 December 2026. Status: input for the scope decision, not a decision.

8GN1 starts from an existing private UI package that its first client uses today. This note lists what that package holds, as read on 23 December 2026. No code has been copied. The package is still changing, so the list will be re-checked against the tagged release that 8GN1 is extracted from.

## Size

| What | Count |
|---|---|
| Component source files | 45 |
| Other source files (tokens, theme, helpers, entry) | 5 |
| Test files | 46 |
| Lines, source and tests together | about 7,900 |
| Client files that import the package | 235 |

## Stack

- React 18 or 19 (peer dependency), TypeScript.
- Tailwind CSS v4. The theme file imports Tailwind itself and declares tokens with `@theme`.
- Radix primitives, ten packages: avatar, dialog, dropdown-menu, hover-card, popover, progress, slot, tabs, toast, tooltip.
- class-variance-authority, clsx, tailwind-merge.
- Markdown: react-markdown and remark-gfm for display, Milkdown for the editor.
- No icon dependency. Every icon is drawn inline as SVG.
- Shipped as TypeScript source. There is no build step, no published version and no visual catalogue.

## Tokens and themes

- One CSS file holds everything: colour variables, the Tailwind theme mapping, keyframes, a reduced-motion reset and base `html`/`body` rules.
- Three themes: light (default), dark, and "tower" for wall displays. Dark and tower are switched with a `data-theme` attribute.
- One brand accent variable. The client's brand layer overrides it; everything else is neutral.
- Root font size is 15px, set on `html`. Small text lands near 13px and 11px.
- Radii 4, 6 and 8px. Spacing scale 0, 4, 8, 12, 16, 24, 32, 48, 64.
- Fonts are named (Inter Variable for UI, Space Grotesk for display) but not bundled. The client loads them.
- A small TypeScript file mirrors the motion durations and easing curves as numbers, for libraries that cannot read CSS variables. A test keeps the two in step.

## Components

"Uses" counts how many times client code imports the main export today. It shows what the first client depends on most.

### General core

| Component | Built on | Uses |
|---|---|---|
| Button | Radix Slot | 65 |
| Tooltip, Hint | Radix Tooltip | 56 (provider), 23 (Hint) |
| Toast, Toaster, `useToast` | Radix Toast | 38 |
| Input, Textarea, Select, Checkbox, Field | native elements | 26 |
| Dialog | Radix Dialog | 25 |
| Skeleton | own | 13 |
| Markdown | react-markdown | 13 |
| EmptyState | own | 12 |
| Avatar | Radix Avatar | 12 |
| ConfirmDialog | Dialog | 10 |
| Badge | own | 10 |
| MarkdownEditor (with its logic, rich and URL helpers) | Milkdown, loaded on demand | 9 |
| Popover | Radix Popover | 6 |
| Collapse | own | 6 |
| HoverCard | Radix Hover Card | 5 |
| DropdownMenu | Radix Dropdown Menu | 5 |
| Card | own | 5 |
| Table | native table | 3 |
| Switch | own | 2 |
| OptionPicker | own | 2 |
| Tabs | Radix Tabs | 1 |
| Modal | Radix Dialog | 1 |
| SegmentedControl | own | 1 |
| Progress, LoadingBar | Radix Progress | 1 |
| Splash | own | 1 |
| AvatarStack, `initials` | own | 1 (stack), 11 (`initials`) |
| BarChart, DotStrip | own SVG | 2, 1 |
| Helpers: `cn`, `usePhone`, `prefersReducedMotion` | clsx, tailwind-merge | 47, 1, 1 |

### Settings and inline-edit set (new, still changing)

ScreenSettings, SettingsSwitch, SettingsAction, FieldRow, InlineValue, InlineDate. Each has one use or none so far. They are general in purpose but their shape is not settled.

### Parts that carry a work tracker's ideas

| Component | What it assumes | Uses |
|---|---|---|
| StateIcon | Five workflow categories: backlog, unstarted, started, completed, cancelled | 7 |
| PriorityIcon | Five priorities: urgent, high, medium, low, none | 3 |
| TypeIcon | A fixed set of work item types | 2 |
| GitIcon | Branch, commit, pull request, merge | 3 |
| PeoplePicker | People grouped for assigning work | 1 |
| TimeStrip | Segments of logged or planned time | 1 |
| Workload, `capacityTone` (inside the Progress file) | Capacity against load | 1 |
| BurnupChart (inside the chart file) | Scope and done over time | 1 |
| ModeMark | A two-mode product concept | 1 |

## What this means for the design

1. **Most of the weight is general.** The ten most-used exports are all general core.
2. **The tracker set is small and thinly used**, but two of its parts sit inside general files (Workload in Progress, BurnupChart in the chart file). Splitting core from a work-tracking set means splitting those files.
3. **The theme file has global side effects.** It imports Tailwind, sets the root font size and styles `body`. That is fine inside one product and needs a deliberate design for a public package.
4. **The Markdown editor is the one heavy dependency.** It is already loaded on demand. It is a candidate for its own entry point or package so clients that do not need it do not install Milkdown.
5. **Clients must run Tailwind v4** to use the package as it stands. Whether 8GN1 also ships compiled CSS is an open design question.
6. **Inline icons need a notice.** Several icons are lucide drawings copied inline. Lucide is under the ISC licence, with a named subset derived from Feather under MIT; both ask that the copyright and permission notice travel with copies.

## Gaps

- Counts come from one branch on one day. Seven parts were still changing.
- "Uses" counts named imports of the main export only.
- Accessibility, visual regression and bundle size were not measured.
