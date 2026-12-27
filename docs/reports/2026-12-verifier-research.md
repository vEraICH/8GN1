# A small verifier in Rust that reads a screen as a tree

27 December 2026. Task #188. Research: nothing here ships. Code: [`research/verifier/`](../../research/verifier/README.md), run on `develop` at `20334fb`.

## Result

**It works, and it is fast.** A small tree in Rust reads all 42 sample files (142 samples) and checks three rules in 0.7 milliseconds.

- **It agrees with the exam's judge.** On the 60 screens kept from the 0.1.0 exam, the judge answered 61 questions that two of the rules also cover. The tree gave the same answer to all 61. Only four of those were faults, so this shows few false reports more than it shows a sharp eye.
- **It finds planted faults.** 102 faults were planted, one at a time, in copies of those screens. It found 93 at first and all 102 after two corrections, one to the verifier and one to the script that plants them.
- **On our own code it made three reports:** one real, two false. Both false ones are a sample that shows three sizes side by side on purpose.
- **About half of what the checker misses today is within reach.** Of the 192 numbered rules the checker does not check, a tree could check about 95. In the exam, 51 of the 93 broken rules were of that kind.
- **It cannot replace the judge alone.** 49 rules need judgment. So do "does the page do what was asked" and "is this page usable".

**Recommendation:** build 0.3.0 on this tree, with the core in Rust. Add a second reader for the drawn page, and keep a smaller judge for what is left.

Run it:

```sh
cargo run --release --manifest-path research/verifier/Cargo.toml
```

The first run also builds it, which took 26 seconds here.

## What already exists

| | What it knows about a screen | What it does not know |
|---|---|---|
| **The browser's accessibility tree** | The role, name and state of each thing, taken from the drawn page. It is made from the page's own tree, with parts that carry no meaning removed [1] [2] | Which component drew a thing, and with which options. A `Button` that is `primary` and one that is `ghost` are both "button" |
| **Linters** | Exactly what is written, as a syntax tree, with the scope of each name [3]. ESLint looks at one file at a time and has no picture of the project [4] | What a component written in the project draws. `<Quiet>` is only a name |
| **Design tools** | In Figma, each layer has a parent, children, a size and a layout direction. An instance knows its main component and the options it was given [5] [6] | The code that runs. It is a drawing beside the product |

Figma's model is closest to what we need: component, options, inside, beside. None of the three has that for a running React screen. React itself says a component cannot see what an inner component draws from its element alone [7], so a verifier has to work that out.

## How the trial works

It borrows from a compiler.

1. **Parse** each file.
2. **Link** the imports between files.
3. **Evaluate without running.** What cannot be known gets a number, and the same unknown value always gets the same number. So `htmlFor={id}` and `id={id}` match even though `id` is made when the app runs.
4. **Open up the project's own components,** as React would: `<Quiet>` is replaced by the `Button` it draws, with its options filled in. A condition becomes "one of these", and a list of unknown length becomes "repeated".
5. **Run the rules** as passes over the finished tree.

For each element the tree knows which 8GN1 component it is, its options, what it sits inside and what sits beside it. The names come from `table.json`. A test renames five families of components in both the table and the code, and gets the same reports.

**Step 4 matters.** With it switched off, one of the nine faults in `broken.tsx` and one of the four in the exam are missed.

**The parser is `oxc_parser`.** It reads TypeScript and JSX into a typed tree, is released often, and has the MIT licence. I did not try the others.

| Parser | Version | Licence | Why not |
|---|---|---|---|
| `oxc_parser` | 0.164.0 | MIT | Chosen. Its own project measures it as about three times faster than swc [8] |
| `swc_ecma_parser` | 48.1.1 | Apache-2.0 | A sound second choice |
| `tree-sitter-typescript` | 0.23.2 | MIT | Gives general nodes, not typed ones. Last release November 2024 |
| `biome_js_parser` | 0.7.3 | MIT or Apache-2.0 | Little used outside its own project |

## Speed

Apple M5 Pro, 48 GB, release build.

| What | Size | Time |
|---|---|---|
| Our samples | 42 files, 691 elements | **0.70 ms** (parse 0.10, build 0.42, check 0.18) |
| The catalogue app | 14 files, 868 elements | 0.78 ms |
| The samples, copied 100 times | 4,200 files, 192,400 lines | 80 ms, and 67 ms to read the disk |
| One very large page | 60,001 elements | 34 ms |

The first two are the middle of 200 runs, without reading the disk. The last two were timed once.

- **The large page found a mistake of mine.** The naming rule compared every control with every label and took 1.4 seconds. With an index it takes 15 ms or less. Rust does not save a slow method.
- **For scale:** today's ESLint checker takes 0.8 seconds on the same samples. That is not a fair race, because it checks more and much of that is probably starting up.
- **At today's size speed does not decide the language.** The parser our checker uses, in JavaScript, reads the samples in 15 ms once warm.

## The three rules

| Rule | Why this one | Had something to judge: samples, catalogue, exam |
|---|---|---|
| **Same height.** Controls placed together are the same height: rule 7 of 0.2.0 | Fixed by the task. Looks at what is **beside** | 9, 2, 18 lines of controls |
| **One main action** in a view: `button.md` rule 1 | Looks at a whole **region**. A `Button` is `primary` when nothing is said, so a class or an option does not show it | 11, 0, 34 views |
| **Every control has a name,** and its label points at it: `input.md` rules 1 and 2 | Looks at what is **around**, and **follows ids** | 26, 2, 78 controls and fields |

### Reports on our own code

| Place | Rule | Verdict |
|---|---|---|
| `button` sample `withIcon`, line 62 | Same height | **Real.** The icon button is 26.25 pixels tall beside buttons of 22.5. Rule 7 is meant to end this |
| `button` sample `sizes`, line 27 | Same height | **False.** The sample shows the three sizes on purpose |
| `button` sample `sizes`, line 27 | One main action | **False.** The same sample: three main buttons, to compare sizes |

The naming rule reported nothing. The catalogue app had no reports, but it is a weak test: it uses only 11 of our elements.

A sample that lines up every size is not a screen. The verifier needs a way to be told that, such as a mark on the sample.

### On the file broken on purpose

Nine faults, nine reports, each on the right line. Five pieces of correct code that look like faults stay silent, such as one main button on the page and one in the dialog over it.

### On the 60 exam screens

This was not asked for, but the results were on this Mac and are the best test there is.

| Rule | Judge says followed | Judge says broken | Tree agrees |
|---|---|---|---|
| `button` 1 | 27 | 4 | 31 of 31 |
| `input` 1 | 18 | 0 | 18 of 18 |
| `input` 2 | 12 | 0 | 12 of 12 |

All 918 of our elements written in those screens reached a tree. The same-height rule reported nothing. No judge had been asked about it, so I cannot say whether it missed any.

### Rule 7 cannot be met today

An `Input` is 32 pixels tall, and no `Button` is. So every `Input` beside a `Button` breaks the rule, and a client cannot fix it. The rule is only useful once 0.2.0 changes the heights. The heights are in the table, so nothing else has to change. With a guess at the new heights, the report on `withIcon` goes away.

**One number to check in the 0.2.0 rules:** they say an `Input` is about 30 pixels tall today and that compact, at 30, keeps today's spacing. In the browser it measures 32.

## What the tree cannot see when it reads code

Each of these was tried, except the last.

- **Two conditions that exclude each other.** `{on && <Button/>}{!on && <Button/>}` is reported as two main actions. This is a false report. `on ? … : …` is read correctly.
- **How a thing looks after restyling.** In two exam screens, buttons marked `secondary` or `ghost` are painted to look like main ones. The tree goes by the option. So did the judge.
- **Layout in a stylesheet.** Only Tailwind classes are read. A column made by a class of the project's own can be taken for a row.
- **What our own components draw inside.** `OptionPicker` has a Confirm button that the tree does not count.
- **Elements collected in a loop** with `push`. They are missed, but the verifier says so: it lists every element of ours that reached no tree.
- **A phone.** Layout is read at desk width only.
- **Data and components from elsewhere.** What a server sends, and what another package draws, are marked as holes in the tree.

## The count

The 42 instruction files hold 229 numbered rules. I read each one and put it in one class. The list is in [`rules-count.tsv`](../../research/verifier/rules-count.tsv).

| What it takes to check | Rules | Broken in the exam |
|---|---|---|
| Checked already by today's checker | 37 | 8 |
| **A tree read from code** | **95** | **51** |
| The drawn page | 9 | 15 |
| Judgment: what words mean, what matters most | 49 | 16 |
| How the app behaves, or advice with nothing to check | 39 | 3 |
| **All** | **229** | **93** |

- The task named three classes. The last one is mine: "save only in `onConfirm`" fits none of them.
- **The 95 is an estimate by one reader.** Three of them were built. A few can only be checked in part, such as `chart` 2 when the figures come from a server.
- "Broken in the exam" counts the judge's answers over all 60 screens, with and without our instructions.
- Six rules have been reworded since that exam. Their numbers are the same.
- "Use when", "Do not use when" and `rules.md` were not counted.

## The same tree from a drawn page

*Thought through, not built.*

`look/measure.mjs` already walks a drawn page and measures it. The same walk could hand over this tree, with a box and computed colours on each node. `src/tree.rs` knows nothing about code, so the rules could stay as they are.

**What is missing is the component's name.** A drawn page has a `<button>`, not a `Button` with `size="sm"`. The simplest answer is for each component to write its name and options on its element, as a `data-` attribute. That is a small change to the package, and the owner's choice. React's internal tree has the names too, but it is not a public interface.

| | From code | From the drawn page |
|---|---|---|
| Real heights, rows, a phone, restyling, our own insides | No | **Yes** |
| Closed dialogs, the other side of a condition, an empty list | **Yes** | Only if something opens them |
| Points at the line to fix | **Yes** | Only with help |
| Works before the app runs | **Yes** | No |

They complete each other. The nine rules that need the drawn page are few, but they made 15 of the 93 failures.

## How the JavaScript checker could call it

*Thought through, not built.*

| Way | For | Against |
|---|---|---|
| Run the program and read its JSON | Works today: under 10 ms for each start | A program for each system must reach the client |
| A Node add-on, with `napi-rs` | Fast. No compiler needed by the client: npm picks a ready-made package for the system [9] | One package for each system to build, test and publish |
| WebAssembly | One file for every system | Slower than native. Not measured |

ESLint asks about one file at a time, and this tree needs the whole project. So it should be a command beside ESLint, or one rule that asks once and shares the answer. It should not be many small rules.

## Which language for the core

**Rust.** The main reason is the server, not speed. The server that will offer the harness to agents is to be in Rust, and there is an official Rust kit for such servers [10]. A Rust core sits inside it directly. A TypeScript core would need Node beside it.

What it costs:

- The checker needs one of the three ways above.
- `oxc` is not at version 1, so its versions are pinned and an update may need work.
- Whoever changes a rule must read Rust. The rules are about 420 lines, the reader about 1,060.

If the server were not planned, TypeScript would be enough at today's size.

## A shape for 0.3.0

1. **One core, two readers.** The tree, the table and the rules are the core. One reader takes code and one takes the drawn page.
2. **Facts, not names.** Rules ask "is this a control, how tall is it?". The facts live beside each component and are checked against it, as the options tables are.
3. **Every report says how sure it is,** and every run says how often each rule had something to judge. Silence alone proves nothing.
4. **A rule is let in by proof:** it finds planted faults, and it is compared with the judge on kept screens.
5. **The judge stays, with less to do:** the rules that need judgment, whether the page does what was asked, and whether it is usable.

### What to try next, in this order

1. **The rules agents break most, on the kept screens:** `table` 3 (9 times), `card` 4 (7), `markdown-editor` 3 (6), `chart` 2 (6) and `card` 3 (5). That is 33 real faults to find, against four here. It is the real test of this idea.
2. **Conditions that exclude each other,** a false report that a real screen could easily cause.
3. **The drawn page,** on the samples, with the name written on each element.
4. **WebAssembly:** its size and its speed.

## Versions

- Rust 1.100.1. The parser needs 1.98 or newer. Node 24.22.3 for the scripts.
- Used directly: `oxc_allocator`, `oxc_ast`, `oxc_ast_visit`, `oxc_parser` and `oxc_span` 0.164.0 (MIT); `serde` 1.0.230 and `serde_json` 1.0.157 (MIT or Apache-2.0).
- With what those bring in: 81 crates. All are MIT, Apache-2.0, Unlicense or Unicode-3.0. The program is 2.4 MB.

## What was not checked

- **Whether the tree finds faults nobody planted,** beyond the four in the exam. The planted ones are simple.
- **The judge's own answers.** Where both agree, both could be wrong.
- **The classes in the count,** by a second reader.
- **Same-height on a real screen with a fault.** None of the 60 had one that I know of.
- Any project of real size. The large ones were made by copying.
- Any system but this Mac, and any parser but `oxc`.
- How much memory it uses. The trial does not free what it reads until it ends.
- The exact list of what a browser leaves out of its accessibility tree. I did not reach that section of the standard.
- The marked door. The verifier does not read the comments that switch a check off.

## Sources

Looked up on 27 December 2026.

1. [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/), W3C
2. [Full accessibility tree in Chrome DevTools](https://developer.chrome.com/blog/full-accessibility-tree)
3. [Custom rules](https://eslint.org/docs/latest/extend/custom-rules), ESLint
4. [Multi-file analysis](https://oxc.rs/docs/guide/usage/linter/multi-file-analysis), Oxc. This is Oxc's description of ESLint, not ESLint's own
5. [FrameNode](https://developers.figma.com/docs/plugins/api/FrameNode/), Figma
6. [InstanceNode](https://developers.figma.com/docs/plugins/api/InstanceNode/), Figma
7. [Children](https://react.dev/reference/react/Children), React
8. [Parser benchmark](https://github.com/oxc-project/bench-javascript-parser-written-in-rust), by the Oxc project itself
9. [Release native packages](https://github.com/napi-rs/website/blob/main/pages/en/docs/deep-dive/release.md), NAPI-RS
10. [Rust SDK](https://github.com/modelcontextprotocol/rust-sdk), Model Context Protocol

Versions and licences of the crates: [crates.io](https://crates.io).
