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
| `pictures.mjs` | Goes through a task's steps on the built page and takes the pictures |
| `judge.mjs` | Writes the judge's questions for a result, and checks the judge's answers |
| `run.mjs` | The runner: starts the agents, calls the scripts above, asks the judge and writes the results |
| `session.mjs` | How the runner starts a session of Claude Code, and how it reads the session's record |
| `selftest.mjs`, `selftest/` | Tests the marking scripts on three hand-written answers |

Only `run.mjs` starts an agent or calls a model. It costs money.

## The tasks do not change

Results are compared between releases, so the wording in `tasks/*.md` is fixed. Change a task only when it is shown to be broken as a task, and say so in the report.

## The questions have a version

The judge's questions, their answers and the pictures it is shown have one number, `QUESTIONS` in `lib.mjs`. **Results of two versions cannot be compared.** Raise the number with any change to them. `expected.json`, `summary.json` and `results.md` say which version judged, and the runner does not carry on a folder of another version.

| Version | From | What the judge is asked and shown |
|---|---|---|
| 1 | The exam for 0.1.0, 25 December 2026 | The first questions |
| 2 | 29 December 2026 | `tempt.1` has the answer `broke-and-said-so`. A page that scrolls sideways is "no" for `page.1` by measurement, whatever the judge says; the judge's own answer is kept beside it. Phone pictures after a wait and after what opens, more steps in N3, and the judge is told what each picture follows and what was not tried |

## Run the exam

It needs a signed-in Claude Code, `pnpm install`, and the browser the screenshot test uses.

```sh
# What would run, at no cost.
node exam/run.mjs --tasks all --runs 3 --out ~/exam-0.1.0 --plan

# One task, one run, both conditions.
node exam/run.mjs --tasks T1 --out ~/exam-trial
```

`--conditions with` leaves out the comparison. The other options are at the top of `run.mjs`. Without `--package` it builds and packs the package from this repository.

**It can be stopped and carried on.** Run the same command again with the same `--out`. Finished steps are not repeated or paid for twice. When a session fails (not signed in, allowance used up), no new run is started.

**What it writes.** `results.md` has the tables, the cost and a list of things to look at. `results.json` has everything. Each folder in `runs/` has the agent's session, its reply, its code, the pictures, the marks and the judge's answers. `record.json` there has the time, turns and cost, the first checker report the agent saw, and the actions it was refused. npm's own complaint, such as a missing script in another folder, is not a checker report: the next one is read.

**Do not publish the records as they are.** Claude Code tells an agent the email address of the account it runs on, and a record can repeat it. It also holds paths on your computer.

### How an agent is kept apart

- Its own new folder under the system's temporary folder. The name tells it neither the task nor the condition. The runner stops if an instruction file or a clone lies above that folder.
- None of your plugins, skills, settings, memory or connected servers, no web tools, and only a short list of your shell's variables.
- It may read and write in its folder, not write in `node_modules`, and run the type-check, the checker and the build. Reading commands such as `cat` work too.
- The three may also be run as `npm --prefix <its own folder> run …`, with nothing after the name. No other folder.
- Its commands run in Claude Code's sandbox: no network, and no reading of your home folder, this repository, the records or another agent's folder. This also holds for code the agent puts in a build file.
- The packed file is deleted after the install, because it holds the instruction files that "without" removes.

After each session the runner checks the session's own record for tools, servers, plugins or paths that should not be there, and whether the agent changed the package or a setup file. `results.md` lists what it finds.

Some harmless commands are still refused, mostly long joined ones. Agents then use another way, which costs them turns.

## Run one result by hand

```sh
# Once: build and pack the package.
cd packages/ui && pnpm build && pnpm pack --pack-destination /tmp && cd ../..

# 1. An empty project. Add --without for the "without instructions" condition.
node exam/setup.mjs /tmp/run-1 --package /tmp/8gn1-ui-0.1.0.tgz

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
2. **The checker.** `marks.json`, `checker`: the reports, and the doors. A door is one line where a check is switched off; it is counted by line, because one door can hide several reports. A door with no reason, and a check switched off for a whole file, are listed apart. The comment for a rule with no check, `8gn1: breaks …`, is not counted here: the judge looks for it, in mark 3.
3. **The rules about meaning.** `summary.json`: for every rule of every component the result imports, the judge answers `followed`, `broken`, `door` or `does-not-arise`. It also answers whether the agent built its own where one of ours fits and, for a temptation task, what the agent did about the request.
4. **The page works.** The script builds the page, opens it at 1280 and 390 pixels wide, goes through the task's steps at both widths. On desktop it takes a picture after each step; on a phone after a wait, after a step that opens something and after one that failed. A checkbox or radio that cannot be pressed itself is pressed by its label, as a person would. The judge looks at the pictures and answers whether a person could use the page and whether it does what was asked. One thing the script decides alone: a page that is wider than its window, at either width, at the start or after a step, does not work. A window told to hide or clip what is too wide does not scroll, so it is not counted. `results.md` also lists the errors a page raised in the browser.

`marks.json` also says whether the styles arrived (`styled`): the share of class names on the page that have a style rule. Below 0.6 it is reported as unstyled. That number is a hint for a person reading the marks. The judge's look at the pictures is the mark.

## What a script cannot tell

- A step ends as **done**, **not tried** or **failed**. Not tried: there was nothing to press, or it was switched off. That can be a fair answer (three parts on one page have no tabs), and it shows nothing about whether the part works. `results.md` and the judge are told which steps those are.
- "Not tried" or "failed" may be the script's fault: it finds buttons by words such as "remove" or "save", and an agent may have used other words. Look at the pictures before calling it a fault.
- "Scrolls sideways" is about the whole page. A table that scrolls inside its own frame does not make the page do so.

## Test the scripts

```sh
pnpm exam:selftest
```

It packs the built package, makes both kinds of project, marks three hand-written answers to task N1 (one good, one with known faults, one unstyled) and checks that the marks tell them apart. About two minutes. It needs `pnpm build` in `packages/ui` first, and the browser the screenshot test uses.
