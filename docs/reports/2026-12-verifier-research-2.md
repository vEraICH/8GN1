# The verifier against the rules agents break most

27 December 2026. Task #201. Research: nothing here ships. It continues [the first report](2026-12-verifier-research.md). Code: [`research/verifier/`](../../research/verifier/README.md), built on `develop` at `1b59d67`.

## Result

**A tree read from code finds all 33 faults, and reports nothing the judge did not.** Do not take that number alone: I wrote the rules after reading the 33 answers. So I tested them in two more ways.

- **On screens I had not seen, it was right every time, but there were few.** Eight screens from the older exams hold 10 answers to these rules, 4 of them faults. The tree agreed with all 10. I committed the rules before I opened those screens. The fixes I made later did not change these answers.
- **It goes quiet when a fault is repaired.** I made 45 repaired copies of the broken screens, and it was silent on all 45. I also planted 59 faults against these five rules. It reported 57 for certain and two as "may be".
- **Two of the five rules have only my own tests behind them.** No kept screen follows `chart` 2 or `markdown-editor` 3, so only my repaired copies show that the tree can stay quiet there.
- **Conditions that exclude each other are understood** in 23 of the shapes I tried. Three can only be answered with "may be", and in two the verifier is blind.
- **A mark for line-ups works.** The two false reports on our samples are gone, and the real one stays. It is a proposal, for the owner to decide.

With the main-button rule from the first report, a tree now finds 37 of the 93 broken rules in the 0.1.0 exam.

Run it, as before:

```sh
cargo run --release --manifest-path research/verifier/Cargo.toml
```

## The five rules

| Rule | Judge found | Found | Missed | Extra | Judge said not broken, tree silent |
|---|---|---|---|---|---|
| `table` 3: cells are given a text colour | 9 | 9 | 0 | 0 | 9 of 9 |
| `card` 4: actions go in the footer | 7 | 7 | 0 | 0 | 27 of 27 |
| `markdown-editor` 3: a visible label points at the editor | 6 | 6 | 0 | 0 | none to test |
| `chart` 2: the figures are also in text | 6 | 6 | 0 | 0 | none to test |
| `card` 3: a level 2 heading comes first | 5 | 5 | 0 | 0 | 29 of 29 |
| **All** | **33** | **33** | **0** | **0** | **65 of 65** |

**Who was right.** There was no disagreement to settle. I read the code behind the faults, and opened pictures of three screens: a chart, an editor and a table. I agree with the judge on what I read. In the chart, for example, "312 h" stands only on the bar.

**The 33 are fewer than they look.** They come from eight tasks, and agents solve one task in much the same way. All six editors have the same heading above them.

### What each rule needed

| Rule | What the tree looks at | Can code answer it? |
|---|---|---|
| `table` 3 | What is in the cell, and the class names it ends up with, also through `cn()` or another component | Yes. Which value is the main one is a matter of meaning, and is not checked |
| `card` 4 | What a button sits inside. A button in a list, a row or a menu belongs to that, not to the card | Mostly. A quiet button may be an action or a small tool, so it says "may be" |
| `card` 3 | Every heading before the title, on the whole page | Yes, when the tree is a whole page |
| `markdown-editor` 3 | The words shown just before the editor, and which ids point at it | Yes when the words are the same. With other words, it is silent |
| `chart` 2 | Where each figure comes from, and whether text on the page is made from the same figure | Yes, also when the figures arrive while the app runs. Whether the text is **near** the chart needs the drawn page |

I expected `chart` 2 to fail, since the figures are not in the code. But the tree does not need to know a figure, only that the text and the bar use the same one. It is not fooled by a total, by the last week alone, or by the names of the weeks.

### On screens I had not seen

| | Rules of this report | Main button and named controls |
|---|---|---|
| Answers by the judge | 10 | 11 |
| Of those, faults | 4 | 2 |
| Tree agrees | **10** | **11** |

It made one report on a rule the judge was not asked about: three main buttons on one page. It is right. The code sets no variant, and the default is the main one.

### When it is wrong

Each of these was tried on a small page.

| What | What it says | Should say |
|---|---|---|
| A figure is put into words by a function from another package | A certain fault | Nothing |
| The text colour is set on the row, not on the cells | A certain fault | By the rule's words, right. The cells do take the colour, so the rule could be read either way |
| The label above the editor has other words than its `aria-label` | Nothing | A fault |
| There is a line of text between the label and the editor | Nothing | A fault |
| The action in a card is a plain `<button>` | Nothing | A fault |
| The app is not started with `render()`, as in some frameworks | Nothing about headings or charts | A fault, if there is one |

**The last one matters most.** Rules that say "on the page" need to know where a page begins. Each framework needs a way to say so.

## Conditions that exclude each other

Each branch now carries what must hold for it, such as "`on` is true" or "`status` is a". Two things are never on screen together when these clash. [`conditions.tsx`](../../research/verifier/conditions.tsx) holds 34 small screens, and a test keeps them true.

- **Understood as never together (23):** `on` and `!on`, three-way choices, `a || b` and its opposite, equal or not equal, number ranges, empty or not empty lists, `switch`, an early `return`, options chosen by a condition, and all of these across components.
- **Reported when both can be shown (4),** and "may be" when the two have nothing to do with each other (2).

What it still gets wrong:

| Shape | What it says |
|---|---|
| Two values that are always set together, such as `error` and `data` | "May be". Nothing in the code beside them says so |
| `loading` and `done` from a hook that was not read | "May be", for the same reason |
| One item of a list is the chosen one, `item.id === chosen` | "May be". It cannot know that ids differ |
| A variable that is given a new value inside an `if` | Nothing. It loses the value, so it can miss a fault |
| Elements collected with `push` | Nothing, but it lists them as never reached |

**My first version was worse.** It reported three shapes of `a || b` as certain faults. The small screens found that, the exam's screens did not. The kept screens hardly use conditions like these, so no exam result changed. In the catalogue app, the tree lost copies of parts that could never be drawn.

## A mark for samples that are not screens

**Proposal: an attribute, `data-sample-lineup`, on the element that holds the line-up.** Samples already use one of this kind, `data-sample-trigger`.

```tsx
export const sizes = () => (
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
```

- **It turns off only the rules that compare things:** same height, and one main button. A control without a name is still reported.
- **It counts only in samples.** Agents copy samples into their screens. If the mark worked there, it would switch the check off without anyone noticing. A test holds this.
- **It is also there on the drawn page,** so the later reader for that can use the same mark.

I tried it without touching the package. The trial adds the mark to three `Button` samples as it reads them: `variants`, `sizes` and `disabled`. The list is in `lineups.json`. Reports on our samples go from three to one, and the one left is the real one: an icon button taller than its neighbours. Only `sizes` needs the mark today.

**What the package would need:** the attribute on those samples, and one line in `docs/conventions/samples-and-instructions.md`. It draws nothing, so I expect no screenshot to change. I did not run them.

I also considered a word in the comment above a sample, and a second export. The catalogue would print the first as text. The second breaks the convention that every export is a sample.

**A second finding:** no sample is a page. So "on the page" rules are not run on samples at all.

## What changed in the tree, and what that says about 0.3.0

| Change | Needed for |
|---|---|
| Branches carry what must hold for them | Conditions |
| A value remembers what it was made from | `chart` 2 |
| The same list gives the same item each time it is gone through | `chart` 2 |
| The tree knows whether it is a whole page | `card` 3, `chart` 2 |
| Class names are followed through `cn()` | `table` 3 |

1. **The work is in the reader, not in the rules.** Each new rule is about 40 to 75 lines. The reader grew by about 430. What it learns once, every rule can use.
2. **Opening up the project's own components is not optional.** With that off, 16 of the 33 are missed. That includes both rules that need the whole page.
3. **"Certain" and "may be" must stay apart.** Without that, a quiet button in a card or two unrelated conditions would become false reports.
4. **A rule is ready when it goes quiet on a repair,** not only when it finds a fault. I suggest three gates for each rule: planted faults, repaired faults, and screens its author has not seen.
5. **The kept exam screens are now used up** for these rules. The next exam should be run before anyone reads its answers.
6. **Speed is still no concern.** All samples and eight rules take 0.76 ms, against 0.70 ms with three.

**What I would do next:** take the remaining 14 faults of the tree's kind from the 0.1.0 exam, such as `input` 5 and `dialog` 2, and write those rules before reading the answers.

## How it was checked

- `cargo test`: 4 pass. Marked faults, the condition shapes, the line-up mark, and that no component is named in the Rust code.
- `exam.mjs`: 60 kept screens. The answers on the first report's rules did not change.
- `plant.py`: 206 changed copies, 102 of them for the rules of the first report. All came out right but the two "may be".
- `pnpm lint` and `pnpm privacy-scan` pass.
- Rust 1.100.1 and Node 24.22.3 on an Apple M5 Pro. No crate was added.

## What was not checked

- **Any other judge, or a person.** The tree is measured against one judge's answers.
- **More than four unseen faults,** and none for charts, editors or card footers.
- **All 33 screens as drawn.** I looked at three pictures and read code for the rest.
- `BurnupChart` and `DotStrip`. They have facts in the table, and no kept screen uses them.
- Whether the text with the figures is near the chart, or visible at all.
- Real projects, other frameworks and other systems.
- The screenshots and the catalogue with the mark in the samples.
