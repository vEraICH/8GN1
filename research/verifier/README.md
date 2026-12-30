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

That walks 8GN1's samples through their key frames, draws the verifier's own pages, and runs the rules on all of it. It needs `pnpm install`, Playwright's Chromium, and a release build of the verifier (`cargo build --release` in this folder; `pnpm verify` makes it too). Add `--only <name>` for one component (`dialog`) or one screen (`button/withIcon`), or `--exam <folder>` for the kept screens of an exam. All options are at the top of `drawn/draw.mjs`.

## The walk

`drawn/steps.mjs` takes each sample through what [the design](../../docs/design/0.2.0-drawn-verifier.md) calls its walk. It judges nothing: it hands frames to the core.

### What a frame holds

A frame is one screen at one moment of rest, through one camera. `draw.mjs --out FILE` writes a list of screens, each with `name` (`dialog/withForm`), `page` (a whole page), `sample`, and `states`, the frames:

| Field | What it holds |
|---|---|
| `name` | The frame's name, from the table below |
| `camera` | `desk` (1280 × 800), `phone` (390 × 844) or `low` (844 × 390) |
| `frame` | Its kind: `rest`, `open`, `deeper`, `closed again`, `still open` or `scrolled` |
| `from` | The `name` of the frame it follows, in the same camera. `null` for `rest` |
| `window` | `width` and `height` of the window, and `x` and `y`, how far the page is scrolled |
| `nodes` | What is on the page: see below |
| `opener` | On `open` and `deeper`: the name (as a node's `name`) of what was pressed. It is a node of the frame it came `from` |
| `marked` | On `open` and `deeper`: the sample marked the opener |
| `reached` | On `open` and `deeper`: the walk had to scroll to get at the opener |
| `at` | On `scrolled`: where each thing that scrolls stands, by the part's words in the frame's name |
| `changes` | Only on a frame that did not come to rest: how often the tree changed in the 2 seconds. It can be 0, when only boxes moved |

The core reads `name`, `camera` and `nodes` today. A rule that needs another field adds it to `State` in `src/drawn.rs`. The pages of `broken-drawn.tsx` are not walked: their frames are `loading`, `start` and `step1`, …, through `desk` and `phone`, with `name`, `camera`, `window` and `nodes` only.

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
| `props` | element | The attributes `id`, `class`, `for`, `type`, `role`, `href`, `alt`, `title`, `tabindex`, `aria-*` and `data-sample-*`, as written |
| `names` | element | The library's components that are this element, each with `name` and `options` |
| `name`, `of` | element | How it is known across cameras: see **Names**. Only what has a role or can be pressed |
| `scrolls` | element | Its `overflow-x` is `auto` or `scroll`, whether or not there is more to scroll to |
| `text` | text | The words, runs of spaces made one |
| `lines` | text | On how many lines it stands |

- **Is it inside the window?** Take the window's place away from the box: it starts at `left - window.x`, `top - window.y`. A thing that stays in the window while the page scrolls, such as a fixed bar, therefore has another box at another scroll.
- **`seen` says nothing about the window or about clipping.** A thing below the window, or cut off by a part around it, is still seen, and its box is where it would be drawn.
- **What a node does not say.** That it is disabled (only `aria-disabled` is kept), inert, or marked with the attribute `hidden`. That it stands still while the page scrolls. That it cuts off what is in it, or scrolls up and down: `scrolls` is about sideways only. A rule that needs one of these adds it to `drawn/walk.mjs`: an attribute to `KEEP`, a style beside `scrolls`.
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
- **Rest.** A step is given 1 second of the page's time, so that a delay has passed. Then two readings 100 ms apart must be the same, the same tree and the same boxes, scrolled to the same place, **and nothing in the tree may have changed between them.** The walk counts the changes, so a page that flips and is back at each reading is not at rest. It does not count its own writing of the components' names, nor a value that is written again and is the same. What changes less often than every 100 ms can be missed: a page that blinks every 150 ms is taken as at rest. After 2 seconds without rest, the frame is taken with `changes`. Reduced motion is asked for, so what the theme stops is at rest.
- **Each thing is closed as a person closes it,** told by what the opener said before the press. A tab is not closed: it has no `closed again`. A `summary`, and what says `aria-expanded` with no `aria-haspopup`, is pressed again. Everything else, and what was pointed at, gets Escape.
  A combobox gets Escape also where it says no `aria-haspopup`, since its popup is a `listbox` by itself.
- **`closed again` or `still open`.** `still open` when something that the step brought can still be seen, as the same element or as one that looks the same. What shows only because the focus is back or the pointer is on the opener, such as a tooltip, was not brought by the step. A `closed again` that looks otherwise than before the step is said.
- **Closing comes at once after `open`,** before anything else is done there. What scrolls and what is deeper is then done on a page loaded anew. What is scrolled for `scrolled` is put back before the next step. Before `closed again` is read, the walk puts back only what it scrolled itself, to reach what it pressed; what the page moves stays where it is, and the frame shows it. Where the scrolling itself changed the page, such as a menu that closes, the next step starts on a page loaded anew.
- **Only what a person can do.** What lies behind a modal is not scrolled, and a page whose scrolling is locked is not scrolled.
- **`low` walks `rest` and `open` only,** as the design says.
- **The last lines** name what could not be done or did not happen: `could not press`, `could not find`, `disabled, not pressed`, `not pressed, one opener is inside another`, `opened nothing`, `not at rest`, `still open`, and `looks otherwise after Escape` or `after pressing again`. The last two kinds are not faults by themselves: a toast stays, and so does a busy dialog.

### No camera for large text

The design asks for text at 200 %, made as a phone's setting makes it, or no camera. Chromium 161 has two ways in: its text-size setting and the phone's text scale (`Emulation.setEmulatedOSTextScale`, with `<meta name="text-scale">`). Neither changes anything here, because the theme writes the root's size in pixels (#597). The camera is left out, and the last lines say so.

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
| `proof/old-faults.json`, `tests/faults.rs` | The thirteen old faults that the drawn-page verifier is proved on, each with the commit before its repair and after it. Whoever writes its checks does not open the file |
| `drawn/compare.mjs` | Sets both readers beside the exam's judge |
| `drawn/needed.mjs` | Which written options a rule needs |
| `heights.mjs` | Measures the control heights in the table, in a browser |
| `exam.mjs` | Compares the verifier with the exam's judge, on the kept results of an exam |
| `plant.py` | Plants and repairs faults in copies of the exam's screens, and counts how often the verifier is right |
| `rules-count.tsv` | Every numbered rule in the instruction files **as they stood when the research counted them, in December 2026**, and what could check it. A record behind the research report, not kept in step: it names parts that have since left or changed |
