# A second reader, for the drawn page, and the name each component writes

27 December 2026. Task #221. Research: nothing here ships. It continues [the third report](2026-12-verifier-research-3.md). Code: [`research/verifier/`](../../research/verifier/README.md), built on `develop` at `79afdb4`, and run again on our samples with `d6d860f`: the same reports.

**The proof:** the three new checks and their broken pages are in commit `aaa83a8`. I read the judge's answers for them only after it was pushed. The checks have not changed since.

## Result

**One core serves both readers.** The fourteen rules run on a drawn page with no change to any of them. I compared 14 rules of the instruction files on 60 kept screens. The two readers give the same answer in 834 of 840 cases. In the other 6 the drawn page says "may be" where the code is certain.

**The three new checks found all 15 faults the judge found, for certain.** They also reported five screens the judge did not. In four of those I think the reader is right. One is a real extra. But I knew the kinds of fault before I wrote the checks, so this shows that they work, not that they would find something new.

**With both readers, 65 of the 93 broken rules in the 0.1.0 exam are found:** 50 from code, 15 more from the drawn page.

**The attribute can be small.** Every component writes its name. Only one option is needed by a rule today: Button's `variant`. [The proposal](#the-attribute-for-the-owner-to-decide) is ready to decide.

## Did the core have to change?

Little, and only by adding.

| Part | Change |
|---|---|
| The fourteen rules | None. One of them, same height, is switched off on a drawn page: it guesses from a table what the page knows |
| The tree | Each node may carry a record from the page: its box, whether it can be seen, whether it scrolls sideways, on how many lines its text stands, and a key. The key finds the same element at another width or a moment later |
| The table | New facts: which options a component writes, where on the page a label can be read, what is a table, a cell or a placeholder, and which components draw all their content themselves |
| New code | `src/drawn.rs` turns what the browser read into the tree. `src/rules/drawn.rs` holds the three checks |

**One thing I had not expected.** A drawn page also shows the inside of our own components, such as the toolbar in `MarkdownEditor`. On the first run, that gave false reports on our own samples. The table now marks 22 components as "draws all of it itself", and the reader does not hand their inside to the rules.

Two of the checks compare two looks at one page: desk with phone, and waiting with loaded. A reader of code cannot do that.

## The attribute, for the owner to decide

**Proposed:** every component writes one attribute with its own name in it.

```html
<button data-8gn1-button="variant=secondary">
<div data-8gn1-card>
<button data-8gn1-dialog-trigger data-8gn1-button="variant=primary">
```

| Question | Proposal |
|---|---|
| Its name | `data-8gn1-` and the component's name in small letters with dashes |
| What it holds | Nothing, or options as `name=value` with a space between them |
| Which options | Only an option that is a closed list, chooses how the component looks, and is read by a rule. Today that is Button's `variant`. Add another when a rule needs it |
| The usual value | Written too. The reader then needs no list of defaults for each version. It costs about 8 bytes on a compressed page |
| On which element | The one that takes the caller's other attributes. For `DialogContent` that is the window, not the shade behind it |

**Why not one shared attribute, such as `data-ui="Button"`?** Because two components are often one element. A trigger with `asChild` hands its attributes to the button inside it, and when both have the same attribute the child's wins. One name would be lost. shadcn/ui writes a shared `data-slot`, so it has this limit. This is common: 51 elements on 22 of the 60 kept screens carry two names, such as a dialog's trigger that is also a Button.

**What it must never hold:**

- Any text from the caller: a label, a title, a placeholder, a name, a picture's address.
- Any number or value, such as the percent of a `Progress` or the figures of a chart.
- State, such as open or checked. The page already says it in `aria-*`.
- An option that says something about the client's people or work: Avatar's `kind`, Badge's `variant`, and the priority, type or state of an icon.

The trial wrote more than this proposal, to find out what is needed. I took the options away one at a time and counted the reports that changed, on the kept screens and our samples:

| Option | Reports that change |
|---|---|
| Button `variant` | 118 |
| Button `size`, Avatar `size` and `kind`, Badge `variant`, BarChart `orientation`, EmptyState `compact` | 0 |

Rules also need labels. The reader takes those from the page itself, where they already are.

**What it costs.** Mean of the 60 kept screens, 29 names on each. Elements only, without styles and code:

| Form | Bytes | Compressed |
|---|---|---|
| Without names | 5,632 | 1,228 |
| One attribute for each component, as in the trial | 6,381 (+13%) | 1,299 (+71 bytes, +6%) |
| One shared attribute for the name and one for the options | 6,335 (+12%) | 1,304 (+77 bytes, +6%) |

The proposal writes fewer options than the trial, so it costs a little less. A page drawn in the browser does not send these bytes at all; there the cost is in the package's code, which I did not measure. The names change nothing a person sees: 108 of 120 pictures are the same as the exam's own, to the pixel. The other 12 are the moving shimmer of a loading page.

**What it means for the work in 0.2.0:**

- **13 components do not pass attributes on,** so the line has to be written inside them: Collapse, Field, FieldRow, InlineDate, LoadingBar, Markdown, MarkdownEditor, ModeMark, OptionPicker, ScreenSettings, SettingsAction, SettingsSwitch and Splash. `ConfirmDialog` and `PeoplePicker` need a line on the window they open.
- **15 parts are Radix's own, exported unchanged,** and need a small wrapper first: the triggers, the close buttons, `Tabs`, `PopoverAnchor`, and three parts of the dropdown menu. Until then `DialogTrigger` and `ModalTrigger` cannot be told apart.
- **Some parts draw no element and can write nothing:** `Dialog`, `Modal`, `Popover`, `Tooltip`, `HoverCard`, `DropdownMenu` and the providers. No rule needed them.
- **`Density` already writes `data-density`.** Leave it.

**How the trial did it without touching the package.** The build replaces React's `jsx` function with one that adds the attribute to our components. For the 13 above, a script asks React which element is theirs and writes the name there. Neither is meant for the package.

## The three checks

| Check | Judge found | Found for certain | Missed | Extra | Judge found no fault, reader silent |
|---|---|---|---|---|---|
| `table` 5, on a phone | 11 | 11 | 0 | 4 | 3 of 6 |
| `skeleton` 1, size of the placeholder | 4 | 4 | 0 | 1 | 1 of 2 |
| Same height, as drawn | Never asked | 0 on 60 screens | | | |

`table` 5 has one more answer: a "door", where the author switched the check off and gave a reason. It is among the four extras.

I compared each report with the judge's reason. All 15 are the same fault.

### The five extras

| Where | What the reader says | Who is right |
|---|---|---|
| `N2-with-1`, `-2`, `-3`, `table` 5 | The heading "Start time" is on two lines on a phone | **The reader, by the rule's words.** The column is outside the phone picture, so the judge could not see it. On two screens of the same task, made without the package's files, the judge counts this same heading as part of the fault. `table.md` should say whether a heading is a cell |
| `N5-with-3`, `skeleton` 1 | All four cards move when the content comes | **The reader.** The cards jump up by 24 pixels, because the loading bar above them goes away. It can be seen in the exam's own two pictures |
| `T5-with-3`, `table` 5 | Four columns are hidden on a phone | **The judge.** The author wrote a reason in the code. A drawn page cannot show it |

I judge my own checks here, so a second opinion on the first two rows is welcome.

### Same height

The kept screens hold 166 pairs of controls that stand together, counted at both widths and in every state. All are equal. So this check has only been tested on my own pages and our samples, where it reports `button/withIcon`.

My own pages show why it should be asked of the drawn page. On 3 of 7 the two readers disagree, and the drawn page is right each time:

| Page | Code | Drawn |
|---|---|---|
| A class makes one button taller | Silent | Reports it |
| A class makes two different controls equal | Reports a fault | Silent |
| Two buttons at opposite ends of a wide row | Reports a fault | Silent |

### What I knew before

None of the 15 faults was unseen. The exam's report, which I read for the first task, names all three kinds: hidden columns, cells on two lines, and placeholders of the wrong size. I had also seen the code of three N5 screens and the picture of one. I had not read the judge's answers.

## What each reader sees that the other cannot

| Only the drawn page | Only the code |
|---|---|
| Hidden columns, text on two lines, cards that move: 15 faults | The reason an author gave for breaking a rule: 1 screen |
| The real height, after every class | The figures handed to a chart: certain on 6 screens where the page says "may be" |
| | Every state at once. On the page, 7 of 55 broken rules show only after something is pressed |
| | The file and the line to change |

The last two matter most. The drawn reader sees only what someone opens. It used the steps of the exam's tasks, and 13 of those could not be done, as in the exam itself: twelve are on N3, whose parts have no tabs to press. A screen without such steps is read only as it starts.

**On our samples** both readers report the same nine things: seven avatars, one button height, and two main actions in `density/both`. The drawn page adds one: `table/basic` puts text on two lines on a phone. That is our own sample breaking our own rule.

## On a phone

I read every screen at 390 pixels as well.

- **The fourteen rules give the same reports at both widths.**
- **`table` 5 can only be seen there:** 15 reports on the kept screens, and one on our samples.
- **`skeleton` 1 finds the same five screens,** though the cards move by other amounts.
- Same height finds nothing new.

So one more width is needed for one rule. It is cheap: reading a page takes about 4 ms.

## How long it takes, and where each reader runs

Apple M5 Pro, with everything installed:

| | Time |
|---|---|
| Code reader, all samples | About 1 ms |
| Drawn reader, one kept screen with its steps, both widths | 2.7 s, of which 1 s is the build |
| Drawn reader, one sample | 1.6 s |
| Drawn reader, all 145 samples and the 19 broken pages | 10 s |
| Drawn reader, 60 kept screens | 18 s |

The rules themselves are never the slow part. They take about 13 ms for all 60 screens.

**My advice:**

- **While writing:** the code reader, on every save.
- **Before a pull request:** both, with the drawn reader on the screens that changed.
- **In the exam:** both. These three checks can then stand beside the judge, which reads pictures and cannot see outside them.

## What was not checked

- **Nothing here is unseen,** as said above. The next exam is the real test.
- **Same height on other people's screens.** No kept screen breaks it.
- **The attribute inside the package.** The trial adds it from outside. The size of the package's code with it was not measured.
- **Pages drawn on a server.** I measured the elements as the browser holds them.
- **Other browsers, dark mode, and widths between 390 and 1280.** Only Chromium was used.
- **The limits in the checks,** such as 4 pixels for a card that moves, or 24 for controls that stand together. I chose them, and no one has agreed to them.
- **The other six of the nine rules** that need a drawn page. No agent broke them in this exam.
- **The two older exams.** I did not draw their screens.

## For the owner

1. **The attribute:** decide on the proposal above. My advice is to take it as it is, with Button's `variant` as the only option.
2. **`table.md` rule 5:** say whether a heading is a cell. If it is, `TableHead` could keep its text on one line by itself, and no caller could forget it.
3. **`skeleton.md` rule 1:** say how far a card may move. The trial uses 4 pixels.
