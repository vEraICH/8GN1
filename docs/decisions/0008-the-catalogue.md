# Decision 8: the catalogue is chosen, not inherited

27 December 2026. Decided by the owner, one part at a time.

## Why

8GN1's first catalogue was the 43 parts one product needed. They were carried over unchanged, with their names, because the first job was to be fully compatible with that product. That made the catalogue biased: some parts belong to one kind of product, and some general parts carry names nobody else uses.

0.2.0 sets the baseline of what `@8gn1/ui` is. So the catalogue is chosen now.

The research behind it: [the catalogue against two libraries](../research/2026-12-catalogue-gap.md) and [against fourteen](../research/2026-12-catalogue-fourteen-libraries.md).

## The rule for a name

**Use the name the world already uses when the thing is the same. Use a new name only when the thing is truly different, and then say what it is used for.**

The owner's reason: agents share most of their training. So an agent arrives knowing "Combobox" and "Badge", and finds a part by that name without being told. A name it has never seen is invisible to it, unless something says when to use it. For an agent, a name is part of the interface.

So each part that only 8GN1 had was put to one test:

1. A general idea in the first client's clothes: give it the general shape and the known name.
2. Truly its own thing: keep it, with a strong "used for".
3. A combination of general parts that each app shapes for itself: it is a block, not a component.
4. The first client's own vocabulary: it leaves.

## Removed in 0.2.0

No deprecation step. The first client stays on 0.1.x, where everything keeps working, and takes these back into its own code when it moves.

| Part | Why |
|---|---|
| StateIcon, PriorityIcon, TypeIcon, GitIcon | The first client's own vocabulary: its stages, priorities and kinds of item |
| TimeStrip | Time by agents and by people against an estimate: one product's idea |
| Chart: BurnupChart, BarChart, DotStrip | Drawn for one product. Charts come back whole, as a plug-in on a chart library |
| Badge, as it is | Its ten variants are work states and priorities. A general Badge replaces it, below |

There is no separate package for these. A set of parts with one client is that client's code. The road map item "split the core from the work-tracking set" is replaced by this decision.

## Kept under a known name

| Today | In 0.2.0 | Why |
|---|---|---|
| Modal | Dialog, at its large size | To an agent "modal" and "dialog" are one thing. Two components with those names is a trap |
| FieldRow | A layout of Field: the label beside the value | Two near-identical names with different jobs |
| InlineValue | An inline look of Button: reads as text until pointed at | The pattern is general; the name hid it |
| InlineDate | The date field, with an inline option | An agent looks for a date field |
| Splash | Part of the shell: what the app shows before the shell is ready | It belongs where an agent meets it |

The exact names of the options are proposed by the lead agent when each is built.

## Becomes a block

A block is a recipe an agent builds from components and the verifier checks ([decision 7](0007-native-and-plug-in.md)). Three ship with 0.2.0, on the site and in the package.

| Block | Was | Built from | The rule it keeps |
|---|---|---|---|
| Choose and confirm | OptionPicker | Radio group, Button | A single tap never commits a decision. A recommendation is shown without choosing for the person |
| A screen's settings | ScreenSettings, SettingsSwitch, SettingsAction, SettingsRow, ModeMark | DropdownMenu, Switch, an icon-only Button | One gear for a screen. Simple things first. A setting takes effect at once |
| Number tile | New, asked for by the first client | Card, text | Its shape is settled with the chart plug-in |

## Stays as it is

Density. PeoplePicker, as a general part for choosing people; it stands on Combobox once that exists. AvatarStack.

## Added in 0.2.0

| Part | Of 14 libraries | Note |
|---|---|---|
| Radio group | 14 | |
| Combobox | 13 | Built once, on the popover after the popover has moved off Radix. That waits for the owner's decision on the overlay research |
| Badge with tones | 10 | Neutral, success, warning, danger, accent. An optional icon, so meaning never rests on colour alone |
| Spinner | 10 | With it, a loading state on Button |
| Breadcrumbs | 10 | In the shell's top bar. Shortens on a phone |
| Pagination | 10 | Kept plain: previous, next, page numbers, the count. Nothing about sorting or rows per page |
| Link | 10 | |
| Banner | 9 | A message that stays on the page. Shares its tones with Badge |
| Number input | 8 | |
| Sidebar | 7 | As the shell, decided on 26 December |

Link and number input were chosen by one question: which parts are needed to build the sample apps.

## Left for the next release's discussion

Every other part in the fourteen-library count: 37 of them, starting with slider, text and headings as a component, and sheet. That count is the starting order.

Before the sample apps are started, one discussion is owed: the first chart plug-in.

## What the catalogue becomes

From 43 names to about 34: seven removed, nine folded or turned into blocks, ten added. Each name is either one an agent already knows or has a job nothing else does.

## The first client

It is told at the 0.2.0 release, with the full guide: what leaves, what replaces each part, and the renames. Not before.
