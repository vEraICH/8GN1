---
name: roadmap-progress
description: Shows how far a planned version of 8GN1 is, as a page or as one table. Use it for "roadmap-progress 0.2.0", with or without the slash, and when somebody asks how far a version is or what is left in it.
argument-hint: "[version]"
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/../../../scripts/roadmap-progress.mjs" *)
---

The version asked for: $ARGUMENTS

The script does all the counting, so that every agent gives the same answer. Do not count, guess, shorten or add anything yourself.

## 1. Run the script

A version is three numbers with dots between them, such as `0.2.0`. A plan for later has the letter `x` as the last one, such as `0.2.x`. A `v` before it is fine. If what was asked for is anything else, do not put it in the command: ask which version is meant.

Put the version in place of `VERSION`. In place of `FILE` put a new file in a temporary folder outside this repository. Its name ends in `.html`, for example `roadmap-0.2.0.html` in the session's scratch folder. Keep the quotes:

```bash
node "${CLAUDE_SKILL_DIR}/../../../scripts/roadmap-progress.mjs" "VERSION" --page "FILE"
```

If no version was asked for, run it with no version and no `--page`. It lists the versions that have a plan.

It may print one plain sentence and no table: the version is not planned yet, the plan has a mistake, the plan in this folder is not the one on `develop`, or GitHub did not answer. Then there is no page. Show that sentence and stop.

## 2. Show the result

**When there is a tool that publishes an artifact,** publish the page. There is one artifact for each version, and it is always the same one. Its title is what stands between `<title>` and `</title>` in the file. Take it from there, not from what was typed:

1. List the owner's own artifacts and look for that title, exactly. The list comes in pages, and a page may be empty while a later one is not: follow it to its end before you say there is none.
2. If there is one, publish the file as a new version of that artifact, with the version id it has now as the base. Keep its title and who it is shared with.
3. Only if there is none, make a new one with that title.
4. If there are two or more, use the one changed last, and say so.

Publish the file as the script wrote it, and read it first if the tool asks for that. Then answer with the link and one or two sentences: the first line the script printed, and what waits for a decision, if anything does.

Never write the link into this repository, an issue or a pull request. The page is private and the repository is public.

**When there is no such tool, or publishing fails,** put everything the script printed in your answer, as Markdown and not in a code block. Keep every row, every piece, the bold and the last line with the time. The reader does not see the output of a command. If publishing failed, say so in one sentence.
