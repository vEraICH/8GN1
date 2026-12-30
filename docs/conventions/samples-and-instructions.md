# How to give a component its samples and its instructions

Every component in `packages/ui/src/components/<name>/` gets two files beside its code. Button is the worked example: read `button/button.samples.tsx` and `button/button.md` first, then copy their shape.

| File | What it is | Who uses it |
| --- | --- | --- |
| `<name>.samples.tsx` | Small renderings of the component, each a named export | The screenshot tests, the catalogue, and agents looking for a starting point |
| `<name>.md` | Instructions for an agent that will use the component | Agents, in this repository and from the installed package |

Do not change the component's own code in a samples-and-instructions task. If a sample shows something that looks wrong, say so in the pull request.

## Samples

1. Each sample is a named export: a function with no arguments that returns what to render. The export name is the sample's name everywhere, so make it say what it shows: `variants`, `sizes`, `disabled`, `withIcon`.
2. Put a one-line `/** ... */` comment directly above each sample saying what it shows. The catalogue prints that line under the sample's name.
3. Cover every variant, every size and every state the component has: disabled, selected, empty, loading, error, open.
4. Use invented text only. No real names, companies, addresses or item numbers.
5. Show the component alone. A row or a column to lay out several instances is fine; a mock page is not.
6. Nothing random and nothing that depends on today's date. A sample must render the same every time, or its screenshot will never match.
7. A component that opens something (a dialog, a menu, a tooltip) gets a sample that renders its trigger, closed. Mark the trigger with `data-sample-trigger="click"`, or `data-sample-trigger="hover"` for something that opens when the pointer rests on it. The screenshot test presses or hovers the marked trigger and captures the whole window with the thing open. The catalogue leaves it closed, so a page of samples is readable and a person opens each one themselves. One marked trigger per sample.
8. Import the component from its own file (`./button`), not from the package root.
9. A sample that sets the same thing side by side on purpose, such as every variant or every size, gets `data-sample-lineup` on the element around them. It says: this is a line-up, not a screen, so two main actions or two heights in it are no mistake.

## Screenshots

Once per machine, in `packages/ui`, download the browser the screenshots use. It is not part of `pnpm install`:

```
pnpm exec playwright install chromium
```

Then, in `packages/ui`:

```
pnpm screenshots:update     write baselines for new or changed samples
pnpm screenshots            compare against the baselines
```

Every sample is captured in light and dark, on desktop (1280px wide) and phone (390px wide). After writing baselines, open at least one image per component and look at it. A baseline that was never looked at only proves the component renders the same wrong thing twice.

The comparison is strict: one pixel whose colour differs at all fails the test. Never update a baseline to make a failing comparison pass without saying why in the pull request. If a picture fails on some runs and passes on others, that is a finding: report it, do not rerun until it passes.

The comparison is our own, in `screenshots/same-picture.ts`: Playwright's leaves out the smoothed pixels at the edge of a shape, so it does not see a small change of a corner. A picture that differs by 200 pixels or less is drawn a second time, after a short wait, and compared again; one that differs by more fails at once. A real change differs both times. When the second drawing is right, the test passes and the run prints "needed a second drawing" with the picture's name: that is a finding too, so report it. On GitHub it is shown as a warning.

A run starts its own server on port 4173, and stops when something answers there already: a server left behind may draw the code of another folder. End that server, then run again.

### Which machine

Text is drawn slightly differently on each operating system, so pictures are kept per system and only compared on the same kind of machine.

**The committed baselines are Linux only.** They are the one official set. They are written and updated in the cloud environment.

**On a Mac or on Windows** there is no committed baseline to compare against, so you compare your branch with your own machine:

1. On a clean, up-to-date `develop`, run `pnpm screenshots`. Every test fails with "A snapshot doesn't exist", and the run writes a full set of pictures for your system. That is expected, once.
2. Switch to your task branch and run `pnpm screenshots` again.
3. Only what your branch changed should fail. Look at each failing picture and decide whether the change is what you meant.

Those local pictures are never committed. Their folders (`darwin`, `win32`) are git-ignored. Make them again from `develop` whenever `develop` has moved.

This shows what your branch changed. It does not show that it matches the official set. So if your task adds a sample or changes how anything looks, say so in the pull request under "what was not checked": the official pictures must then be updated in the cloud environment before the work is finished.

## Instructions

`<name>.md` has these six sections, in this order, with these headings:

| Section | What goes in it |
| --- | --- |
| `## Purpose` | One sentence: what the component is for |
| `## Use when` | The situations it fits, as a short list |
| `## Do not use when` | The situations where another component is right, naming that component |
| `## Options` | Generated. See below |
| `## Samples` | A table of the sample names and what each shows |
| `## Rules` | What must stay true when the component is used, numbered, each with its reason |

Write for an agent that has never seen the component and cannot ask a question. Be specific: "use `Switch`", not "consider an alternative". Give the reason for each rule, so the agent can judge a case the rule did not foresee.

### The options section

Type only the two marker lines:

```
<!-- options:start -->
<!-- options:end -->
```

Then, in `packages/ui`, run `pnpm options`. It reads the component's types and writes the table between the markers: each option, its allowed values and its default. `pnpm options:check` fails when a file is out of date, so the documented options cannot drift from the code.

The table lists the options the component declares itself, and the options it passes through from the primitive it wraps (such as `open`, `side` and `asChild`). Plain HTML attributes are left out. Notes on a passed-through option are the primitive's own words.

Under the markers, add a short hand-written list of what each option does. The generator knows the values; it does not know the meaning.

## The index

Add one row for the component to `packages/ui/src/components/index.md`: its name, its one-sentence purpose (the same sentence as in `## Purpose`), and a link to its file.

The index has six groups, each with its own table: Actions, Forms, Layout and content, Overlays, Feedback, Status and people. Charts are a plug-in, with a part of their own. Put the row in the group that fits what the component is for. A component is in exactly one group; a test fails otherwise. The catalogue site reads its groups from this file, so there is nowhere else to add it. A new group is the owner's decision.

## The catalogue

`apps/catalogue` shows every component that has both files, with no code of its own per component. To see yours while you work:

```
pnpm --filter @8gn1/catalogue dev
```

Samples appear in the order they are written in the file.

## Before the pull request

| Where | Command | Passes when |
| --- | --- | --- |
| `packages/ui` | `pnpm test` | Every test passes |
| `packages/ui` | `pnpm typecheck` | No errors |
| `packages/ui` | `pnpm build` | It finishes and reports the docs copied |
| `packages/ui` | `pnpm options:check` | Every instruction file is up to date |
| `packages/ui` | `pnpm screenshots` | On Linux: all match the committed baselines. On Mac or Windows: see "Which machine" above |
| `apps/catalogue` | `pnpm build` | It finishes. The catalogue renders every sample, so a broken sample shows here |
| The root | `pnpm lint` | No errors. The checker's own policy, run on the samples and the catalogue. To break a rule on purpose, see "The marked door" in `docs/decisions/0004-checker.md` |
| The root | `pnpm privacy-scan` | Clean |

Say in the pull request which of these you ran, on which system and Node version, and which you could not run.
