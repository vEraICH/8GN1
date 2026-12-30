# The plan for each version

One file for each version, such as [0.2.0](0.2.0.md). It lists every piece of work the version holds, agreed by the owner and the architect. A plan for later, for what has no number yet, has `x` as its last number, such as [0.2.x](0.2.x.md).

**The file says what is planned. GitHub says how far it is.** So a plan never says "done" or "started". The command `/roadmap-progress <version>` reads the plan, asks GitHub about each issue, and shows the progress as a table.

## How a plan is written

- One heading of the second level for each part, with its parent issue: `## Checker (#194)`. A part without one has no number.
- Under it, one line for each piece: `- <what will exist>: <its issues>`.
- A piece names one or more issues, `#320` or `#235, #237`. It is done when all of them are closed as completed.
- A piece that has no issue says `no task yet`. When the issue is opened, its number replaces those words.
- The headings `To decide` and `Not in this version` hold what is not counted.
- Other text is for people. The command does not read it, but it stops at a line that looks like a piece or a heading and is not written as above. Passing over it would lose a piece, and nobody would see that.

## How the command counts

`/roadmap-progress <version>` in Claude Code and `pnpm roadmap-progress <version>` in a terminal give the same count. Without a version they list the versions that have a plan. The script `scripts/roadmap-progress.mjs` does the counting and only reads.

Where a page can be published, the command in Claude Code shows the same facts as a page, one page for each version. `--page <file>` writes that page to a file whose name ends in `.html`. The page's link is private and never goes into this repository.

**Tokens and cost.** With `--spend <file.json>` the page and the table end with what the version used so far: dollars at the list price and tokens, for each session and its agents. `scripts/token-count.mjs` makes that file from the records Claude Code keeps on the machine. How it goes together is in the command's `SKILL.md`. It is a number to look at, not a limit, and it may be a few percent low, because Claude Code does not write down every call. The numbers are private: they live only in the owner's page, never in this repository.

- A token belongs to the version that was being built when it was used. A version begins when the one before it is released: 0.2.0 began on 26 December 2026 at 19:04, Bangkok time.
- A session of which only a total is known cannot be split between two versions. It is shown whole, and the section says so.
- The prices stand in the script with their date. When they change, or a new model is used, correct them there. A model without a price is shown with its tokens and no dollars.

The page and the table say when they were counted, in Bangkok time, whatever machine they come from.

The command reads the plan in your own folder. When that is not the plan on `develop`, the table says so, and no page is made.

- It counts pieces, not issues. The same issue may stand in two pieces.
- A part is **finished** when all its pieces are done. It is **under way** when an issue in it is done, claimed or in review. Otherwise it is **not started**.
- A piece is **in review** when a pull request is open from a branch `task/<number>-...` of this repository, for one of its issues. A draft is not in review: it counts as claimed. A piece says **decision needed** when an issue has the label `needs-decision`.
- A piece can be in review or claimed and wait for a decision at the same time. Both are said. The page says "taken" for claimed.
- An issue closed as not planned does not make a piece done. The command names it, so that the plan can be corrected.
- The milestone it looks at for forgotten issues is the one the parent issues are in.
- In a plan for later, such as 0.2.x, a piece without a task and a parent issue without that version's milestone are normal, and nothing is said against them. It often shares a parent issue with a version that has a number. Then only that version tells which issues under the parent, or in its milestone, are in no plan.
- It stops with a plain sentence, and prints no table, when a line looks like a piece or a heading and is not one, when a part has no pieces, when the plan names an issue GitHub does not know, or when a request to GitHub fails.

## Who changes it

The lead agent keeps the issue numbers right. A piece is added, dropped or moved to another version only when the owner agrees, and the commit says so.

A version without a file is not planned yet.

## How work for a later version is marked

A milestone on GitHub is a version and has its name (the owner, 30 December 2026). Before that the milestones were phases; `Phase 1` and `Phase 2` are closed and keep their names. An issue for a later version:

- stands in that version's file,
- has that version's milestone, so it is not counted in the version being built,
- is not labelled `ready`, so nobody takes it.

An issue that belongs to no version yet, the backlog, has no milestone. When a later version is started, the lead agent makes its issues ready one by one.
