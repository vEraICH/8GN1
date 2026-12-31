# The verifier

Our own check of 8GN1's design rules. `pnpm verify`, at the root, runs it. **To use it, read [the page about the command](../../docs/conventions/verify.md).** This file is for whoever changes it.

It began as research for #188, #201, #213 and #221. What that found is in [the first report](../../docs/reports/2026-12-verifier-research.md), [the second](../../docs/reports/2026-12-verifier-research-2.md), [the third](../../docs/reports/2026-12-verifier-research-3.md) and [the fourth](../../docs/reports/2026-12-verifier-research-4.md). No package uses it, and it is not in the pnpm workspace.

It has two readers and one core. One reader takes screens written in TSX, the other takes pages drawn in a browser. Both build the same tree, and the same fourteen design rules run over it. Three more checks need the drawn page. `pnpm verify` uses only the first reader.

**From code:**

```sh
cargo run --release --manifest-path research/verifier/Cargo.toml
```

It needs Rust 1.98 or newer. Add `-- --bench` for counts and timings, `-- --tree` to see the trees, or `-- <paths>` to check other files. All options are at the top of `src/main.rs`.

After a change, run `cargo test` in this folder and `pnpm verify` at the root.

**From a drawn page**, at the root:

```sh
pnpm verify:drawn
```

That walks 8GN1's samples through their key frames, draws the verifier's own pages, and asks the rules and the promises of all of it. It needs `pnpm install`, Playwright's Chromium, and a release build of the verifier (`cargo build --release` in this folder; `pnpm verify` makes it too). Add `--only <name>` for one component (`dialog`) or one screen (`button/withIcon`), or `--exam <folder>` for the kept screens of an exam. All options are at the top of `drawn/draw.mjs`.

## The promises

A promise is a sentence that holds in every frame, or across a step. They are [the design's](../../docs/design/0.2.0-drawn-verifier.md) 1 to 14, asked of what the page shows: 1 to 8, which hold in one frame, in `src/promises.rs`, and 9 to 14 in `src/promises/steps.rs`. No component is named there.

### In one frame

| # | Report | Sure? | What it says | Silent on purpose |
|---|---|---|---|---|
| 1 | `comes-to-rest` | Certain when it goes on for ten seconds more; "may be" when it was only slow and then rests | The page still changes 2 seconds after a step, or in the last second of the long look | One change and then quiet; a value written again |
| 2 | `inside-the-window` | Certain; "may be" for what is under `aria-hidden` or has an empty `alt`, for a panel that would fit and peeks in from below or above, and for what a page that is held still cuts off sideways or keeps wholly below | The page scrolls sideways. Or words, a picture or a control reach past the window and cannot be scrolled to | What is wholly outside and parked there, such as a skip link or a shut drawer; what a part cuts off or scrolls; what stands still inside something that is moved; a side of a link or marked element without a fill, where neither that side nor a side that runs across to it is drawn by a line or a shadow (what is in it is asked for itself) |
| 3 | `no-text-cut` | May be | Text is cut off, ends in dots, or lies below the edge of its box; a word is broken with one letter on a line | What can be scrolled into view; text for screen readers only; a part that is shut; a break at a hyphen |
| 4 | `nothing-on-another` | May be | Words, pictures, fields or painted controls lie on each other | What is meant to lie over the page (a dialog, a menu, a bar that can be scrolled clear of); a small painted mark on a corner; a row of faces; words on a large picture; what is turned or slanted |
| 5 | `nothing-squeezed` | Certain; "may be" for a thing with neither side, and for a box that has no more than its border, lets its content spill, or shows more than half a line | A picture or a control of no size; a part that cuts off or scrolls and shows less than one line | A part that says it is shut; a box of no size that only holds what is placed by itself; an empty button that is thin, such as a mark for a slide |
| 6 | `hidden-is-gone` | Certain | The attribute `hidden` or the class `hidden` is there, and the thing is drawn | `hidden sm:block` and its like, where the other class may apply |
| 7 | `told-apart` | May be | Two things beside each other are read with the same role and name | Two links to one address; a different description; rows, items or groups that say something else |
| 8 | `easy-to-press` | May be | On `phone`, what takes the press is under 44 × 44, or a neighbour that lies over it takes too much of it | A link in a sentence; what is disabled, inert or parked outside |

### Across a step and across cameras

All are "may be": a panel, a move or a button that is missing can each be meant.

| # | Report | What it compares | What it says | Silent on purpose |
|---|---|---|---|---|
| 9 | `touches-its-opener` | `open` and `deeper`, with the frame before | A part the table or its role puts **beside** what opened it (`menu`, `listbox`, `tooltip`) lies on the opener, or stands more than 24 pixels from it | A dialog, and all the table puts over the page; a sheet or drawer against an edge of the window; a panel with room on no side of the opener; a panel that stands against a wrapper hardly higher than the opener (16 pixels), where that wrapper has a line around it or the panel is no farther from the opener than it is wide; a list against the line around its field, where that holds no other field and the field has no line of its own; one against an anchor; a tooltip that describes something else |
| 10 | `opens-inside-the-window` | the same | A part that lies over the page reaches past the window, or what holds it cuts it off, also a part that scrolls and was there before | What unfolds in the flow of the page; what a layer that came with it scrolls |
| 11 | `nothing-else-moves` | the same | Words, a picture or a control that were there before stand more than a pixel from where they were, on the page and in the window. Or the page was scrolled when something opened over it | What stands at or below new content that takes room in the flow (an unfolded part, a tab's panel, words that changed and are higher or lower for it), or below what an unfolding part or a tab took away, and moves only up or down; what is inside the opener; the page giving way to a scroll bar; a thing that only changes its size |
| 12 | `closes-as-it-was` | `closed again` and `still open`, with the frame the step was taken from | What opened is still there, a painted shade in the window too; or a thing is new, gone, elsewhere or of another size; or the page is scrolled elsewhere | A tooltip, a hover card, what the opener is described by, what is announced (`status`, `alert`, `aria-live`), a part that itself says `aria-busy`, and what is in it; the opener itself; where opening one part folded another, what folded and the room it gave back |
| 13 | `reached-at-both-widths` | the `rest` of `desk` and of `phone`, with all frames of the other | A thing to press whose words are on no thing to press in any frame of the other width. So is a choice or a link in a menu that opens at one width. Reported on the width that lacks it | A thing that opens what the other width shows at once, or what is more than half reached there (the button of a menu or drawer); a button that folds what is shown (`aria-expanded="true"` at rest); a list to choose from whose choices are all reached; what a tab brings that is a choice in such a list at the other width; what the table says a component leaves out at that width |
| 14 | `parts-stay-put` | a `scrolled` frame of the page, with the one before | A part that scrolls stands elsewhere after the page was scrolled | A part that grew and now stands at its end |

**Where a component stands** is a fact in `table.json`: `"opens": "beside"` or `"over"`, `"anchor": true` for a part a panel may stand against, `"by_pointing": true` for what shows by pointing or focus. A component's own word counts before its role: a popover is read as a dialog and stands beside its button.

**What a component leaves out at one width on purpose** is a fact in `table.json` too, under `left_out`: `"on"` the camera that lacks it, `"inside"` the tag it stands in within the component, or `"named_by"`, for a thing that stands directly in the component's own element, the option that says its name, which `seen_at` reads from the page, and `"because"`, the reason. A table with such a fact and no reason is not read. Two are written: `Pagination`'s numbers on a phone, and `ShellBar`'s fold button, known by its place, right after the menu button in a shell whose navigation is not on top, so also with an app's own words (`foldNavLabel`). That the navigation is on top is read from the frame: the table says that `Shell` writes its `nav`. The fact holds for that part of that component only. The same thing missing in an app's own markup is reported.

**One part open at a time** is read from the page: another part said that it was open (`aria-expanded`, or a `<details>` that showed its content), and says so no longer, both while this one is open and after it is closed. Then what left with it is not counted, and what stood below may come up by just the room it gave back: as far as the button that was pressed came up, where that stood below and did come up; else as much as the part holding both is less high. Its content is what its button's `aria-controls` names; else what left from nearest around its button, or right after it. What leaves the folded button itself, such as a mark that says it is open, is not counted, and is not taken for its part, unless the button is less high without it, as a branch of a tree is, which holds its own. A button that has a popup, or that opens a panel over the page such as a menu, is in no such group; a tooltip is no such panel.

**Certain** means that no intention makes it right. Where even that cannot be told, it is "may be". On a frame that did not come to rest, everything but promise 1 is "may be".

**What changes for ever says so** with its role: `timer`, `log`, `marquee`, `progressbar` (or `<progress>`). Promise 1 does not count what changes inside such a part, and the report names the parts that do change.

**A sample that breaks a promise on purpose** is marked `data-sample-lineup`. That silences promises **3, 4 and 7** for what is inside the mark, and in 8 only "stands so near": lining things up makes no control larger. It does **not** silence 1, 2, 5, 6 or 9 to 14. A door comment in the code does not reach a drawn page.

**For promise 8, room is what takes the press:** the drawn box, the label that stands against it, or an area that a stylesheet draws around either, such as the theme's `touch-area`. Where the areas lie under the row (`z-index` below 0), a control loses what its neighbour's box covers, and keeps all of its own. Empty space around a small control does not count.

### How to read a report

```
card/withMenu (rest, phone)  inside-the-window
    div > Card > p
    The text "..." reaches 40 pixels past the right of the window, ... (0.2.0-drawn-verifier.md, promise 2)
```

The first line names the sample, the frame and the camera, and the report; `(may be)` follows when it is not certain. The second names what it is in. The third says what a person meets and what to do. One thing with one fault is said once for each camera, at the first frame that shows it.

### What the promises do not see

- A value or a placeholder that is cut inside a field. A field's words are not text on the page.
- A shape drawn by a stylesheet (`::before`, `::after`), but for the area that takes a press.
- Two turned things on each other: only their boxes are known.
- A page that changes less often than about every 1.5 seconds: 3 seconds see too little of it.
- What scrolls by itself, what is painted on a canvas, and what a script writes into a field: none of it changes the tree.
- What happens only after a person types.
- 9: a panel in the row of its button and no farther from it than it is wide; a panel that stands against an anchor of something else; a panel that neither the table nor a role puts beside its button, such as a plain `div` placed over the page; a panel that was open at rest.
- 10: what opens in the flow of the page.
- 11: a thing that only changes its size; a painted box without words; what moves below the line where new content took room, also when something else moved it.
- 12: a painted box without words that moves; a shade that a transform places; what stays in a part that was busy before; what a tooltip leaves behind; a page that can no longer be scrolled; what is lost inside a part that is announced (`aria-live`); where a part of a group folded, a move by just the room it gave back, whatever caused it. Where the button that was pressed did not come up, such as one above the part or in another column, that room is how much less high the holder is, so space that the holder lost at its end in the same moment is not told from it. It is silent where a button that opens no panel, such as "Filters" in the header, folds a part of the navigation and leaves it folded: that reads as a group. It gets wrong: where the part that folded stood below the button that was pressed, and what holds the group keeps its height, such as a list that scrolls, what comes up is reported; and where the group is only as wide as its widest part, what grows narrower with it is reported. It also gets wrong a group in a card, beside a card that stretches and holds its words in the middle: it is reported although the page is right (#706).
- 13: a choice in a `listbox` or in a menu inside a menu; a thing without words; a button that only a drawer has, since it may be the one that closes it; a thing that another with the same words stands in for, such as one "Edit" of three rows; a thing that only opens by pointing; what lies deeper than the walk goes.
- 14: a part that lost its rows and stands at its new end; a part that jumps and jumps back before rest; a part that the walk did not scroll.

Two that it gets wrong:

- 10: a `popover` in the top layer with `position: absolute` is called cut, although it is not.
- 13: what stands behind "Next" of a row of slides is called missing.

## The walk

`drawn/steps.mjs` takes each sample through what [the design](../../docs/design/0.2.0-drawn-verifier.md) calls its walk. It judges nothing: it hands frames to the core.

### What a frame holds

A frame is one screen at one moment of rest, through one camera. `draw.mjs --out FILE` writes a list of screens, each with `name` (`dialog/withForm`), `page` (a whole page), `sample`, and `states`, the frames:

| Field | What it holds |
|---|---|
| `name` | The frame's name, from the table below |
| `camera` | `desk` (1280 × 800), `phone` (390 × 844), `low` (844 × 390) or `large-text` (390 × 844, the browser's text size doubled) |
| `frame` | Its kind: `rest`, `open`, `deeper`, `closed again`, `still open` or `scrolled` |
| `from` | The `name` of the frame it follows, in the same camera. `null` for `rest` |
| `window` | `width` and `height` of the window, and `x` and `y`, how far the page is scrolled |
| `nodes` | What is on the page: see below |
| `opener` | On `open` and `deeper`: the name (as a node's `name`) of what was pressed. It is a node of the frame it came `from` |
| `marked` | On `open` and `deeper`: the sample marked the opener |
| `reached` | On `open` and `deeper`: the walk had to scroll to get at the opener |
| `at` | On `scrolled`: where each thing that scrolls stands, by the part's words in the frame's name |
| `changes` | Only on a frame that did not come to rest: how often the tree changed in the 2 seconds. It can be 0, when only boxes moved |
| `changing` | On such a frame, and on a `rest` whose long look saw changes: up to three of the parts that changed, in words |
| `was` | On `open` and `deeper` where `reached`: the page as it stood after the walk scrolled to the opener and before the press. A step is compared with that |
| `most` | On `scrolled`: the farthest each thing that scrolls can be scrolled |
| `long`, `later` | Only on `rest`: the long look, see below |

The core reads `name`, `camera`, `frame`, `from`, `opener`, `window`, `changes`, `changing`, `was`, `at`, `most`, `long`, `later` and `nodes`. A rule that needs another field adds it to `State` in `src/drawn.rs`. The pages of `broken-drawn.tsx` are not walked: their frames are `loading`, `start` and `step1`, …, through `desk` and `phone`, with `name`, `camera`, `window` and `nodes` only, so promise 1 is not asked of them.

### What a node holds

`nodes` is the page from `body` down, in the order of the page, hidden things too. A node is an element or a piece of text.

| Field | On | What it holds |
|---|---|---|
| `parent` | both | Its parent's place in the list. `null` for `body`, the first node |
| `key` | both | A number for this element: see **Keys** |
| `box` | both | `[left, top, width, height]`, in pixels, **from the top left of the page, not of the window** |
| `seen` | both | A person can see it: at least 2 × 2 pixels, not `display: none`, not `visibility: hidden`, not fully see-through. For text, its element is seen too |
| `path` | both | The last four names down to it, such as `main > div > Table`. For a report |
| `tag` | element | Its HTML tag |
| `props` | element | The attributes `id`, `class`, `for`, `type`, `role`, `href`, `src`, `alt`, `title`, `value`, `placeholder`, `tabindex`, `hidden`, `inert`, `popover`, `data-state`, `aria-*` and `data-sample-*`, as written |
| `names` | element | The library's components that are this element, each with `name` and `options` |
| `name`, `of` | element | How it is known across cameras: see **Names**. Only what has a role or can be pressed |
| `scrolls` | element | Its `overflow-x` is `auto` or `scroll`, whether or not there is more to scroll to |
| `text` | text | The words, runs of spaces made one |
| `lines` | text | On how many lines it stands |
| `rects`, `broke` | text | On more than one line: each line; and a word broken so that one letter of it stands on a line |
| `over` | element | Cuts off (`c`) or scrolls (`s`) what is in it, `[sideways, up and down]` |
| `pos`, `turned` | element | Its `position`, or `moved` when a transform places it; turned or slanted |
| `framed`, `edged` | element | A line on all four sides, written only when true; the sides that a line or a shadow draws, as letters of `trbl`, written only when some are |
| `fill`, `contents`, `gone`, `clear`, `off`, `ellipsis`, `disabled` | element | Painted; `display: contents`; not drawn and not read out; fully see-through; takes no pointer; cuts with dots; disabled. Written only when true |
| `area`, `under` | element | What can be pressed: the place that takes the press, `[left, top, width, height]`; and that this area lies under what stands beside it |
| `inner` | element | A field's box without its padding and border |
| `page`, `locked` | `body` | The window without scroll bars and how far the page reaches; whether it can be scrolled

- **Is it inside the window?** Take the window's place away from the box: it starts at `left - window.x`, `top - window.y`. A thing that stays in the window while the page scrolls, such as a fixed bar, therefore has another box at another scroll.
- **`seen` says nothing about the window or about clipping.** A thing below the window, or cut off by a part around it, is still seen, and its box is where it would be drawn.
- **What a node does not say.** What a field holds or shows as its placeholder once a person typed. What stands on what, front to back. A rule that needs something more adds it to `drawn/walk.mjs`: an attribute to `KEEP`, a style beside `over`.
- **How far the page can scroll** is not in the frame. That it can, is seen by its `scrolled` frames: `the page` for down, `the page sideways`. A page whose scrolling is locked has none.
- **Not in the list:** `script`, `style`, `noscript`, `template`, the focus guards of the overlay library, text of spaces only, what a stylesheet draws with `::before` or `::after`, and the `aria-hidden` that an open dialog puts on the rest of the page.

**In the core** (`src/drawn.rs`), a node's `drawn` holds `key`, `name`, `of`, `x`, `y`, `w`, `h`, `seen`, `scrolls`, `lines` and `path`. The tree's node 0 is the screen itself and node 1 is `body`. An element with a component's name is an element of that name with `ours: true`; with two names, two nodes, one in the other, with the same `drawn`. What is inside a component that draws all of itself (`whole` in the table) is left out, and so is unseen text under `aria-hidden`.

### Names, and keys

**A key holds within one camera. A name holds across cameras.** A page may be built of other elements on a phone than on a desk, but a button "Save" is the same thing to a person at any width.

- **Keys.** The same element has the same key in all frames of one screen and camera that follow from one opener, also when the walk had to load the page again. What two openers bring never shares a key. Between two cameras a key means nothing.
- **Names.** `button "Save"`: the role, the words, and, from the second on, its number among all with the same role and words, shown or not, in the order of the page: `button "Save" #2`. They are worked out in one place, `drawn/inside.mjs`.
  - The **role** is the `role` attribute, or what the tag says (`link`, `button`, `textbox`, `checkbox`, `combobox`, `heading`, `row`, …, and `summary`). What can be pressed and has no role, such as a marked `span`, is `generic`.
  - The **words** are its `aria-label`, its label, its text, its placeholder, its value or its `alt`, at most 40 letters. Hidden text counts too, so that they are the same at any width: they are not what a screen reader reads. Capitals count, more than one space does not. What holds other things (a `table`, `list`, `dialog`, `navigation`, `row`, …) is named only by `aria-label`, `aria-labelledby`, a `caption` or a `legend`, so it is often `table ""`. An opener is always named by all of the first list.
- **A table's cell** is named by its table, its column's head and the number of its row, not by its words: `cell of table "", column "Joined", row 2`. Rows of data count from 1; a cell of the head ends in `head row`. Two columns under the same words are `column "" #2`. A cell over several rows or columns stands in each of them.
- **`of`** says how many could be taken for it: `[how many have this role and these words]`, and for a cell `[tables of its table's name, rows of data in its table, columns under its column's words]`. **A match by name is sure only where `of` is the same in both cameras.** Where one camera draws one more of a kind, the numbers after it shift, and the rule says "may be". The same counts are no proof: two tables without a name can stand in another order. So a rule that is certain about a cell also asks that both cells say the same. A cell whose table or column is called otherwise on the other camera has no match by name; its words can still be looked for, and that is "may be". `table-on-a-phone` does all of this.

### The names of the frames

| Kind (`frame`) | Name (`name`) | `from`, the frame it follows |
|---|---|---|
| `rest` | `rest` | nothing |
| `open` | `open <opener>` | `rest` |
| `closed again` | `closed again <opener>` | `open <opener>` |
| `still open` | `still open <opener>` | `open <opener>` |
| `deeper` | `deeper <opener> > <opener>` | `open <opener>` |
| `closed again`, `still open` | `closed again <opener> > <opener>` | `deeper …` |
| `scrolled` | `scrolled <base>: <part>, step <1 to 3>` | the step before it, or `<base>` |

- **`<opener>`** is the words and number of the opener's name, without the role: `"Add"`, `"Add" #2`. Where two openers would be written alike, the role is written too: `tab "Sort"`. That can differ between two cameras, so a rule that sets a step beside the same step of another camera compares `opener`, not the frame's name. An opener without words is written with its role: `"button"`.
- **`<base>`** is the name of the frame that is scrolled: `rest`, `open …` or `deeper …`.
- **`<part>`** is `the page`, the part's `aria-label` in quotes, or `part 1`, `part 2`, the innermost first. ` sideways` follows for the other way.

### A whole walk

`shell/drawerSection`, as the walk gives it:

```
desk   rest
desk   scrolled rest: the page, step 1
desk   open "Repairs"
desk   closed again "Repairs"
desk   scrolled open "Repairs": the page, step 1
phone  rest
phone  scrolled rest: the page, step 1
phone  open "Open the navigation"
phone  closed again "Open the navigation"
phone  deeper "Open the navigation" > "Repairs"
phone  closed again "Open the navigation" > "Repairs"
low    rest
low    open "Berths"
low    open "Repairs"
```

### What the walk does

- **An opener** is what has `aria-haspopup`, `aria-expanded`, `aria-controls`, the role `tab`, a `summary`, a mark `data-sample-trigger`, or the name of one of our triggers. It is pressed in its middle, or pointed at where its mark says `hover`. What is open already, or inert, is not pressed. What is disabled is said, and so is an opener that has another one inside it: only the inner one is pressed.
- **What opens by pointing** (a tooltip, a hover card, a chart's card) is walked only where a sample marks it. The rest is counted by kind in the last lines, once for each sample, with the camera that sees the most. A tooltip's trigger counts also where its tooltip is switched off, such as in a shell that is not folded. The kinds and their components are `pointed` in `table.json`.
- **The clock of the page stands still** and moves only when the walk says. The date is always the same, and a page that is loaded again starts at the same moment. What the stylesheet moves runs on the browser's own time, so the walk also waits for two drawn frames and until such a movement has ended, 2 seconds at most.
- **Rest.** A step is given 1 second of the page's time, so that a delay has passed. Then two readings 100 ms apart must be the same, the same tree and the same boxes, scrolled to the same place, **and nothing in the tree may have changed between them.** What changes inside a part that says by its role that it changes for ever is left out of both. The walk counts the changes, so a page that flips and is back at each reading is not at rest. It does not count its own writing of the components' names, nor a value that is written again and is the same. After 2 seconds without rest, the frame is taken with `changes`. Reduced motion is asked for, so what the theme stops is at rest.
- **The long look.** Once for each sample and camera, after its walk, the page is loaded anew, and from the moment of `rest` its clock runs 3 seconds in steps of 100 ms. The `rest` frame carries in `long` how often the tree changed in each step. A moment is a run of steps with changes. With changes in the last 10 steps, the clock runs 10 seconds more, and `later` carries in how many steps of the last 5 seconds something changed. Two or more, and the page never rests: certain. Fewer, and it was slow: "may be" for two moments or more, or a run of 5 steps to the end. One change and then quiet is rest.
- **Each thing is closed as a person closes it,** told by what the opener said before the press. A tab is not closed: it has no `closed again`. A `summary`, and what says `aria-expanded` with no `aria-haspopup`, is pressed again. Everything else, and what was pointed at, gets Escape.
  A combobox gets Escape also where it says no `aria-haspopup`, since its popup is a `listbox` by itself.
- **`closed again` or `still open`.** `still open` when something that the step brought can still be seen, as the same element or as one that looks the same. What shows only because the focus is back or the pointer is on the opener, such as a tooltip, was not brought by the step. A `closed again` that looks otherwise than before the step is said.
- **Closing comes at once after `open`,** before anything else is done there. What scrolls and what is deeper is then done on a page loaded anew. What is scrolled for `scrolled` is put back before the next step. Before `closed again` is read, the walk puts back only what it scrolled itself, to reach what it pressed; what the page moves stays where it is, and the frame shows it. Where the scrolling itself changed the page, such as a menu that closes, the next step starts on a page loaded anew.
- **Only what a person can do.** What lies behind a modal is not scrolled, and a page whose scrolling is locked is not scrolled.
- **`low` and `large-text` walk `rest` and `open` only,** as the design says. So promise 12 is not asked through them.
- **Large text is made as a person makes it:** the browser's own text size, 32 where it is 16 (`Page.setFontSizes`), and the theme's root follows it. The design's `large text` is written `large-text`, so that a mark in a file of pages can name it. What a page writes in pixels does not grow.
- **The last lines** name what could not be done or did not happen: `could not press`, `could not find`, `disabled, not pressed`, `not pressed, one opener is inside another`, `opened nothing`, `not at rest`, `still open`, and `looks otherwise after Escape` or `after pressing again`. The last two kinds are not faults by themselves: a toast stays, and so does a busy dialog.

`broken-walk.tsx` holds pages that try the walk, each marked with the frames it must give. Every full run checks them, and checks in each of their frames the window, the `from`, the `opener`, and that `body` starts at the page's top left (`drawn/marks.mjs`).

| File | What it is |
|---|---|
| `table.json` | Everything the verifier is told about 8GN1. No component is named in the Rust code. When a control changes height, or a component is added, change it here |
| `src/tree.rs` | The tree. It does not know where it came from |
| `src/read.rs` | Builds the tree from code |
| `src/rules.rs` | The first eight rules, each a pass over the tree |
| `src/rules/six.rs` | Six more, written before anyone's answers about them were read |
| `broken.tsx`, `broken-page.tsx` | Break each rule on purpose, and hold right code that must stay silent |
| `broken-six.tsx`, `repaired-six.tsx` | The same for the six rules: planted faults, and the same screens put right |
| `broken-shell.tsx`, `repaired-shell.tsx` | The same for the composition of a component with parts: the shell and the breadcrumbs |
| `broken-settings.tsx` | The same for a block whose name stands on its button |
| `conditions.tsx` | Pairs of things shown under conditions, each marked with whether both can be on screen |
| `verify.mjs` | `pnpm verify`: finds Rust, builds and runs |
| `known.json` | Faults that wait for their issue |
| `src/doors.rs`, `doors.tsx` | Doors and known faults, and the file that tests doors |
| `tests/broken.rs` | Checks all of these, and that the component names come only from the table: `cargo test` |
| `src/drawn.rs`, `src/rules/drawn.rs` | Builds the tree from a drawn page, and the three checks that need one |
| `drawn/draw.mjs`, `drawn/walk.mjs` | Draws pages and reads them. `walk.mjs` reads one look at a page as a tree |
| `drawn/steps.mjs`, `broken-walk.tsx` | The walk through the key frames, and the pages that try it |
| `drawn/inside.mjs` | What is put into a drawn page before its own code: the names of its elements, and the count of changes |
| `drawn/jsx-runtime.js`, `drawn/register.js` | Write each component's name on its element. The package does not do this yet |
| `drawn/index.html`, `drawn/pages.tsx`, `drawn/pages.css` | The page a sample is drawn on |
| `broken-drawn.tsx`, `drawn/marks.mjs` | Pages that break the three checks on purpose, and the comparison with their marks |
| `drawn/broken-drawn.json` | Those pages as read from a browser, so that `cargo test` needs none |
| `src/promises.rs` | Promises 1 to 8 |
| `src/promises/steps.rs` | Promises 9 to 14 |
| `broken-steps.tsx`, `drawn/broken-steps.json` | The same for promises 9 to 14 as `broken-promises.tsx` for 1 to 8. After a change to them or to the walk: `draw.mjs --only broken-steps --out`, and keep that file |
| `broken-promises.tsx`, `drawn/broken-promises.json` | For each promise, pages that break it and right pages that come close, and those pages as walked in a browser. After a change to them or to the walk: `draw.mjs --only broken-promises --out`, and keep that file |
| `proof/old-faults.json`, `tests/faults.rs` | The thirteen old faults that the drawn-page verifier is proved on, each with the commit before its repair and after it. Whoever writes its checks does not open the file |
| `drawn/compare.mjs` | Sets both readers beside the exam's judge |
| `drawn/needed.mjs` | Which written options a rule needs |
| `heights.mjs` | Measures the control heights in the table, in a browser |
| `exam.mjs` | Compares the verifier with the exam's judge, on the kept results of an exam |
| `plant.py` | Plants and repairs faults in copies of the exam's screens, and counts how often the verifier is right |
| `rules-count.tsv` | Every numbered rule in the instruction files **as they stood when the research counted them, in December 2026**, and what could check it. A record behind the research report, not kept in step: it names parts that have since left or changed |
