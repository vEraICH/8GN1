# The verifier trial

Research for #188, #201, #213 and #221. It ships nothing, no package uses it, and it is not in the pnpm workspace. What it found is in [the first report](../../docs/reports/2026-12-verifier-research.md), [the second](../../docs/reports/2026-12-verifier-research-2.md), [the third](../../docs/reports/2026-12-verifier-research-3.md) and [the fourth](../../docs/reports/2026-12-verifier-research-4.md).

It has two readers and one core. One reader takes screens written in TSX, the other takes pages drawn in a browser. Both build the same tree, and the same fourteen design rules run over it. Three more checks need the drawn page.

**From code:**

```sh
cargo run --release --manifest-path research/verifier/Cargo.toml
```

That checks 8GN1's samples, the catalogue app and the three broken files. It needs Rust 1.98 or newer. Add `-- --bench` for timings, `-- --tree` to see the trees, or `-- <paths>` to check other files. All options are at the top of `src/main.rs`.

**From a drawn page**, on a desk and on a phone:

```sh
node research/verifier/drawn/draw.mjs
```

That draws 8GN1's samples and the trial's own broken pages. It needs `pnpm install`, Playwright's Chromium, and a release build of the verifier, which the first command makes. Add `--exam <folder>` for the kept screens of an exam, or `--only <name>` for one screen. All options are at the top of the file.

| File | What it is |
|---|---|
| `table.json` | Everything the verifier is told about 8GN1. No component is named in the Rust code |
| `src/tree.rs` | The tree. It does not know where it came from |
| `src/read.rs` | Builds the tree from code |
| `src/rules.rs` | The first eight rules, each a pass over the tree |
| `src/rules/six.rs` | Six more, written before anyone's answers about them were read |
| `broken.tsx`, `broken-page.tsx` | Break each rule on purpose, and hold right code that must stay silent |
| `broken-six.tsx`, `repaired-six.tsx` | The same for the six rules: planted faults, and the same screens put right |
| `conditions.tsx` | Pairs of things shown under conditions, each marked with whether both can be on screen |
| `lineups.json` | The samples this trial reads as if they carried the mark for a line-up |
| `tests/broken.rs` | Checks all of these, and that the component names come only from the table: `cargo test` |
| `src/drawn.rs`, `src/rules/drawn.rs` | Builds the tree from a drawn page, and the three checks that need one |
| `drawn/draw.mjs`, `drawn/walk.mjs` | Draws pages, presses what a task says, and reads them |
| `drawn/jsx-runtime.js`, `drawn/register.js` | Write each component's name on its element. The package does not do this yet |
| `drawn/index.html`, `drawn/pages.tsx`, `drawn/pages.css` | The page a sample is drawn on |
| `broken-drawn.tsx`, `drawn/marks.mjs` | Pages that break the three checks on purpose, and the comparison with their marks |
| `drawn/broken-drawn.json` | Those pages as read from a browser, so that `cargo test` needs none |
| `drawn/compare.mjs` | Sets both readers beside the exam's judge |
| `drawn/needed.mjs` | Which written options a rule needs |
| `heights.mjs` | Measures the control heights in the table, in a browser |
| `exam.mjs` | Compares the verifier with the exam's judge, on the kept results of an exam |
| `plant.py` | Plants and repairs faults in copies of the exam's screens, and counts how often the verifier is right |
| `rules-count.tsv` | Every numbered rule in the instruction files, and what could check it |
