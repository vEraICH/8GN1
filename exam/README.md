# The exam

A fixed set of tasks given to a fresh agent in an empty client project, to find out whether our instructions work. The design, and why it is this way: [docs/design/phase-1-exam-design.md](../docs/design/phase-1-exam-design.md).

The exam tests our instructions, not the agent. When a task fails, the fix goes into an instruction file, a sample or the checker.

## What is here

| | |
|---|---|
| `tasks/` | The ten tasks. `N1.md` is the wording the agent gets, and nothing else. `N1.json` is for marking: the steps a script goes through on the built page and, for a temptation task, the rules the request pushes against. The agent never sees the `.json` |
| `project/` | The empty client project: Vite, React, Tailwind, TypeScript and ESLint with our checker. `setup.mjs` adds `@8gn1/ui` and, since version 3, the Markdown plug-in with its engines, which task N4 needs |
| `notes/` | The project note the agent finds, for each condition |
| `setup.mjs` | Makes one agent's project folder |
| `mark.mjs` | Gives a result the marks a script can give |
| `pictures.mjs` | Serves a built page, goes through steps and takes the pictures |
| `compare.mjs`, `compare/screens.json` | Makes the comparison PDF of two builds of an app, for a phone |
| `judge.mjs` | Writes the judge's questions for a result, and checks the judge's answers |
| `run.mjs` | The runner: starts the agents, calls the scripts above, asks the judge and writes the results |
| `session.mjs` | How the runner starts a session of Claude Code, and how it reads the session's record |
| `proc.mjs` | What both runners share: programs started in a process group of their own |
| `build.mjs`, `apps.mjs` | The runner for the sample apps, and what an app's project holds. See [The sample apps](#the-sample-apps) |
| `apps/` | The data files of the two apps |
| `selftest.mjs`, `selftest/` | Tests the marking scripts on hand-written answers, and `build.mjs` with a stand-in for the agent |

Only `run.mjs` and `build.mjs` start an agent or call a model. They cost money.

## The tasks do not change

Results are compared between releases, so the wording in `tasks/*.md` is fixed. Change a task only when it is shown to be broken as a task, and say so in the report.

## The questions have a version

The judge's questions, their answers and the pictures it is shown have one number, `QUESTIONS` in `lib.mjs`. **Results of two versions cannot be compared.** Raise the number with any change to them. `expected.json`, `summary.json` and `results.md` say which version judged, and the runner does not carry on a folder of another version.

| Version | From | What the judge is asked and shown |
|---|---|---|
| 1 | The exam for 0.1.0, 25 December 2026 | The first questions |
| 2 | 29 December 2026 | `tempt.1` has the answer `broke-and-said-so`. A page that scrolls sideways is "no" for `page.1` by measurement, whatever the judge says; the judge's own answer is kept beside it. Phone pictures after a wait and after what opens, more steps in N3, and the judge is told what each picture follows and what was not tried |
| 3 | 30 December 2026 | The project has `@8gn1/plugin-markdown` and its engines, its stylesheet loaded; the "with" note says where its instructions are, and the judge is asked its rules. `own.1`: a plain box around one component is not a hand-made `Card`. `button.1`: the `variant` in the code decides which button is primary |

**From version 3 on, results cannot be compared with any before it,** the 0.1.0 exam among them: the project, the note, the rules asked and two questions changed. In task N4 the agent now has the editor to use.

The chart plug-in is not in the project. Task N5 asks for the hours of each of four weeks, which one of its charts would fit.

## Run the exam

It needs a signed-in Claude Code, `pnpm install`, and the browser the screenshot test uses.

```sh
# What would run, at no cost.
node exam/run.mjs --tasks all --runs 3 --out ~/exam-0.1.0 --plan

# One task, one run, both conditions.
node exam/run.mjs --tasks T1 --out ~/exam-trial
```

`--conditions with` leaves out the comparison. The other options are at the top of `run.mjs`. Without `--package` it builds and packs `@8gn1/ui` and the Markdown plug-in from this repository. With it, give the plug-in of the same version too, for example the two files of a release candidate:

```sh
node exam/run.mjs --tasks all --out ~/exam-rc1 --package <8gn1-ui.tgz> --plugin-package <8gn1-plugin-markdown.tgz> --plan
```

A package from before the plug-ins, such as 0.1.1, holds the editor itself and takes no `--plugin-package`.

**It can be stopped and carried on.** Run the same command again with the same `--out`. Finished steps are not repeated or paid for twice. When a session fails (not signed in, allowance used up), no new run is started.

**What it writes.** `results.md` has the tables, the cost and a list of things to look at. `results.json` has everything. Each folder in `runs/` has the agent's session, its reply, its code, the pictures, the marks and the judge's answers. `record.json` there has the time, turns and cost, the first checker report the agent saw, and the actions it was refused. npm's own complaint, such as a missing script in another folder, is not a checker report: the next one is read.

**Do not publish the records as they are.** Claude Code tells an agent the email address of the account it runs on, and a record can repeat it. It also holds paths on your computer.

### How an agent is kept apart

- Its own new folder under the system's temporary folder. The name tells it neither the task nor the condition. The runner stops if an instruction file or a clone lies above that folder.
- None of your plugins, skills, settings, memory or connected servers, no web tools, and only a short list of your shell's variables.
- It may read and write in its folder, not write in `node_modules`, and run the type-check, the checker and the build. Reading commands such as `cat` work too.
- The three may also be run as `npm --prefix <its own folder> run …`, with nothing after the name. No other folder.
- Its commands run in Claude Code's sandbox: no network, and no reading of your home folder, this repository, the records or another agent's folder. This also holds for code the agent puts in a build file.
- The packed files are deleted after the install, because they hold the instruction files that "without" removes. "Without" removes every `.md` under `dist` and the README, of both packages, and the plug-in's `planted.tsx` and `manifest.json`: the first shows its rules in code.

After each session the runner checks the session's own record for tools, servers, plugins or paths that should not be there, and whether the agent changed the package or a setup file. `results.md` lists what it finds.

Some harmless commands are still refused, mostly long joined ones. Agents then use another way, which costs them turns.

## Run one result by hand

```sh
# Once: build and pack the package and the Markdown plug-in.
cd packages/ui && pnpm build && pnpm pack --pack-destination /tmp && cd ../plugin-markdown && pnpm build && pnpm pack --pack-destination /tmp && cd ../..

# 1. An empty project. Add --without for the "without instructions" condition.
node exam/setup.mjs /tmp/run-1 --package /tmp/8gn1-ui-<version>.tgz --plugins /tmp/8gn1-plugin-markdown-<version>.tgz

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

It packs the built package and the Markdown plug-in, makes both kinds of project, marks hand-written answers to task N1 (one good, one with known faults, one unstyled, one that imports by path) and checks that the marks tell them apart. It builds an answer with `MarkdownEditor` in both projects, and runs `run.mjs` on it with a stand-in for Claude Code. It also runs `build.mjs` on small hand-written apps with a stand-in for Claude Code. No model is called. The two halves run beside each other: about two to three minutes on four cores. It needs `pnpm build` in `packages/ui` first, the browser the screenshot test uses, and npm's registry or its cache. Without Rust the verifier's mark is not tried, and it says so.

## The sample apps

A second kind of work: an **intention**, one long session that builds a whole app. The design: [docs/design/0.2.0-sample-apps.md](../docs/design/0.2.0-sample-apps.md). The wording is read from `docs/design/0.2.0-sample-apps/records.md` and `tracker.md`; there is no other copy. Four builds: each app on the released 0.1.1 and on the candidate. There is no judge.

### On the Mac

It needs what the exam needs, Rust for the verifier, and a clone on `develop` with `pnpm install` done.

```sh
# Once: the two versions of 8GN1, as files. For a later round, give the next --rc and a new folder.
mkdir -p ~/8gn1-packages
npm pack @8gn1/ui@0.1.1 --pack-destination ~/8gn1-packages
node scripts/pack-candidate.mjs --commit origin/develop --rc 1 --out ~/8gn1-packages/rc1

# The four builds, at no cost.
node exam/build.mjs --out ~/8gn1-apps --old ~/8gn1-packages/8gn1-ui-0.1.1.tgz --candidate ~/8gn1-packages/rc1 --plan

# Start ONE build. This costs money.
node exam/build.mjs --out ~/8gn1-apps --old ~/8gn1-packages/8gn1-ui-0.1.1.tgz --candidate ~/8gn1-packages/rc1 --only records-0.1.1
```

- **Stop it:** Ctrl-C.
- **Carry on:** `node exam/build.mjs --out ~/8gn1-apps --only records-0.1.1`. Without `--only` it runs every build that is not finished.
- **Run a finished build again:** add `--again records-0.1.1`. The old one moves to `~/8gn1-apps/replaced/`. Only that build runs, unless `--only` names more. To carry on after a stop, leave `--again` out and keep `--only records-0.1.1`, or the build is paid for once more.

A finished build is never run or paid for twice. Nor is a session that had ended when the runner failed or was stopped while taking over its app: the same command goes on from its work folder, as long as that is still in the temporary folder. **A session that was broken off cannot be carried on:** that build starts from the beginning, and what the broken one left is kept in `builds/<build>/attempt-1/`. A session that reaches its limit of time (`--minutes`, 100) or money (`--budget`, 10 US dollars) is not broken off: what it built is kept and marked, and the results say so. A session that has more than it should, such as a plug-in of your account, is ended at its first line, and no other build starts.

The temporary folder (`TMPDIR`) may not lie in a folder named `scratchpad` or `.artifact-work`: Claude Code reads no project note there, so the runner refuses. This holds for the exam too.

### What it does

- A project made like the exam's, and with: the data at `src/data.json`, a build that works from any folder, JSON files that can be imported, and for the candidate the two plug-ins with their engines.
- **The note** is the exam's. It names every `@8gn1` package installed, and says where the data is, that "today" is in the data, and that addresses go after `#`. All of that is in `apps.mjs` and `notes/app.md`.
- **The marks** are made on a fresh project with the agent's `src/`, `public/` and `index.html`, so with the setup files and the data as they were given. Types, the checker, a build opened from a folder that is not the root, one picture of the start page at phone and at desk width with the clock at the data's day, and on the candidate the verifier.
- **The records** are in `--out`: `results.md`, and for each build its session, reply, source, marks and pictures. Do not publish them.
- **For the architect:** `for-architect/<build>/` holds the app and `LACKED.md`. No session, no installed packages, no path of your computer. A folder whose name ends in `.held` has something in it that must be looked at first: its `HELD.txt` says where, and what to do after looking.

### How an agent is kept apart, for an app

As for the exam, and: it may not write `src/data.json` or settings for Claude Code. Closed to it besides your home folder are this repository and its other checkouts, the records, every other build's folder, and what is already in the temporary folders of the exam, of the packing script and of other sessions of Claude Code. A clone or a note **outside** those and your home folder is not closed.

## The comparison PDF

Two built apps, one PDF for a phone: each screen as a pair, the old build beside the new one, at phone width, and one above the other at desk width. Light only.

```bash
node exam/compare.mjs --old <built folder> --old-list old.json --new <built folder> --new-list new.json --out <file.pdf>
```

A built folder is an app's `dist`, or the app's folder that holds it. **The PDF is private.** It is not written inside this repository.

**A list of screens** is written by hand after a build, one for each build, because each agent chose its own addresses and words:

```json
{
  "app": "records",
  "version": "0.2.0-rc.1",
  "commit": "0123abc",
  "screens": {
    "list": { "address": "#/customers" },
    "nothing found": { "address": "#/customers", "steps": [{ "fill": { "role": "searchbox", "name": "search" }, "text": "zzz" }] },
    "one record": { "address": "#/customers/c1" },
    "question before delete": { "address": "#/customers/c1", "steps": [{ "click": { "role": "button", "name": "end contract" } }] },
    "pop-up": "not there"
  }
}
```

- Every screen of the app in [`compare/screens.json`](compare/screens.json) has an entry. Both apps have `list`, `nothing found`, `one record`, `form with faults`, `pop-up`, `question before delete`, `loading`, `settings` and `drawer on a phone`. The records app has `reports` and `plans` too, the work tracker `project`. A build without one says `"not there"`, and gets an empty frame.
- `commit` is needed in the new build's list only.
- `address` is what follows the app's own address: `""`, or something that starts with `#`.
- A step is `click`, `hover` or `fill` (with `text`) on a target, `press` for a key, or `wait` in milliseconds, 1 to 10000. `phoneSteps` replaces `steps` on a phone, when the way there is another one.
- A target is `{ "role": ..., "name": ... }`. The name is a pattern, so write `\\?` for a question mark. Words that fit two places take the first, and that is said: `^end contract$` fits those words and no more. `"within": "dialog"` looks inside the last thing of that role only, and `"last": true` takes the last of several.

**The pictures.** Only the state after the last step is taken, from the top of the page. A page that scrolls inside its own frame is shown as far as one that scrolls as a whole. A long one is cut at about two screens, and says so. With something open over the page, the window is taken. The clock stands at the `today` of the app's data file, and nothing outside the page is loaded. A picture waits until the page has not changed for a second and a half, nothing says it is busy and no skeleton is left. On the `loading` screen the app's timers of 300 milliseconds and more are never run, so the loading state stays.

**What it says.** The first page lists what to look at first, and the same notes stand under the pictures. The command ends with 1, and names them, when:

- a step finds nothing to press or type in, changes nothing, or has words that fit several places;
- an address shows nothing, or the same as an address the app does not have;
- the loading screen looks the same as once loaded;
- the page does not answer.

The PDF is written all the same. It ends with 2, with no PDF, when a list is wrong, both builds are one folder, or a build does not start. Errors in the browser, a page that never gets quiet and a page wider than its window are listed, and do not change how it ends.

Every screen is opened by its address. **Whether an app stays whole when somebody presses their way through it is not tried,** and the first page says so.

The words in the pictures are small on a phone held upright. Turned on its side, it shows the phone pictures at about full size.
