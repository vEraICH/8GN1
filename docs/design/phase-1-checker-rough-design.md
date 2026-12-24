# Rough design: the checker

Approved by the owner on 24 December 2026. Work package 11, phase 1.

Research behind it: [Can a linter check that an agent followed 8GN1's rules?](../research/2026-12-checking-agents-follow-the-rules.md)

## Why

The manifesto says "strict by default, flexible only through marked doors". Today the rules live in 42 instruction files and nothing checks them. A rule nothing checks is advice.

The research found that a machine can check 124 of our 231 rules: TypeScript already holds 11, `@shadcn/lint` holds 28 more by configuration, and 85 need a rule of our own. The other 107 are about meaning.

## What a client gets

One line in the client's ESLint config. The client's agent then runs the normal lint command to check its own work. A broken rule gives a message that says what broke, what to use instead, and which instruction file and rule number it comes from.

## The choices

| # | Choice | Decision |
|---|---|---|
| 1 | How it ships | A config exported from `@8gn1/ui`. The rules always match the installed components. `@shadcn/lint` is an optional peer dependency: a client that does not lint installs nothing more |
| 2 | Our samples | Rewritten without inline styles, so they pass the policy. Agents copy samples; samples must be correct use. Proof: all 556 pictures stay identical |
| 3 | On ourselves | The lint is one of our own standard checks, for the samples and the catalogue |
| 4 | Rules of our own | Six: a dialog without a title, an icon-only button without a name, a segmented control without a name, a card inside a card, `onClick` on a menu item, a toast fired with no provider |
| 5 | The marked door | To break a rule on purpose, switch it off for that one line with the standard lint comment, and write the reason beside it. Visible in the code and countable later |
| 6 | Lint tools | ESLint only for 0.1.0. With Oxlint a shared config can fail silently; the instructions say so and Oxlint is not promised |

## Tasks

| # | Task | Runs on | Waits for |
|---|---|---|---|
| 1 | Samples without inline styles, pictures unchanged | Cloud (the official pictures are Linux) | |
| 2 | The policy file, its export from the package, and lint in our own checks | Cloud | 1 |
| 3 | The six rules, each with a test | Cloud | 2 |
| 4 | Fix what the research found in the instruction files: `popover.md` contradicts itself, no rule mentions `style`, no rule says to use our component in place of a home-made one, and the others it lists | Any | |
| 5 | Tell agents how to check their work: the component index, the package README and the root README | Any | 2, 3 |

The owner asked that the lead agent, in the cloud, takes the risky and complex tasks. Those are 1, 2 and 3: they change the package's exports and dependencies, every sample file, and the standard checks.

## Left out on purpose

- **The exam**: a fixed set of tasks a fresh agent must pass first time. It is the only way found to cover the 107 rules about meaning. It is the next work package and gets its own design. It needs the checker first, as its pass mark.
- A command such as `8gn1 check`.
- Checks on the rendered page.
- The other 79 possible rules of our own.
- Oxlint.
- Counting the uses of the marked door.

## Risks

- **The linter is young.** `@shadcn/lint` was first released in September 2026 and is at 0.2.5. We depend on it only for checking, not in what a client ships, and our policy is one short file. Replacing it later would be cheap.
- **No real client has run it.** The first client's migration in phase 2 is that test. It decides whether a client starts with errors or with warnings.
- **Only written values can be checked.** A label that comes from a variable is not seen.
