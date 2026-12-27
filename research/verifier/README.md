# The verifier trial

Research for #188 and #201. It ships nothing, no package uses it, and it is not in the pnpm workspace. What it found is in [the first report](../../docs/reports/2026-12-verifier-research.md) and [the second](../../docs/reports/2026-12-verifier-research-2.md).

It reads screens written in TSX, builds a tree of what they draw, and runs eight design rules over the tree.

```sh
cargo run --release --manifest-path research/verifier/Cargo.toml
```

That checks 8GN1's samples, the catalogue app and the two broken files. It needs Rust 1.98 or newer. Add `-- --bench` for timings, `-- --tree` to see the trees, or `-- <paths>` to check other files. All options are at the top of `src/main.rs`.

| File | What it is |
|---|---|
| `table.json` | Everything the verifier is told about 8GN1. No component is named in the Rust code |
| `src/tree.rs` | The tree. It does not know where it came from |
| `src/read.rs` | Builds the tree from code |
| `src/rules.rs` | The eight rules, each a pass over the tree |
| `broken.tsx`, `broken-page.tsx` | Break each rule on purpose, and hold right code that must stay silent |
| `conditions.tsx` | Pairs of things shown under conditions, each marked with whether both can be on screen |
| `lineups.json` | The samples this trial reads as if they carried the mark for a line-up |
| `tests/broken.rs` | Checks all of these, and that the component names come only from the table: `cargo test` |
| `heights.mjs` | Measures the control heights in the table, in a browser |
| `exam.mjs` | Compares the verifier with the exam's judge, on the kept results of an exam |
| `plant.py` | Plants and repairs faults in copies of the exam's screens, and counts how often the verifier is right |
| `rules-count.tsv` | Every numbered rule in the instruction files, and what could check it |
