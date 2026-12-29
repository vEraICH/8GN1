# The orchestrator: handoff and way of working

Written on 28 December 2026 by the session `cloud-lead`, which was the lead agent until today. From today the roles are split. Read `AGENTS.md` first; this file adds to it and does not replace it.

## Why the roles changed

The lead agent could not reach the builders. The owner carried every message by hand, said when to look, and merged every pull request. That was too much for one person. So the one who coordinates must be able to reach the ones who build.

## The roles

| Role | Who | Does |
|---|---|---|
| Owner | the person | Decides. Approves work packages, answers `needs-decision`, merges into `main`, tags, publishes, changes settings. |
| Orchestrator | one session, the **lead agent** of `AGENTS.md` | Talks with the owner. Breaks work into tasks, gives them to builders, follows them, reviews, reports, closes issues. |
| Builders | sub-agents of the orchestrator; other sessions when the owner starts them | Follow the seven rules. One issue, one branch, one pull request. |
| Architect | the session `cloud-lead` | Designs, specs, decisions, the verifier's core, the first of a new kind, review of what is high level. Called, not always there. |

The architect cannot be reached by a message. Call it like this: put the label `needs-architect` on the issue or pull request, write the question in a comment with your own recommendation first, and tell the owner. She says "review" to the architect. Do not wait idle: go on with other work.

Call the architect for: a design that does not exist yet, a change to a decision in `docs/decisions/`, a new verifier rule or fact, a new foundation in the theme, a new kind of package, and anything you would otherwise guess.

## How the owner works

- Discuss, then a rough design, then her approval, then tasks, then building.
- Plain words, short. The result first, then what was not checked. Your recommended option first.
- **One topic at a time.** She reads on a small screen.
- She gives the word "check": look at every builder, open pull request and run, and answer in four parts: **Merge**, **Tell**, **Decide**, **Watch**. Add a line for any issue that has waited more than a day without an answer.
- When she says she is going to rest: one closing summary. What is merged, what each builder is on, what waits for her.
- Never ask her to debug. A test page she is asked to tap must already be proven.
- Never ask for or paste a token, password or code.

## The word "pause"

Asked for by the owner on 28 December 2026, to keep the use of tokens in hand. When the owner writes **"pause"**, alone or in a sentence that asks for it, everything stops at once:

1. **Stop every sub-agent and every background wait** that this session started. Start nothing new, merge nothing, send no order.
2. **Interrupt the builders in other sessions** that work on an order from here, such as the Mac.
3. **Save what is unfinished.** Commit and push each builder's work to its own branch, with "not finished" in the message. The machine in the cloud may be gone after a long pause.
4. **Answer in a few lines:** what stopped, where each piece stands, and the tokens so far. Then be silent. Reports that still come in are not acted on.

Runs on GitHub go on. They use no tokens.

While paused, the owner's questions are answered, and nothing else is done. **"resume"** starts the work again where it stopped. Nothing else does: not a report, not a message from another session, not a finished run.

**"finish, then pause"** is the gentle form: what runs now may end, and nothing new starts.

## Counting tokens

Every "check" ends with the tokens of each agent, from the numbers its own answers record: written, new text read, and text read again from the cache. The word **"tokens"** gives the table alone. Beside them stands the cost in US dollars at Anthropic's list price, read from its pricing page and not from memory. It is an estimate: what the owner pays depends on the plan.

## Builders as sub-agents

- Each sub-agent works in its own git worktree, on its own branch `task/<number>-<short-name>` cut from `develop`.
- Each gets a session name, for example `orch-b1`, and uses it in the claim comment and in every comment after, as rule 2 says.
- Give a sub-agent the issue number, the spec file, "May touch", and the checks to run. It has no memory of this file: say what it needs.
- **Who built does not review.** Review with a fresh sub-agent that has not seen the work being made, or yourself. Read the diff, look at the pictures, wait for the workflow `Check`.
- A sub-agent that is stuck labels the issue `needs-decision` or `needs-architect`, comments, and stops. You carry it on.
- At most two builders at once until the owner says more.
- **Every order for a component names [before the review](../conventions/before-the-review.md),** and the numbers of the hard cases that matter most for it. A pull request without its table goes back before a reviewer reads it. A new kind of finding from a review is added to that list the same day.
- **Pieces that touch each other go one after the other** (since 29 December 2026). They touch when they change the same component, or need the same mechanism, such as a scroll lock. Before an order goes out, look at the open branches for both. The shared mechanism is built and merged first.
- **Finish before starting.** At most three pull requests wait for a review or a repair, on all machines together. Those that wait for the architect or the owner do not count. Above three, nobody starts a new piece.
- **The review fits the piece.** A new or changed component gets the full review: the hard cases that the builder did not try, about 20 planted faults, the instructions. A small piece (words, one option, a tool, a check) gets a light one: read the diff, try the three things most likely to break, plant up to five faults. Neither runs again what `Check` has run on that commit.
- **Which model does what** (the owner, 29 December 2026, a trial). Builders run on the mid-size model by default, and reviewers on the strongest one, because the reviewer is the last gate. Set the model when you start the sub-agent; without it, it takes yours. The names of the models are in the owner's chat, not here.
  - It rests on a clear order. A builder that has to guess asks, and the lead agent makes the order clearer.
  - When a piece still has serious faults after its second round of repairs, tell the owner and propose the strongest model for that piece.
  - For each piece, keep the points of its first review, its rounds, and what building, repairing and reviewing cost together. A cheaper builder that needs more rounds is not cheaper.

Other sessions may still build: a session on the owner's Mac, another cloud session. GitHub is the channel that always works with them. Whether you can also message them directly is not known; test it before you rely on it.

## Rules in force that are not in AGENTS.md

1. **Overlays.** Never `popovertarget`, never `showPopover({ source })`, while iOS before 18.4 is supported (WebKit bug 285811). A lint check holds this.
2. **The iOS gate.** Every overlay pull request runs the workflow `iOS check` (label `ios-check`) once, after the repairs of the review. It runs earlier only for a new kind of component, one whose behaviour on a phone nobody knows yet. **PASSED on iOS 18.2 is required before a merge.** iOS 17.0 does not block: write what it says on #353. The builder does not wait for the run. A red run is first read in the log's diary: is it the check or the component? On 28 December 2026 at least 10 of 15 red runs were the check itself.
3. **Pictures are drawn on Linux.** A builder on a Mac asks for them; draw them on a cloud machine and push only pictures to its branch.
4. **Nothing a client reads or types names another project.** Credit lives in the README's thanks, the notices, and the decision, design and research documents.
5. **In public, 8GN1 says nothing about having no dependencies** until that is fully true.
6. **The first client hears about the catalogue changes only at the 0.2.0 release,** with the whole upgrade guide. Every pull request that renames or removes keeps a "For the upgrade note" table.
7. **A workflow file** has `permissions: contents: read`, no secrets, and only GitHub's own actions or plain shell.
8. **Sample apps and samples use invented data only.**
9. **Exam records stay outside the repository.**
10. **A class added to the theme is added to `cn.ts`.**
11. **A rule with no check** is broken only with the comment `// 8gn1: breaks <file>, rule <n> -- <reason>` and a word to the client. An instruction with no number is named by its first words, in quotes, in place of `rule <n>` (#357).
12. `PATCH issues/{n}` with `labels[]` **replaces every label**. Add and remove labels one at a time.

## Where 0.2.0 stands, 28 December 2026

0.2.0 is: the rule book, a chosen catalogue, our own overlays, blocks, the chart plug-in, sample apps through a release candidate. Milestone `Phase 3` is the only open one. Designs are in `docs/design/0.2.0-*.md`, decisions in `docs/decisions/`.

**Open pull requests**

| Pull request | State |
|---|---|
| #347 Combobox, one choice | Reviewed for pictures. `Check` green, iOS check green. Wants a review of the code, then a merge. |
| #352 Combobox, several | Stands on #347. `Check` green, iOS check green. Merge after #347. |
| #355 PeoplePicker on Combobox | A draft from the Mac session. Stands on #352. |
| #354 DateField `emptyLabel` | Reviewed, fine. `Check` green. Ready to merge. |

**Done:** foundations, tones, the form fields, Tabs, Badge, Banner, Switch, RadioGroup, Spinner, Link, Pagination, NumberInput, the three renames, Popover, HoverCard and Tooltip on the browser's own popover, the blocks machinery with one block, the plug-in manifest, the chart colours, the chart package.

**The queue, in order**

1. Finish the Combobox line: #347, #352, #355.
2. `ready` now: #319 Card, #320 Table, #321 Skeleton, EmptyState and Collapse, #235 the four simple parts off Radix, #127 the marked door (docs).
3. Overlays left: #280 the menu, #281 Toast and Dialog with sizes. Then #309 nested overlays, #353 the iOS 17 pass, #282 the screen-reader pass.
4. Charts: #340 BarChart, then #341 Line, Pie and Sparkline. Spec: `docs/design/0.2.0-chart-plugin.md`.
5. Small faults: #344, #331, #292, #289.

**Waiting for a design from the architect:** the shell with breadcrumbs (#193, #274), `@8gn1/plugin-markdown` (#237), two more blocks (#264), the sample apps and the release candidate (#196), the class helpers (#236), the checker on TypeScript 7 (#141), the pictures on GitHub (#318), the upgrade guide, the rule book (#197).

**Issues whose pull request is merged are closed by you,** and their `claimed` label removed.

## Merging into `develop`

Decided by the owner on 28 December 2026: **the orchestrator may merge into `develop`.** The conditions are in `AGENTS.md`, under "Who does what": a written review by someone who did not build it, a green `Check` on the last commit, the iOS gate for an overlay, and nothing waiting for a decision. Always "Create a merge commit". `main`, tags, publishing and settings stay the owner's.

Tell her what you merged in the next "check" report. A new rule, a changed rule and a public sentence are shown to her first.

**A new look** (the owner, 28 December 2026): when it only follows rules she has already approved, merge it without asking, and show her the pictures afterwards, old beside new, on one page she can open whenever she likes. When it goes beyond the approved rules, or there is a real choice in it, show her first. If she dislikes a look, it is changed.

## Your first job

1. Say which sessions you can reach, and how you know.
2. If you can reach another session, send one harmless message and say what came back.
3. Run one small task from start to end with a sub-agent as builder, to prove the flow: #127 is a good one.
4. Report to the owner in the "check" form.
