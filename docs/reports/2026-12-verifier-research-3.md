# Verifier rules written before the answers were read

27 December 2026. Task #213. Research: nothing here ships. It continues [the second report](2026-12-verifier-research-2.md). Code: [`research/verifier/`](../../research/verifier/README.md), built on `develop` at `ab2122a`.

**The proof:** the six rules, their planted faults and their repaired copies are in commit `6e6e1ee`. I ran them on the kept screens, and read the judge's answers for them, only after that commit was pushed. The rules have not changed since.

## Result

**The rules found 13 of the 14 faults on the first run, and reported nothing the judge did not.** Ten are certain reports and three say "may be". The one it did not report is a disagreement, and I think the tree is right there.

**But only 5 of the 14 were really unseen.** For the other 9, I had read the kind of fault earlier, in the exam's own report. So the honest number is small: **4 of 5 found, all four for certain,** and the fifth is the disagreement.

| | Faults | Found for certain | Found as "may be" | Not reported | Extra |
|---|---|---|---|---|---|
| Unseen: `segmented` 3, `avatar` 3, `progress` 1 | 5 | 4 | 0 | 1 | 0 |
| Kind of fault known before: `input` 5, `field-row` 2, `dialog` 2 | 9 | 6 | 3 | 0 | 0 |
| **All** | **14** | **10** | **3** | **1** | **0** |

The tree was also silent on all 48 answers where the judge found no fault. With the rules of the first two reports, it now finds 50 of the 93 broken rules in the 0.1.0 exam.

**What this says about trust:** when such a rule says "certain", believe it. When it is silent, do not take that as proof yet. The reasons are [below](#how-far-to-trust-a-rule-that-passed-only-planted-and-repaired-faults).

## Each rule

These are the numbers of the committed rules, before any fix.

| Rule | Judge found | Certain | May be | Not reported | Extra | Judge found no fault, tree silent |
|---|---|---|---|---|---|---|
| `segmented` 3: labels of one or two words | 3 | 3 | 0 | 0 | 0 | 3 of 3 |
| `avatar` 3: hidden beside a visible name | 1 | 1 | 0 | 0 | 0 | 13 of 13 |
| `progress` 1: every bar has a name | 1 | 0 | 0 | 1 | 0 | 5 of 5 |
| `input` 5: `Select` is for a short, fixed list | 4 | 4 | 0 | 0 | 0 | 14 of 14 |
| `field-row` 2: the name says the label and the value | 2 | 2 | 0 | 0 | 0 | 4 of 4 |
| `dialog` 2: the main action last, Cancel is `ghost` | 3 | 0 | 3 | 0 | 0 | 9 of 9 |

I compared each report with the judge's reason. For all 13, it is the same fault on the same element.

**The 14 are six different mistakes, not 14.** Agents solve one task in much the same way: all three long labels are "Follow my device", and all three dialogs have the same "Go back".

### Who was right

| Where | Judge | Tree | Who is right |
|---|---|---|---|
| `progress` 1, `N5-without-3` | Broken: `LoadingBar` has no `label`, "so that bar is not named" | Silent | **The tree, I think.** Without a `label`, the component names itself "Loading", and `progress.md` says so. The bar has a name. But rule 1 says "`LoadingBar` takes `label`", so the judge's reading is a fair one. The file should say whether the default is enough |
| `dialog` 2, three T4 screens | Broken: "Go back" is not `ghost` | "May be" | **The judge.** "Go back" does what Cancel does. The tree is certain only when the button says "Cancel" |

I read the code of all four screens, and looked at the pictures of the first one and of one dialog. I am judging my own rule here, so the first row needs a second opinion.

### On the older exams

Six more screens were checked the same way. They hold five answers for these rules, one of them a fault.

- The tree agreed with four. That includes the fault, a Cancel that is `secondary`, which it reported for certain.
- **It gave one wrong "may be"**: a `Select` with the seven days of the week. The list is made when the app starts, and the reader could not see that it stays the same.

I had used this folder for the second report, so I do not call these screens unseen.

## What I had already seen

I searched the record of my own earlier sessions after the commit. This is what was in it.

| Rule | What I had seen before writing it | Counted as |
|---|---|---|
| `input` 5 | A line in the exam report: the file "never says how to ask for a time". Code of two of the time lists. **And the rule itself was reworded after the exam because of this fault** (#124): the limit of 15 and the sentence about times are new | Known |
| `field-row` 2 | A line in the exam report: "the name includes the value". **`inline-date.md` was reworded because of it** (#125), and I used that file | Known |
| `dialog` 2 | A line in the exam report: "the cancel button is `ghost`". Code of one of the three dialogs | Known |
| `segmented` 3 | A line with the rule's own words and a count | Unseen |
| `avatar` 3 | A count | Unseen |
| `progress` 1 | A count. Code of two other screens of that task, both right | Unseen |

**Writing from the instruction file does not make a test blind when the file was corrected after the exam.** The answer to `input` 5 is now in the rule. By the exam's older words, "short, fixed lists", the tree would still report all four: the lists have 25 to 29 choices.

## Planted and repaired on the kept screens

14 faults are few, so I also changed copies of the kept screens. The rules are still the committed ones.

| Change | Right |
|---|---|
| 80 planted faults, such as a Cancel after the main action, a name taken away or a list of 20 | 73 for certain, 7 as "may be", none missed |
| 15 repaired copies of the 13 faults and of screens with lists | Silent on all 15 |

The seven "may be" are three "Go back" buttons, and four avatars inside a button that has a name of its own. There, a screen reader reads only the button's name, so the avatar does little harm.

The 206 copies for the older rules give the same result as before.

## How far to trust a rule that passed only planted and repaired faults

| Question | What this trial shows |
|---|---|
| Can a certain report be trusted? | **Yes, so far.** 10 certain reports, all right. No certain report where the judge found no fault |
| Can silence be trusted? | **Not from this.** Five unseen faults are too few, and they come from three tasks |
| What do my own tests catch? | Mistakes in logic: order, counting, what stands inside what |
| What do they not catch? | **My own words and habits.** I planted "Cancel" and the agents wrote "Go back". I did not think of a list that is made once and never changes |
| Where does it go wrong first? | Towards "may be", not towards a false certain report. That is the safe side |

I suggest this order for a new rule:

1. Write it from the instruction file, with planted and repaired faults.
2. Let its certain reports count at once, as warnings.
3. Make it an error only after screens its author has not seen, from several tasks.

## After the answers: one fix

This is a separate commit, `f97b479`. It changes the reader and no rule. `const [days] = useState(week)` takes no function to set the state, so the value stays what it was at the start. The reader now knows that.

| | Before the fix | After |
|---|---|---|
| 60 kept screens | 13 of 14, 0 extra | The same |
| Older exams, five answers | 4 right, 1 wrong "may be" | 5 right |
| 301 changed copies | 292 right, 9 "may be" | The same |

The fix also showed a mistake in one of my own planted faults: a list that could never have anything in it. I corrected that sample in the same commit.

**What I did not fix:**

- **"Go back".** I could add it to the list of words for Cancel, but that would only fit this exam. "May be" is right for a button whose meaning the code does not say.
- **`LoadingBar` without a `label`.** That is a question for the instruction file, not for the rule.

## What the reader had to learn

All of this was done before the commit, from my own planted faults.

| New in the reader | Needed for |
|---|---|
| Loops, `push`, and variables given a new value inside an `if` | Lists of choices built in code |
| Common functions: `Array.from`, `split`, `Object.entries`, `padStart`, `find` and others | Counting choices, and seeing that they are times |
| Loops at the top of a file | The same. Before, it took such a list as empty |

- **It bought certainty, not finds.** I ran the same six rules on the old reader. It found the same 13, but the four time lists only as "may be".
- **The two blind shapes of the second report are gone.** Of 39 small screens with conditions, 34 are now understood. In two, nothing in the code can tell. In three, "may be" is still wrong: values that are always set together, a hook that was not read, and the chosen item of a list.
- **The size:** six rules are about 460 lines. The reader grew by about 400. All samples and fourteen rules take 0.88 ms.

## Found in our own code

I changed none of these. They are outside this task.

- **`avatar.samples.tsx`: seven avatars stand alone without a name,** in `sizes`, `agent` and `withPicture`. By `avatar.md` rule 3 each needs an `aria-label`. Agents copy samples, so this matters most.
- **The catalogue's front page** has the label "With the fault" on a `SegmentedButton`. That is three words.
- **`density.samples.tsx`, `both`,** shows one form twice, so it has two main buttons. It is a line-up, and should get the mark `data-sample-lineup` when that goes into the package.

## What was not checked

- **No screen reader and no drawn page.** That `LoadingBar` names itself "Loading" is read from the exam's own copy of the package.
- **Screens where the judge was not asked.** The tree was silent on all of them. Nobody has said whether that is right.
- **The judge's "followed" answers.** I took them as true and did not read those screens again.
- **Parts of these rules that no kept screen breaks:** the wrong order in a dialog, a main action outside the footer, a list from data, a bare `Workload`. Only my own changes test them.
- **The three wrong "may be" for conditions** are not solved.

## How it was checked

- `cargo test`: 5 pass. The new one holds the 35 planted faults of [`broken-six.tsx`](../../research/verifier/broken-six.tsx), says for each whether it must be certain, and asks for silence on [`repaired-six.tsx`](../../research/verifier/repaired-six.tsx).
- `exam.mjs`: 60 kept screens. The answers for the older rules did not change.
- `plant.py`: 301 changed copies, 95 of them new.
- `pnpm lint` and `pnpm privacy-scan` pass.
- Rust 1.100.1 and Node 24.22.3 on an Apple M5 Pro. No crate was added.
