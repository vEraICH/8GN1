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

**From a drawn page**, on a desk and on a phone:

```sh
node research/verifier/drawn/draw.mjs
```

That draws 8GN1's samples and the verifier's own broken pages. It needs `pnpm install`, Playwright's Chromium, and a release build of the verifier, which the first command makes. Add `--exam <folder>` for the kept screens of an exam, or `--only <name>` for one screen. All options are at the top of the file.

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
| `broken-settings.tsx`, `planted-blocks/` | The same for a block whose name stands on its button, and the composition it is held to |
| `conditions.tsx` | Pairs of things shown under conditions, each marked with whether both can be on screen |
| `verify.mjs` | `pnpm verify`: finds Rust, builds and runs |
| `known.json` | Faults that wait for their issue |
| `src/doors.rs`, `doors.tsx` | Doors and known faults, and the file that tests doors |
| `tests/broken.rs` | Checks all of these, and that the component names come only from the table: `cargo test` |
| `src/drawn.rs`, `src/rules/drawn.rs` | Builds the tree from a drawn page, and the three checks that need one |
| `drawn/draw.mjs`, `drawn/walk.mjs` | Draws pages, presses what a task says, and reads them |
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
