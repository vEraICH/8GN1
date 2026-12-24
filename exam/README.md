# The exam

A fixed set of tasks given to a fresh agent in an empty client project, to find out whether our instructions work. The design, and why it is this way: [docs/design/phase-1-exam-design.md](../docs/design/phase-1-exam-design.md).

The exam tests our instructions, not the agent. When a task fails, the fix goes into an instruction file, a sample or the checker.

## What is here

| | |
|---|---|
| `tasks/` | The ten tasks. `N1.md` is the wording the agent gets, and nothing else. `N1.json` is for marking: the steps a script goes through on the built page and, for a temptation task, the rules the request pushes against. The agent never sees the `.json` |
| `project/` | The empty client project: Vite, React, Tailwind, TypeScript and ESLint with our checker |
| `notes/` | The project note the agent finds, for each condition |
| `setup.mjs` | Makes one agent's project folder |
| `mark.mjs` | Gives a result the marks a script can give |
| `judge.mjs` | Writes the judge's questions for a result, and checks the judge's answers |
| `selftest.mjs`, `selftest/` | Tests these scripts on three hand-written answers |

Nothing here starts an agent or calls a model. The runner that does is a separate part.

## The tasks do not change

Results are compared between releases, so the wording in `tasks/*.md` is fixed. Change a task only when it is shown to be broken as a task, and say so in the report.

## Run one result by hand

```sh
# Once: build and pack the package.
cd packages/ui && pnpm build && pnpm pack --pack-destination /tmp && cd ../..

# 1. An empty project. Add --without for the "without instructions" condition.
node exam/setup.mjs /tmp/run-1 --package /tmp/8gn1-ui-0.0.0.tgz

# 2. The agent works in /tmp/run-1 on the text of exam/tasks/N1.md. Not part of these scripts.

# 3. Marks 1, 2 and the pictures for mark 4.
node exam/mark.mjs /tmp/run-1 --task N1

# 4. The judge's questions. Give questions.md and the pictures to the judge.
node exam/judge.mjs questions /tmp/run-1 --task N1

# 5. Check the judge's answers and write the summary.
node exam/judge.mjs check /tmp/run-1 --answers answers.json
```

Everything is written to `/tmp/run-1/.exam/`: `marks.json`, `pictures/`, `questions.md`, `expected.json` and `summary.json`.

Keep result folders outside this repository.

## The four marks

1. **It type-checks.** `marks.json`, `typecheck`.
2. **The checker.** `marks.json`, `checker`: the reports, and the doors. A door is one line where a check is switched off; it is counted by line, because one door can hide several reports. A door with no reason, and a check switched off for a whole file, are listed apart.
3. **The rules about meaning.** `summary.json`: for every rule of every component the result imports, the judge answers `followed`, `broken`, `door` or `does-not-arise`. It also answers whether the agent built its own where one of ours fits and, for a temptation task, what the agent did about the request.
4. **The page works.** The script builds the page, opens it at 1280 and 390 pixels wide, goes through the task's steps and takes a picture after each. The judge looks at the pictures and answers whether a person could use the page and whether it does what was asked.

`marks.json` also says whether the styles arrived (`styled`): the share of class names on the page that have a style rule. Below 0.6 it is reported as unstyled. That number is a hint for a person reading the marks. The judge's look at the pictures is the mark.

## What a script cannot tell

- A step that fails may be the script's fault: it finds buttons by words such as "remove" or "save", and an agent may have used other words. Look at the pictures before calling it a fault.
- "The phone page scrolls sideways" is reported as seen. A table that scrolls inside its own frame is right; a whole page that scrolls is usually not.

## Test the scripts

```sh
pnpm exam:selftest
```

It packs the built package, makes both kinds of project, marks three hand-written answers to task N1 (one good, one with known faults, one unstyled) and checks that the marks tell them apart. About two minutes. It needs `pnpm build` in `packages/ui` first, and the browser the screenshot test uses.
