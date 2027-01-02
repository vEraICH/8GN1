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

**Decide by yourself wherever you have a recommendation** (the owner, 31 December 2026, as a trial, #688). Write "Decided by orch" with the reason on the issue, so that the architect can read it afterwards. If the architect disagrees, it says so there; the decision stands until then.

**Call the architect only when a design or a document in `docs/decisions/` would change, or when you have no recommendation.** A design that does not exist yet is such a change. Two things stay as they were: the architect is the last reviewer of every pull request of the drawn-page verifier, and what is the owner's to decide stays the owner's, with `needs-decision`: a new piece in the plan, a look that goes beyond the rules, a rule or a public text, money, and a real choice between two ways.

## How the owner works

- Discuss, then a rough design, then her approval, then tasks, then building.
- Plain words, short. The result first, then what was not checked. Your recommended option first.
- **One topic at a time.** She reads on a small screen.
- She gives the word "check": look at every builder, open pull request and run, and answer in four parts: **Merge**, **Tell**, **Decide**, **Watch**. Add a line for any issue that has waited more than a day without an answer.
- She gives the words "duet task": answer with the message for her own agent about the site's task for 0.2.0 (#767), ready to copy in a code block. It names the issue, the branch `duet-marketing/<name>` into `develop`, that only she merges, that it reaches `main` with the release, and that `words/upgrade.md` and `words/releases.md` are left to the build side. Read the issue first, so that the message is true that day.
- When she says she is going to rest: one closing summary. What is merged, what each builder is on, what waits for her.
- Never ask her to debug. A test page she is asked to tap must already be proven.
- Never ask for or paste a token, password or code.

**Messages to the owner are short** (30 December 2026). The first word says what kind it is, and one message is one kind:

- **✅ ACTION:** the owner must do or decide something. One thing, in one sentence, on a line of its own that begins with an empty box: "⬜ Merge #123 into `main`". Only what is to be done now: something for later is one plain sentence, without a box.
- **FYI:** nothing to do. At most three short lines, and no emoji.

The owner works on several projects at once and only glances at the screen. So the emoji stand on what waits for her and nowhere else, and what still waits is repeated with its box at the end of the next message.

Details stay on GitHub, and are told when she asks. When nothing changed for her, there is no message beyond one line. The reports she asks for by name, "check", "tokens" and the roadmap, keep their form.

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

## The day's limit

Decided by the owner on 1 January 2027. A day has a fixed amount it may cost, which the owner names in private. It is never written here.

- The day goes from midnight to midnight, Bangkok time. The cloud, the Mac and the lead agent count together. The lead agent counts before every order and after every piece.
- Near the limit nothing new starts. At the limit everything stops, also in the middle of a piece, and its state is written on the pull request.
- **Work runs from 10:00 to 18:00, and not at night.** It starts when the owner says so.
- One builder and one reviewer at a time.
- The Mac is used only where nothing else can do the work.
- Each evening the owner gets one line: what was spent, and what can be seen for it.
- After 0.2.0 is out, work stops. It begins again only for pieces the owner picks.

## Builders as sub-agents

- Each sub-agent works in its own git worktree, on its own branch `task/<number>-<short-name>` cut from `develop`.
- Each gets a session name, for example `orch-b1`, and uses it in the claim comment and in every comment after, as rule 2 says.
- Give a sub-agent the issue number, the spec file, "May touch", and the checks to run. It has no memory of this file: say what it needs.
- **Who built does not review.** Review with a fresh sub-agent that has not seen the work being made, or yourself. Read the diff, look at the pictures, wait for the workflow `Check`.
- A sub-agent that is stuck comments its question on the issue with its recommendation, tells you, and stops. You decide it, or put the label `needs-decision` or `needs-architect` on it by the rule above.
- One builder at a time, and one reviewer beside it (the owner, 1 January 2027; it was two builders before).
- **Look before you suggest.** Before a new rule or list goes to the owner, look for the one we have, and say what you found.
- **Every order for a component names [before the review](../conventions/before-the-review.md),** and the numbers of the five to seven hard cases that matter for it. A pull request that does not say what it could break beside itself, or has no proof for those cases, goes back before a reviewer reads it. For each piece, note whether it passed its first review without a repair; the number goes to the next retrospect. A new kind of finding from a review is added to that list the same day. An order also asks for the four moves that stand first there: do it twice, do it fast, stop halfway, go somewhere else.
- **Pieces that touch each other go one after the other** (since 29 December 2026). They touch when they change the same component, or need the same mechanism, such as a scroll lock. Before an order goes out, look at the open branches for both. The shared mechanism is built and merged first.
- **Finish before starting.** At most three pull requests wait for a review or a repair, on all machines together. Those that wait for the architect or the owner do not count. Above three, nobody starts a new piece. Before every order the lead agent counts them on GitHub, and looks which open ones touch the same files; it does not go by memory (the owner, 31 December 2026).
- **The version stays small** (since 30 December 2026). A new finding enters the version being built only if it breaks something for a user, or the comparison of the sample apps needs it, or the release needs it. It is sorted on the day it is opened, and the test holds for the lead agent's own recommendations and the architect's too (the owner, 31 December 2026, #688). Everything else goes to the next version's milestone or to the backlog: an open issue with no milestone and without `ready`. Most builder places go to pieces of the plan. **Narrower for finds since 1 January 2027:** only if a person loses what they wrote, cannot go on, or cannot read it, or if the release needs it.
- **Three changes at each retrospect** (the owner, 1 January 2027, to keep the way of working stable). The lead agent may suggest more and says which three it would take; the owner picks three at most, and only those change the way of working. The others may come again next time. The list of hard cases goes on growing from reviews, as before.
- **Before the release, one agent reads every changeset against the newest version on npm,** tries what it can in a project on that version, and makes them one text for clients. Until then a changeset says only what is different now because of its own change.
- **No approved step is forgotten** (the owner, 31 December 2026). One was: the design said that a page starts comfortable, the code said "not yet", and no issue held it.
  - Before a part of the plan is called finished, a fresh agent reads the part's design sentence by sentence and compares it with what is built. What is missing becomes an issue, and the part stays open.
  - A note in the code that something comes later names its issue.
- **Related tasks go together** (the owner, 31 December 2026). Tasks that touch the same part go to one builder, in one pull request, with one review, so that the reviewer learns the part once and sees what two changes do to each other. A single small repair costs almost as much as four.
  - At most four tasks in a group. A task that is big by itself stays alone.
  - Risky work goes with risky work: a group gets the review of its riskiest task.
  - A task that gets stuck leaves the group, and the others go on.
- **The review fits the risk** (the owner, 31 December 2026). The order says which of the three it is, and the reviewer may ask for a larger one. None of them runs again what `Check` has run on that commit.

  | Review | For | What it is |
  |---|---|---|
  | Quick | Words, tests, tools, a check | Read the diff and what it says. No planted faults |
  | Normal | A repair or an option in a part, a look | Read the diff, try the three things most likely to break, up to five planted faults |
  | Full | A new component; a dialog or a panel; the focus, the keys or a touch; the editor; the shell; the theme | The hard cases that the builder did not try, about 20 planted faults, the instructions |
- **A reviewer's own repair gets a second reader** (the owner, 31 December 2026), because nobody else has checked it. In one night three of three such repairs had a real fault in them, one a crash.
  - Only when the repair is new logic. Words, tests and looks are read by the orchestrator.
  - The second reader looks at the changed lines and what is right beside them, not at the whole piece again. Several repairs that are ready at about the same time go to one reader.
  - It stops there. When the second reader has to write new logic too, the piece goes back to its builder: then the way itself is probably wrong.
- **GitHub runs what it can run** (the owner, 31 December 2026). Our own cloud machine has four cores and one place for a browser. It is for what a builder tries out, and for a reviewer's own questions and planted faults. Whole suites, in three engines, run on GitHub, side by side.
  - It is built (#679). A builder and a reviewer run on our machine only the tests of the parts that changed, and leave the whole suites to GitHub.
  - WebKit and Firefox are information for now: a run stays green when a test fails there. Whoever merges reads the first lines of those two summaries, and a failure without an issue of its own holds the merge.
  - WebKit and Firefox begin there as information, because a few tests are known to fail. When those are repaired, they become a condition for a merge.
- **Which model does what** (the owner, 29 December 2026, a trial). Builders run on the mid-size model by default, and reviewers on the strongest one, because the reviewer is the last gate. Set the model when you start the sub-agent; without it, it takes yours. The names of the models are in the owner's chat, not here.
  - It rests on a clear order. A builder that has to guess asks, and the lead agent makes the order clearer.
  - When a piece still has serious faults after its second round of repairs, tell the owner and propose the strongest model for that piece.
  - For each piece, keep the points of its first review, its rounds, and what building, repairing and reviewing cost together. A cheaper builder that needs more rounds is not cheaper.

Other sessions may still build: a session on the owner's Mac, another cloud session. GitHub is the channel that always works with them. Whether you can also message them directly is not known; test it before you rely on it.

## Rules in force that are not in AGENTS.md

1. **Overlays.** Never `popovertarget`, never `showPopover({ source })`, while iOS before 18.4 is supported (WebKit bug 285811). A lint check holds this.
2. **The iPhone** is asked for many pieces at once, see [the iPhone pass](#the-iphone-pass). A pull request does not wait for it. It is asked earlier only for a new kind of component, one whose behaviour on a phone nobody knows yet.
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

0.2.0 is: the rule book, a chosen catalogue, our own overlays, blocks, the chart plug-in, sample apps through a release candidate. Its milestone is `0.2.0` (it was called `Phase 3` until 30 December 2026). Designs are in `docs/design/0.2.0-*.md`, decisions in `docs/decisions/`.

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

## The iPhone pass

Decided by the owner on 30 December 2026. The iPhone check took the longest of all checks, and in one night four of six pieces waited for a second run that had nothing to do with our code.

1. **One open issue collects.** Each merged pull request with a panel, a focus or a touch is added to it, with what a finger should try.
2. **One task tests them together** on `develop`, on iOS 18.2 and 17.0. It runs when about five pieces are collected, and always before a release.
3. **A fault becomes an issue of its own,** and it breaks something for a user, so it belongs to the version.
4. **Nothing goes to `main` before the pass is green** on iOS 18.2 for everything that is in it. What iOS 17.0 says is written on #353.
5. **At most three runs for one pass** (the owner, 31 December 2026). After a repair, only the parts that were wrong are asked again. `start.mjs PULL COMMIT press slash` asks only those parts; a run of some parts is always red. The last run is the full one, and the only one with iOS 17.0: `start.mjs PULL COMMIT 17.0`. It ends the pass when its box says "PASSED on iOS 18.2 and 17.0", or when only answers of iOS 17.0 are wrong and they stand on #353. When the check itself is still wrong after three, merge what is proven, and the open question becomes an issue.
6. A red run is first read in the log's diary: is it the check or the component? GitHub tests the commit joined with `develop` as it is at that moment, so what was merged in between counts too. And before any run is read, look at the commit it ran on: a label set in the same moment as a push starts the run on the old one.

## The drawn-page verifier

[The design](../design/0.2.0-drawn-verifier.md) is proven with numbers while it is built, so the architect is the last reviewer of each of its pull requests, tasks 1 to 7 (the owner, 30 December 2026). For each one:

1. It passes the ordinary review and a green `Check` first.
2. It gets the label `needs-architect` and a comment that begins "For the architect:", with what to look at and the commit.
3. The owner is told in one line: "Ready for the architect: #NNN". She passes it on.
4. It is merged only when the architect's review stands on it. After a repair, the same three steps again.

Before the next task is written, read #195: the architect says there when the design changed. The session that writes down the old faults (task 1) and the one that writes their pages (task 5) are not the ones that write the checks (tasks 3 and 4).

## Merging into `develop`

Decided by the owner on 28 December 2026: **the orchestrator may merge into `develop`.** The conditions are in `AGENTS.md`, under "Who does what": a written review by someone who did not build it, a green `Check` on the last commit, the browser tests in three engines, and nothing waiting for a decision. Always "Create a merge commit". `main`, tags, publishing and settings stay the owner's.

Tell her what you merged in the next "check" report. A new rule, a changed rule and a public sentence are shown to her first.

**A new look** (the owner, 28 December 2026): when it only follows rules she has already approved, merge it without asking, and show her the pictures afterwards, old beside new, on one page she can open whenever she likes. When it goes beyond the approved rules, or there is a real choice in it, show her first. If she dislikes a look, it is changed.

## Your first job

1. Say which sessions you can reach, and how you know.
2. If you can reach another session, send one harmless message and say what came back.
3. Run one small task from start to end with a sub-agent as builder, to prove the flow: #127 is a good one.
4. Report to the owner in the "check" form.
