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

## Screenshots

In `packages/ui`:

```
pnpm screenshots:update     write baselines for new or changed samples
pnpm screenshots            compare against the baselines
```

Every sample is captured in light and dark, on desktop (1280px wide) and phone (390px wide). After writing baselines, open at least one image per component and look at it. A baseline that was never looked at only proves the component renders the same wrong thing twice.

Baselines are kept per operating system. Only write baselines on the kind of machine the task says. Never update a baseline to make a failing comparison pass without saying why in the pull request.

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

Add one row for the component to `packages/ui/src/components/index.md`: its name, its one-sentence purpose (the same sentence as in `## Purpose`), and a link to its file. Keep the rows in alphabetical order.

## The catalogue

`apps/catalogue` shows every component that has both files, with no code of its own per component. To see yours while you work:

```
pnpm --filter @8gn1/catalogue dev
```

Samples appear in the order they are written in the file.

## Before the pull request

In `packages/ui`: `pnpm test`, `pnpm typecheck`, `pnpm build`, `pnpm options:check`, `pnpm screenshots`. At the root: `pnpm privacy-scan`.
