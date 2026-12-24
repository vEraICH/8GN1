# Rough design: the exam

Approved by the owner on 24 December 2026, as a design to be confirmed by a pilot. Work package 12, phase 1.

## Why

The manifesto's test is that a fresh agent passes the checks first time. The checker (work package 11) can see about half of our rules. The other 107 are about meaning: whether a title is clear, whether this is the right component, whether a destructive action is confirmed. Only an exam can cover those.

The exam tests **our instructions**, not the agent. When an agent fails a task, the fix goes into an instruction file or a sample.

## What others do

Read on 24 December 2026, from their own pages. None was run here.

- **`@shadcn/lint` evals.** Two kinds of task: "temptation" tasks that ask for styling outside the design system, and neutral tasks that ask for a page with no styling instructions. Lint findings are counted; a judge model scores whether a fix kept the intent. They state that the judge is from the same model family as the agents.
- **Sanity's design-system evals.** Each test runs several agents on the same prompt; three to five runs usually show a signal. Restructuring their docs moved scores most. Lint rules and snippets raised results and, at one point, hid documentation failures.
- **21st's Design System Bench.** Measures whether an agent uses a repository's own components or writes its own markup. Buttons are hand-built most.

## The design

A fresh agent gets a small empty project with `@8gn1/ui` installed and one task. It has what a client's agent would have: the instruction files in the package and the checker. Its work is then marked.

| # | Choice | Decision |
|---|---|---|
| 1 | Tasks | About ten, of two kinds. Neutral: build a screen. Temptation: a request that pushes against a rule, where the right answer is a variant, the marked door with a reason, or saying that none fits |
| 2 | Marks | Three, reported separately: it type-checks; the checker reports nothing **on the first try**, with no correction round; and the rules about meaning |
| 3 | Who marks meaning | A second model answers yes or no for each rule of each component the agent used. The owner spot-checks a sample to see whether she agrees with it |
| 4 | Runs | Three per task. Agents vary; one run proves little |
| 5 | Comparison | The same tasks once more without our instruction files, to measure what the instructions are worth |
| 6 | When | By hand at release time. Not on every pull request: each run costs model usage |
| 7 | For 0.1.0 | A first measurement, published with the release. Not a gate. A pass mark is set later, once we know what is normal |

## A pilot first

Three tasks, one run each, before the full exam is built. It answers:

- What does one run cost, in time and in usage?
- Does the marking work? Does the judge's answer agree with a person's?
- Where can a fresh agent be started: in the cloud session, or only on the Mac?
- Are ten tasks and three runs the right size?

The design above is confirmed or changed after the pilot.

## Risks

- **Cost.** Sixty runs at full size (ten tasks, three runs, two conditions). Others report roughly 20 to 80 US cents of model use per run; on a subscription that is usage, and how much is not known until the pilot.
- **The judge is a model.** Its marks on meaning are an opinion. That is why the owner's spot-check is part of the design.
- **Results vary between runs.** A score can move a few points with no change on our side.
- **One model family.** The agents and the judge will be Claude models at first. A result may not hold for other agents.
- **A broken task looks like a failing agent.** A task that no run passes is checked as a task first.
