# Rules for agents working on 8GN1

Read this before doing anything in this repository. It applies to every agent in every environment, and to people too.

The north star is the [manifesto](design-system-manifesto.md). When a choice is unclear, it decides.

## How work is tracked

Work lives in GitHub Issues on this repository. Nothing else is the task list.

| Need | Where it lives |
|---|---|
| Version | Milestone, named like the version (`0.2.0`, `0.2.x`, `0.3.0`). `Phase 1` and `Phase 2` are closed and keep their old names |
| Work package | Parent issue |
| Task | Sub-issue of a work package, ordered with "blocked by" links |
| Where it must run | Label `env:cloud`, `env:mac`, `env:windows` or `env:any` |
| State | Label `ready`, `claimed` or `needs-decision`. Closed means done |
| Kind | Label `kind:task`, `kind:bug`, `kind:docs` or `kind:research` |

GitHub shows a task as blocked from its "blocked by" links. There is no label for it.

What a version holds is in [docs/roadmap](docs/roadmap/README.md). `/roadmap-progress <version>`, or `pnpm roadmap-progress <version>`, shows how far it is.

## The seven rules

1. **Take only** an open issue labelled `ready`, matching your environment or `env:any`, and not blocked.
2. **Claim first.** Swap `ready` for `claimed` and comment your environment, a session name and your branch name. Then read the issue again: if another claim comment came before yours, back off. The earliest claim wins.
3. **One issue, one branch:** `task/<number>-<short-name>`, cut from `develop`.
4. **Stay inside "May touch".** If the task needs more, stop and comment. Do not widen it yourself.
5. **Open a pull request into `develop`** that names the issue and says what was done, how it was checked and what was not checked.
6. **Stuck or unsure:** label the issue `needs-decision`, comment the question with your recommended option first, and stop.
7. **Never** push to `main`, merge your own pull request, change repository settings, tag, publish, or handle secrets. Only the owner merges into `main`. Into `develop`, the owner or the lead agent merges, under the conditions in "Who does what".

### Details under the rules

- **Session name (rule 2).** Every agent may be signed in as the same GitHub account, so the comment text is the only thing that tells two claims apart. Pick a short name for your session and use it in every comment you write on the issue, for example: "Claimed. Environment: env:mac. Session: mac-1. Branch: `task/52-first-run-on-mac`."
- **Opening a new issue.** Any agent may open an issue for something it found. Give it one kind label, the milestone of the version it belongs to, and `needs-decision` if the owner must choose something. Sort it on the day you open it. **It belongs to the version being built only if it breaks something for a user, or that version's comparison of the sample apps needs it, or the release needs it.** Everything else goes to the next version's milestone or to the backlog, which is an open issue with no milestone. The test holds for everybody, also for what the lead agent and the architect recommend (the owner, 31 December 2026). **For a find made since 1 January 2027 the door is narrower (the owner):** it is in 0.2.0 only if a person loses what they wrote, cannot go on, or cannot read it, or if the release needs it. A fault that is only ugly, rare or a nuisance goes to 0.2.x. Do not label it `ready`: the lead agent decides whether it becomes a task, links it to its parent and sets its environment. Say in your pull request which issues you opened.
- **A red check is never made green by changing the sample, its numbers or the test.** Find the cause and repair it, or stop and say that you did not find it. A test that is wrong is changed only with the reason in the pull request.
- **Node and pnpm.** Node 22 is the minimum; a newer version is allowed. Say which version you used in your pull request. pnpm comes from the `packageManager` field: run `corepack enable` once and do not install pnpm another way.
- **Before the review (rule 5).** A pull request that adds or changes a component goes through [the hard cases](docs/conventions/before-the-review.md) first, in a real browser, and says what it could break beside itself. The changeset follows the form there.
- **`changeset status`** compares against `main`, so it needs a local `main` branch: `git fetch origin main:main`.

## Who does what

- **Owner:** approves work packages, answers `needs-decision`, merges into `main`, tags and publishes. She may merge any pull request.
- **Lead agent (the orchestrator):** talks with the owner, breaks each work package into tasks, sets their order and environment, gives them to builders, reviews, closes issues whose pull requests are merged, and releases claims that show no activity for 48 hours. Its builders may be sub-agents of its own session; each still claims with a session name of its own.
  **It may merge a pull request into `develop`** (the owner, 28 December 2026) when all of these hold: someone who did not build it has reviewed it and written the review on the pull request; the workflow `Check` is green on the last commit; for anything with a panel, a focus or a touch, its browser tests passed in Chromium, Firefox and WebKit; nothing in it waits for a decision. The iPhone comes later, for many pieces at once (the owner, 30 December 2026): see [the iPhone pass](docs/process/orchestrator.md#the-iphone-pass). **It is green before anything of it goes to `main`.** Always with "Create a merge commit". It never merges what it wrote itself.
- **Architect:** writes designs, decisions and specs, builds the verifier's core and the first of a new kind, and reviews what is high level. Called with the label `needs-architect`, by the lead agent, only when a design or a decision document would change or when the lead agent has no recommendation. Where it has one it decides, and writes "Decided by orch" with the reason on the issue (the owner, 31 December 2026, as a trial).
- **Other agents:** follow the seven rules.

The orchestrator's handoff and way of working: [docs/process/orchestrator.md](docs/process/orchestrator.md).

## Branches

- `main` holds released, reviewed content. It is protected and changes only through pull requests the owner merges.
- `develop` is where planning and development happen. Task branches start here and return here.
- `develop` cannot be force-pushed or deleted. Only the lead agent and the architect push to it directly, and only planning documents and these rules. All task work reaches `develop` through a pull request.
- `duet-marketing/*` holds marketing work that the owner does with an agent of its own. It may open pull requests into `develop`. **Only the owner merges them** (28 December 2026). No other agent reviews, changes, merges or closes them unless the owner asks.

A pull request merged into `develop` does not close its issue automatically. The lead agent closes it.

## Writing

Plain words, short sentences. Say the result first, then what you could not check. A failing check is reported as failing.

This repository is public. Never commit private names, internal item numbers, links to private documents, tokens or secrets.

One exception: the owner is named as the author of 8GN1 in the site footer, the two `LICENSE` files and the package's `author` field. Her name stays out of everything else, and the scan enforces that.

Run `pnpm privacy-scan` before every pull request. It fails on private names, internal item numbers and links to private documents, and it prints where, not what. A clean scan is required; it does not replace reading your own diff.


## The checks that run by themselves

Every pull request into `develop` or `main` starts the workflow `Check`: tests on React 19 and on React 18.3, types, lint, the generated tables, the build, the verifier, the self-tests, the catalogue build, the privacy scan and the pictures. The pictures, the self-tests that need a browser and the browser tests of behaviour in Chromium, WebKit and Firefox are jobs of their own, side by side. When every changed file is in `apps/catalogue`, those five are left out: the site cannot change them (the owner, 30 December 2026). It is the second look, not the first: run the checks yourself before you open the pull request, and say what you ran. A browser test of how a page behaves fails the run in Chromium. In WebKit and Firefox a failing test is information for now (#679): the run stays green, and the run's summary names the test in its first lines. Read them, also on a green run. Anything else that goes wrong in those two parts fails the run. So does a picture that differs, by one pixel: look at it in the run's files, and draw it again only when the change was meant. Real mobile Safari is a workflow of its own, `iOS check`, started with the label `ios-check`.