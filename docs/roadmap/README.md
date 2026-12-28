# The plan for each version

One file for each version, such as [0.2.0](0.2.0.md). It lists every piece of work the version holds, agreed by the owner and the architect.

**The file says what is planned. GitHub says how far it is.** So a plan never says "done" or "started". The command `/roadmap-progress <version>` reads the plan, asks GitHub about each issue, and shows the progress as a table.

## How a plan is written

- One heading of the second level for each part, with its parent issue: `## Checker (#194)`. A part without one has no number.
- Under it, one line for each piece: `- <what will exist>: <its issues>`.
- A piece names one or more issues, `#320` or `#235, #237`. It is done when all of them are closed as completed.
- A piece that has no issue says `no task yet`. When the issue is opened, its number replaces those words.
- The headings `To decide` and `Not in this version` hold what is not counted.
- Other text is for people. The command does not read it.

## How the command counts

`/roadmap-progress <version>` in Claude Code and `pnpm roadmap-progress <version>` in a terminal give the same count. Without a version they list the versions that have a plan. The script `scripts/roadmap-progress.mjs` does the counting and only reads.

Where a page can be published, the command in Claude Code shows the same facts as a page, one page for each version. `--page <file>` writes that page to a file. Its link is private and never goes into this repository.

- It counts pieces, not issues. The same issue may stand in two pieces.
- A part is **finished** when all its pieces are done. It is **under way** when an issue in it is done, claimed or in review. Otherwise it is **not started**.
- A piece is **in review** when a pull request is open from a branch `task/<number>-...` of one of its issues. It says **decision needed** when an issue has the label `needs-decision`.
- On the page a piece is **in progress** when one of its issues is done, claimed or in review, and **open** when it has a task and none of that is so.
- An issue closed as not planned does not make a piece done. The command names it, so that the plan can be corrected.
- The milestone it looks at for forgotten issues is the one the parent issues are in.
- It stops with a plain sentence, and prints no table, when a line under a part starts as a list but is not a piece, when a part has no pieces, when the plan names an issue GitHub does not know, or when a request to GitHub fails.

## Who changes it

The lead agent keeps the issue numbers right. A piece is added, dropped or moved to another version only when the owner agrees, and the commit says so.

A version without a file is not planned yet.
