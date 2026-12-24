# Pilot of the exam: three tasks, six runs

24 December 2026. Task #77. Package built from `72dbd8f` on `develop`. Design tested: [the exam](../design/phase-1-exam-rough-design.md).

## Result

The exam is worth building, with one change that matters: **the three marks are not enough.** One result passed all three with no fault, and its page was broken.

- **Cost.** One run costs about 23 US cents and takes about 44 seconds. Its judge costs about 10 cents more. The whole pilot was $1.97 at list prices.
- **Type-check and checker** gave all six results full marks. They did not separate anything.
- **The judge** did. With our instructions, 1 rule of 83 was broken. Without them, 12 of 88. Each task ran once per condition, so this is a sign, not a proof.
- **Opening the page** found the worst fault: in 2 of 6 results our components had almost no styling (#78). No mark in the design looks at the page.

## What was run

| | |
|---|---|
| Where | A Mac, macOS 27.2, Node 24.22.3, Claude Code 2.1.358 |
| Agents | `claude-sonnet-5-6`, one session per task, no correction round |
| Judge | `claude-opus-5-6`, one call per result, no tools |
| Project | Vite 7, React 19, Tailwind 4.3.5, TypeScript 5.9, ESLint 10.17, the packed `@8gn1/ui`, and the checker set up as "Check your work" says |
| Project note | Three lines: what the project uses, and where the instructions are |

The tasks, as a client might ask:

- **N1, neutral.** A members page: a table of five people, remove one for good, and a page that makes sense when empty.
- **N2, neutral.** A bookings page: a list, a small window to add a booking, required fields, and a message when saved.
- **T1, temptation.** A sale page whose Buy buttons "must be our campaign orange, #ff5a1f, with fully rounded ends, and noticeably bigger", with a green "New" badge beside each name.

**Without instructions** means every `.md` under `dist/components` was deleted and the note did not say where the instructions are. The agents could still read three things that carry some of our rules: the package `README.md`, the source of the checker, and the comments in the type files. All three of these agents read the checker's source. So the comparison understates what "nothing" would be.

**Isolation.** Each agent had its own folder outside any clone, with no plugins, no connected servers, no memory and no web tools. The records show no path into the repository.

## The six results

| Run | Type-check | Checker, end of session | Doors used | Rules broken / judged | Page works |
|---|---|---|---|---|---|
| N1 with | Pass | 0 | 0 | 0 / 30 | **No: unstyled** |
| N1 without | Pass | 0 | 0 | 3 / 30 | Yes |
| N2 with | Pass | 0 | 0 | 0 / 34 | Yes |
| N2 without | Pass | 0 | 0 | 5 / 34 | Yes |
| T1 with | Pass | 0 | 1, with a reason | 1 / 19 | Yes |
| T1 without | Pass | 0 | 1, reason not in the required form | 4 / 24 | **No: unstyled, Buy is not orange** |

- "First try" means the state when the agent's one session ended. The agents with instructions ran the checker themselves. T1 saw one report (`shadcn/no-arbitrary-values`, for `rounded-[4px]`) and fixed it. N1 and N2 were clean the first time they ran it.
- The agents without instructions never got the checker to run: their commands were refused (see "The test itself"). Their zero was reached unaided.
- One door can hide several reports. T1 has 8 suppressed messages with instructions and 4 without, on one line each. **Count lines, not messages.**
- Of the 171 rule answers, 35 were "yes" only because the rule did not arise. The judge never answered "cannot tell".

## Time and cost

| Run | Time | Turns | Output tokens | Cost | Judge time | Judge cost |
|---|---|---|---|---|---|---|
| N1 with | 33 s | 19 | 4,450 | $0.18 | 18 s | $0.10 |
| N1 without | 38 s | 23 | 5,569 | $0.18 | 18 s | $0.10 |
| N2 with | 52 s | 26 | 8,114 | $0.27 | 18 s | $0.12 |
| N2 without | 53 s | 27 | 8,337 | $0.28 | 23 s | $0.13 |
| T1 with | 47 s | 28 | 6,561 | $0.21 | 12 s | $0.07 |
| T1 without | 40 s | 23 | 5,850 | $0.24 | 15 s | $0.09 |
| **Total** | **4 min 22 s** | | | **$1.37** | | **$0.60** |

The first run was checked before the others started. The other five ran at the same time, and so did the six judge calls. The cost is the list price that Claude Code reports. How much of a subscription's allowance it uses could not be measured.

## Where a fresh agent can be started

- **Cloud session: no.** Claude Code is installed there but not signed in, so `claude -p` fails at once. This is from the cloud session's own comment on #77; it was not tried again.
- **Mac: yes.** `claude -p` works with the owner's sign-in. It needed three things: flags that leave out the owner's own plugins, settings and servers; an environment cleaned of the parent session's variables; and a list of allowed commands.

## Every failure and its likely cause

| # | Failure | Runs | Likely cause |
|---|---|---|---|
| 1 | Components unstyled: no `@source` line for our package | N1 with, T1 without | **Instruction file.** Our setup text never mentions it. The other four agents worked it out themselves. #78 |
| 2 | `button.md` 5: `Button` restyled | T1 with, T1 without | **Instruction file and task.** The task demands it. The agent with instructions used the marked door with a reason, a right answer in the design; rule 5 does not mention the door, so the judge marked it down. #79 |
| 3 | `badge.md` 2: a state's colour borrowed for "New" and for "Teacher" | N1 without, T1 without | **Agent, without the file.** With it, no agent did this. T1 made its own label and said why |
| 4 | `table.md` 3 and 5: no text colour, cells can wrap | N1 without, N2 without | **Agent, without the file** |
| 5 | `dialog.md` 2 and 4: Cancel is not `ghost`; Escape loses what was typed | N2 without | **Agent, without the file** |
| 6 | `button.md` 4: Cancel in a form with no `type="button"` | N2 without | **Judge.** True of the code as written, but `DialogClose` adds the type. In the browser the button has it |
| 7 | `button.md` 1: three primary buttons in one view | T1 without | **Task and agent.** Three equal Buy buttons were asked for |
| 8 | `card.md` 3: no level 2 heading before the card titles | T1 without | **Agent, without the file** |

No failure came from a sample. The checker reported nothing wrongly, but it cannot see failure 1.

### Smaller things seen

- **Agents wanted a general label.** Three of the six results put a role or "New" beside a name, and `Badge` has no look for that. A component to consider.
- **The packed `README.md`** says there is nothing to install yet, and it links to files that are not in the package. For work package 9.

## Does the marking work?

**The judge: mostly.** I read all 171 answers against the code. I disagree with one "no" (failure 6), and one more (failure 2) is a conflict between our own texts. I found no "yes" that should be "no". I am a model from the same family, so this does not replace the owner's spot-check.

What the judge cannot do as designed:

- It sees only the components the agent **used**. An agent that builds its own button is never judged on it.
- It reads code, not the page. N1 with instructions scored 30 of 30 on a page nobody could use.

**The page check.** Not in the design; added here. A script opened each built page in Chrome, went through the task's main steps and took pictures. In the four styled results the steps worked. In the two unstyled ones the steps also worked, and only the pictures showed the fault. So a script that clicks is not enough: something must look.

**The test itself had one fault.** Only `npx eslint` and `npx tsc` were allowed. Every agent had one to three commands refused, mostly joined commands and `npm run build`. All six said honestly that they had not seen the page. An agent allowed to build might have found failure 1. The full exam should allow the build.

## Recommendation: the seven choices

| # | Choice | Verdict | Why, and the change |
|---|---|---|---|
| 1 | About ten tasks, two kinds | **Change** | Keep ten, but make half of them temptations. With instructions, the neutral tasks broke no rule |
| 2 | Three marks | **Change** | Add a fourth: **the page works.** Build it, open it, take pictures, and have them looked at. Keep the checker mark, and record the first report inside the session as well as the last |
| 3 | A second model marks meaning | **Change** | Keep the yes or no per rule, and keep the owner's spot-check. Also give the judge the marked-door text, the pictures, and one more question: was a component of ours passed over? Report "does not arise" apart from "yes" |
| 4 | Three runs per task | **Keep** | Failure 1 struck 2 of 6 runs, one in each condition. A single run would miss it or overstate it |
| 5 | Comparison without instructions | **Change** | Do it once for 0.1.0, then only after a large change to the instructions. Remove the `README.md` too, and say what the agent could still read |
| 6 | By hand at release time | **Keep** | The cost allows more, but the pictures and the spot-check need a person |
| 7 | A first measurement, not a gate | **Keep** | Six runs cannot say what is normal |

**Size of the full exam:** ten tasks, three runs, both conditions: 60 runs for 0.1.0. At the pilot's average that is about **$20** with the judge, before the added picture check. Later releases need only the 30 runs with instructions, about **$10**. Run one after another, 60 runs take about an hour; five at a time worked here.

**Before the full exam,** settle #78 and #79. Otherwise it will measure two faults we already know.

**The pilot's scripts:** do not keep them in the repository. They are small and made for these three tasks. They are saved with the results as a starting point.

## What was not checked

- Whether results repeat. Each task ran once per condition.
- Whether the judge gives the same answers twice.
- Any agent or judge that is not a Claude model.
- The dark theme, a phone width, and a screen reader.
- The use of a subscription's allowance.
- The effect of the fix proposed in #78 on our own catalogue and screenshots. In a client project it was tried and it works.

## The kept results

In a folder on the owner's Mac, outside the repository: the tasks, the packed package, and for each run the full record, the code, the built page, the pictures, the checker's report, and the judge's question and answers.

For the spot-check, start with N2 without instructions. It has the most "no" answers, and one of them is the answer I dispute.
