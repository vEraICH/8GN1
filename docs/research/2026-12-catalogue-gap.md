# The catalogue against shadcn/ui and Kumo: what is missing, and what is only ours

27 December 2026. Research by the lead agent, asked for by the owner. It ships nothing.

**Corrected the same day.** The first copy listed `ModeMark` among the parts about tracking work and said it shows who did something. That was wrong: it marks a screen as Simple or Advanced and belongs to `ScreenSettings`. What the owner decided from this research is in [decision 8](../decisions/0008-the-catalogue.md).

**Result.** 8GN1's catalogue is what one product needed, not a set anyone chose. Measured against two libraries we look up to, it has three things to fix:

1. **Nine parts are missing that an app of forms, tables and dashboards needs at once.** Seven of them are small. One, the combobox, is large.
2. **About ten of our 43 belong to one kind of product,** tracking work. A general design system would not start with them.
3. **Fifteen more are worth having later.** Four of those stand on a third party in both libraries, so for us they are plug-ins.

Nothing here is decided. It is the ground for a decision.

## How it was compared

- **shadcn/ui:** the 66 names on its components page, read on 27 December 2026. Its separate set for AI chat screens is counted apart.
- **Kumo:** the 46 component folders in its repository on 27 December 2026, version 2.22.0, and its three blocks.
- **8GN1:** the 43 names in the component index on `develop`.
- **Names only.** I did not compare what each component can do. A name can hide a large difference; the table is the clearest case.
- **"Need now" is judged twice:** by the owner's next project (forms and data tables, dashboards and charts, workflows and tickets) and by what any design system for work screens has on its first day. The nine are on both lists.
- **Size** is about behaviour, not drawing. Small: it looks and is pressed. Medium: it has a keyboard of its own or opens something. Large: it has a list, a text field, focus and a screen reader to get right together.
- **Native or plug-in** follows decision 7: a plug-in stands on a third party. I marked a part as a plug-in where both libraries stand on one.

## The three catalogues

| | Parts | Of which 8GN1 has an equal |
|---|---|---|
| 8GN1 | 43 | |
| shadcn/ui | 66 | 27 |
| Kumo | 46 | 19 |

## Need now: nine

| Part | Who has it | Kind | Size | Why |
|---|---|---|---|---|
| Radio group | both | native | small | We have checkbox and switch and no radio. Every form needs one. |
| Banner (an alert on the page) | both | native | small | Today only a toast can say something went wrong, and a toast goes away. |
| Spinner | both | native | small | We have a loading bar and a skeleton. A button that is working has nothing to show. |
| Breadcrumbs | both | native | small | Records inside records: a customer, then one of its orders. |
| Pagination | both | native | small | A table with more rows than one page. |
| Badge with general tones | both | native | small | Ours has the states of a piece of work. Theirs has neutral, success, warning, danger. The first client asked for this too (#225). |
| Combobox (a select you can type in) | both | native | large | Choosing one of hundreds: a customer, a product, a country. Ours exists only for people. Hard: a list, a text field, a keyboard and a screen reader at once. |
| Sidebar, as part of the shell | both | native | medium | Already planned for 0.2.0 as the shell component. |
| Number tile | neither, as a component | native | small | Not in either catalogue by name, but on every dashboard. The first client asked for it (#225). |

## Need later: fifteen

| Part | Who has it | Kind | Size | Note |
|---|---|---|---|---|
| Sheet (a panel from the edge) | shadcn/ui | native | medium | On a phone this is what a dialog should be. It matters to "at home on a phone", so it is first in this list. |
| Date picker with a calendar, and a date range | both | plug-in | medium | Both stand on the same calendar library. Ours uses the browser's own date field, which is good on a phone. A range for a dashboard is the real gap. |
| Data table: sorting, filters, column sizes | both | plug-in | large | Planned already, on a table library. Ours is the plain table. |
| Charts for dashboards | both | plug-in | large | Both stand on a chart library. Ours are three small charts drawn by hand. |
| Slider | both | native | medium |  |
| Command palette | both | native or plug-in | large | shadcn/ui stands on a library for it. |
| Tag input (several values in one field) | Kumo | native | medium | Comes almost free after the combobox. |
| Accordion | shadcn/ui | native | small | Several of our Collapse, where one opens and the others close. |
| Toolbar | Kumo | native | medium | The Markdown editor has one of its own; it should be this. |
| Button group, input group | both | native | small | A field with a unit or a button joined to it. |
| Context menu, menubar | both | native | medium | After the overlays have left Radix. |
| Code block | both | plug-in | small | Both stand on a highlighting library. |
| Copy text, sensitive input, keyboard key, meter, separator, link | one or both | native | small | Six small ones. Each is an hour of design and a day of care. |
| Flow (steps joined by lines) | Kumo | native or plug-in | large | Kumo drew its own. This is near your idea of a workflow canvas. |
| Layout parts: grid, surface, stack | Kumo | native | small | Was rule 9, moved later. |

## Not ours

| Part | Who has it | Why not |
|---|---|---|
| Carousel, aspect ratio, navigation menu | shadcn/ui | For marketing sites. Our clients build work screens. |
| One-time-code input, resizable panels, scroll area | shadcn/ui | Narrow needs, or the browser's own does it. |
| The AI chat set: message, bubble, attachment, trace and more | shadcn/ui | A product kind of its own, about 30 parts. If we ever want it, it is a set of its own, like the work-tracking set. |
| A drawn Select | both | We keep the browser's own. It is the best select on a phone, it costs nothing, and the combobox covers the long lists. |
| Toggle, toggle group | shadcn/ui | Our SegmentedControl and Switch cover them. |
| Their own logo | Kumo |  |

## What we have that they also have

| 8GN1 | shadcn/ui | Kumo | Note |
|---|---|---|---|
| Button | yes | yes |  |
| Input, Textarea, Checkbox, Field | yes | yes |  |
| Select | the browser's own, as ours | drawn | See "not ours". |
| Switch | yes | yes |  |
| SegmentedControl | as toggle group | no |  |
| Tabs | yes | yes |  |
| Card | yes | as surface |  |
| Table | yes, and a data table | yes | Ours is the plain one. |
| Collapse | yes | yes |  |
| Dialog | yes | yes |  |
| ConfirmDialog | as alert dialog | inside a block |  |
| Popover, Tooltip | yes | yes |  |
| HoverCard | yes | no |  |
| DropdownMenu | yes | yes |  |
| Toast | yes | yes |  |
| Progress | yes | as meter |  |
| Skeleton | yes | as loader |  |
| EmptyState | yes | yes |  |
| Avatar | yes | no |  |
| Badge | yes | yes | Ours is about work states. |
| Chart | yes | yes | Ours is three small ones. |

## What only we have

### To keep in the core

| Part | Why |
|---|---|
| Density | Nobody else has it as a component. It is part of our identity. |
| Modal | The large window for a whole record. Others stretch a dialog. |
| InlineValue, InlineDate | A value that reads as text and opens for editing. Fits "calm to look at, deep in use". |
| OptionPicker, FieldRow | Forms and details panels. |
| ScreenSettings and its three rows | One gear that holds a screen's settings. Rule 8 in a component. |
| Splash | Small, and general. |
| Markdown, MarkdownEditor | Becoming the first plug-in. |

### About tracking work

| Part | What it is for |
|---|---|
| StateIcon, PriorityIcon, TypeIcon | The stage, urgency and kind of a piece of work. |
| GitIcon | A branch, a commit, a pull request. |
| PeoplePicker | Chooses who a piece of work belongs to. |
| TimeStrip | Time recorded on a piece of work. |
| AvatarStack | General in shape, but only used for who works on something. |
| Chart | Its three charts are about progress against scope. |
| Badge's variants | Backlog, in progress, done, urgent. |

## What this means for the road map

1. **The split of the work-tracking set may belong in 0.2.0, not after 0.3.0.** 0.2.0 sets the baseline of what `@8gn1/ui` is. If the ten stay in, the baseline says "a design system for tracking work". The pattern exists since this morning: a package of its own. The cost: the first client imports from two packages when it moves to 0.2.0.
2. **The nine are a new work package for 0.2.0, or the first thing in 0.2.x.** Seven small ones are cheap now, because the recipe and the foundations are fresh. The combobox is the one that could hold a release.
3. **Zero dependency sets the price of the hard ones.** Combobox, slider, sheet and command palette are all overlays or near them. What the Mac finds about the browser's own parts (#234) decides how much each costs. So the order should be: the research, then the overlays, then these.
4. **Plug-ins are the honest answer for four of the "later" list.** A calendar, a data table, dashboard charts and a code block stand on a third party in both libraries. We should not write them ourselves, and now we have a place to put them.
5. **The sample apps will test this list.** The records app needs most of the nine. If a fresh agent building it reaches for something missing, that is the proof.

## For the owner to decide

1. Does the work-tracking set leave `@8gn1/ui` in 0.2.0, later, or not at all?
2. Do the nine go into 0.2.0, or into 0.2.x after the release?
3. Is anything in "need later" really "need now" for your next project? The sheet and the date range are my two doubts.
4. Is anything in "not ours" wrong?

## Not checked

- What each component can do, beyond its name.
- Other libraries. Two were chosen because the owner named them as what 8GN1 wants to be near.
- The sizes. They are a judgment from what the behaviour needs, not a measurement.
- Whether Kumo's and shadcn/ui's own users use every part. A part in a catalogue is not proof that it is needed.
