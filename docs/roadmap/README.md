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

## Who changes it

The lead agent keeps the issue numbers right. A piece is added, dropped or moved to another version only when the owner agrees, and the commit says so.

A version without a file is not planned yet.
