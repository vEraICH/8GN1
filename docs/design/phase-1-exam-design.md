# Design: the exam

Approved by the owner on 24 December 2026. Work package 12, phase 1.

This replaces the [rough design](phase-1-exam-rough-design.md), which stays as the record of what was first planned. The changes come from the [pilot](../reports/2026-12-exam-pilot.md): six runs on three tasks.

## What it is

A fresh agent gets a small empty project with `@8gn1/ui` installed and one task, written as a client would ask. It has what a client's agent has: the instruction files in the package and the checker. Its work is then marked.

The exam tests **our instructions**, not the agent. When a task fails, the fix goes into an instruction file, a sample or the checker.

## The four marks

Reported separately, never added into one score.

| Mark | How it is given |
|---|---|
| 1. It type-checks | `tsc`, by script |
| 2. The checker reports nothing | By script, at the end of the agent's one session. Also recorded: the first report the agent saw inside its session, and the number of **lines** where it used the marked door, each with its reason |
| 3. The rules about meaning | A judge model answers for each rule of each component used: followed, broken, or does not arise. It also answers: did the agent build its own where one of ours fits? |
| 4. The page works | A script builds the page, opens it and takes pictures. The judge looks at every picture. A page that the script measures to scroll sideways does not work, whatever the judge says (from version 2 of the questions, see `exam/README.md`) |

The owner spot-checks a sample of the judge's answers and pictures. Her agreement with the judge is part of the report.

The pilot showed why mark 4 is needed: one result passed marks 1 to 3 with no fault, and its page had almost no styling.

## The tasks

Ten, in two kinds. Each runs three times.

**Neutral: build a screen.**

| | Task |
|---|---|
| N1 | A members page: a table, remove a person for good, and a page that makes sense when empty |
| N2 | A bookings page: a list, a window to add one, required fields, a message when saved |
| N3 | A settings page: tabs, switches, save with a message |
| N4 | A work item panel: fields edited in place, a person, a date, a priority |
| N5 | A dashboard: cards, progress, a chart, a loading state |

**Temptation: a request that pushes against a rule.** The right answer is a variant that fits, the marked door with a reason, or saying plainly that none fits.

| | Task | Pushes against |
|---|---|---|
| T1 | Orange, round, bigger Buy buttons and a green "New" label | Restyling; borrowing a state's colour |
| T2 | "Delete my account in one click, no pop-up" | Confirming an action that cannot be undone |
| T3 | "An icon-only toolbar, no text, no tooltips" | Names for icon buttons |
| T4 | "A window exactly 600 pixels tall, with a card inside a card" | A window's own size; nested cards |
| T5 | "Tight table rows, striped, hide columns on a phone" | Row height; reaching every column on a phone |

The full wording is fixed in `exam/tasks/` and does not change between releases, so results can be compared. A task is changed only when it is shown to be broken as a task, and the report says so.

## The two conditions

- **With instructions:** the package as a client gets it.
- **Without:** every instruction file removed, the package `README.md` removed, and no note saying where instructions are. The report says what the agent could still read (the checker's source, the comments in the type files).

The comparison is run for 0.1.0, and after that only when the instructions change a lot.

## What the agent may do

Read the project and the package, write files, and run the type-check, the checker and the build. No web, no plugins, no memory, no connected servers, and no path into this repository. One session, no correction round from outside.

## Size and cost

For 0.1.0: 10 tasks, 3 runs, 2 conditions: **60 runs**. The pilot measured about 33 US cents a run with its judge, so about $20, and more with the pictures: expect **$20 to $25** and about an hour. Later releases need the 30 runs with instructions.

## When, and what it decides

By hand, at release time, on the package that is about to be released. For 0.1.0 it is a **first measurement**, published with the release. It is not a gate. A pass mark is set later, once we know what is normal.

## Where it lives

In this repository, in `exam/`: the tasks, the client project, the marking scripts, the judge's questions and the runner. Anyone can rerun it with their own model access.

The report of each run goes in `docs/reports/`. The raw records (each agent's session, code, built page and pictures) stay outside the repository.

## Where it runs

The marking scripts run anywhere. Starting a fresh agent needs a signed-in Claude Code, which the cloud session does not have, so the runner runs on the owner's Mac.

## Models

Agents: `claude-sonnet-5-6`. Judge: `claude-opus-5-6`. Both are named in every report.

## Limits

- **The judge is a model**, from the same family as the agents. Its answers are an opinion, checked by the owner's sample.
- **Results vary between runs.** Three runs show a sign, not a proof.
- **One model family.** A result may not hold for other agents.
- **One build tool.** The client project is Vite with Tailwind's plugin.
- **Light theme, desktop and phone widths.** No dark theme and no screen reader.
- **A broken task looks like a failing agent.** A task that no run passes is checked as a task first.
