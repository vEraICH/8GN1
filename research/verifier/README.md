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

### The names of the frames

A frame is known by its screen, its camera and its name. These are all the names:

| Kind (`frame`) | Name (`name`) | `from`, the frame it follows |
|---|---|---|
| `rest` | `rest` | nothing |
| `open` | `open <opener>` | `rest` |
| `closed again` | `closed again <opener>` | `open <opener>` |
| `deeper` | `deeper <opener> > <opener>` | `open <opener>` |
| `closed again` | `closed again <opener> > <opener>` | `deeper …` |
| `scrolled` | `scrolled <base>: <part>, step <1 to 3>` | the step before it, or `<base>` |

- **`<opener>`** is its words in quotes: its `aria-label`, its label, or its text, at most 40 letters. A second one with the same words is `"Add" #2`. They are counted in the order of the page, hidden ones too, so a name is the same through every camera.
- **`<base>`** is the name of the frame that is scrolled: `rest`, `open …` or `deeper …`.
- **`<part>`** is `the page`, the part's `aria-label` in quotes, or `part 1`, `part 2`, the innermost first. ` sideways` follows for the other way.

Each frame also has `camera` (`desk` 1280 × 800, `phone` 390 × 844, `low` 844 × 390) and `nodes`, the tree. `open` and `deeper` have `opener`, `marked` when the sample marked it, and `reached` when the walk had to scroll to get at it. `scrolled` has `at`, where each thing that scrolls stands. A frame of a page that did not come to rest has `changes`, the count.

**Keys.** The same element has the same key in all frames of one screen and camera that follow from one opener, also when the walk had to load the page again. What two openers bring never shares a key. Between two cameras a key means the same thing only where the page holds the same things in the same order. `table-on-a-phone` still goes by it, so on a page that holds more or less on a phone it can miss a hidden cell.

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

- **An opener** is what has `aria-haspopup`, `aria-expanded`, `aria-controls`, the role `tab`, a `summary`, a mark `data-sample-trigger`, or the name of one of our triggers. It is pressed in its middle, or pointed at where its mark says `hover`. A tooltip and a hover card open by pointing, so their triggers are walked only where a sample marks them. What is open already is not pressed. What is disabled is said, and so is an opener that has another one inside it: only the inner one is pressed.
- **The clock of the page stands still** and moves only when the walk says. The date is always the same, and a page that is loaded again starts at the same moment. What the stylesheet moves runs on the browser's own time, so the walk also waits for two drawn frames and until such a movement has ended, 2 seconds at most.
- **Rest.** A step is given 1 second of the page's time, so that a delay has passed. Then two readings 100 ms apart must be the same: the same tree and the same boxes. After 2 seconds without that, the frame is taken with the count of changes. Reduced motion is asked for, so what the theme stops is at rest.
- **After `open` comes Escape at once,** before anything else is done there. What scrolls and what is deeper is then done on a page loaded anew. What is scrolled for `scrolled` is put back before the next step. After Escape, and before `closed again` is read, the walk puts back only what it scrolled itself, to reach what it pressed; what the page moves stays where it is, and the frame shows it. Where the scrolling itself changed the page, such as a menu that closes, the next step starts on a page loaded anew.
- **Only what a person can do.** What lies behind a modal is not scrolled, and a page whose scrolling is locked is not scrolled.
- **`low` walks `rest` and `open` only,** as the design says.
- **The last lines** name what could not be done or did not happen: `could not press`, `could not find`, `disabled, not pressed`, `not pressed, one opener is inside another`, `opened nothing`, `not at rest`, and `looks otherwise after Escape`. The last is not a fault by itself: Escape does not close a section, a tab or a toast.

### No camera for large text

The design asks for text at 200 %, made as a phone's setting makes it, or no camera. Chromium 161 has two ways in: its text-size setting and the phone's text scale (`Emulation.setEmulatedOSTextScale`, with `<meta name="text-scale">`). Neither changes anything here, because the theme writes the root's size in pixels (#597). The camera is left out, and the last lines say so.

`broken-walk.tsx` holds pages that try the walk, each marked with the frames it must give. Every full run checks them.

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
