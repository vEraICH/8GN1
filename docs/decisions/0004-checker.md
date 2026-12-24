# Decision 4: the checker is built on `@shadcn/lint`

24 December 2026. Task #65. Design: [the checker](../design/phase-1-checker-rough-design.md). Research: [can a linter check that an agent followed the rules?](../research/2026-12-checking-agents-follow-the-rules.md)

## Decision

`@8gn1/ui` exports an ESLint config, `@8gn1/ui/lint`. It carries our policy for [`@shadcn/lint`](https://github.com/shadcn-ui/lint): what each component accepts through `className`.

A client adds it in `eslint.config.mjs`:

```js
import eightGenFirst from "@8gn1/ui/lint";
export default [...eightGenFirst];
```

and installs the three tools it runs on. They are optional peer dependencies, so a client that does not lint installs nothing more.

| Tool | Version used here | Peer range | Licence |
|---|---|---|---|
| `@shadcn/lint` | 0.2.5 | `^0.2.5` | MIT |
| `eslint` | 9.39.5 | `>=9.30.0` | MIT |
| `@typescript-eslint/parser` | 8.77.0 | `>=8.40.0` | MIT |

None of them is part of what a client ships, so no third-party notice is added.

## What the policy says

- **A component accepts layout only**: where it sits, never how it looks. Margins, a place in a grid or a flex row, `w-full`.
- **A contract widens or narrows that for one component**, and says the same as that component's instruction file. `Input` also takes a width. `Skeleton` takes a size and a corner shape. `PopoverContent` takes a width and padding. A dialog may not be given a height, an avatar may not be given a size.
- **Everywhere, on any element**: no raw palette colours, no values off the scale, no inline styles, no classes the theme does not know, no class strings built while running.
- **Messages cite the rule**: for a component with a contract, the instruction file and rule number. Every message ends with where the instruction files are and how to use the marked door.

The policy is one file, `packages/ui/src/lint/index.ts`.

## The marked door

To break a rule on purpose, switch it off for one line and write the reason:

```tsx
{/* eslint-disable-next-line shadcn/no-restyle -- the campaign banner uses the brand's own red */}
<Button className="bg-danger">Join</Button>
```

ESLint lists every such line, with its reason, in its JSON report (`suppressedMessages`). So the doors in use can be counted. Counting them is not built yet.

## We run it on ourselves

`pnpm lint`, at the root, runs the same policy over the 42 sample files and the catalogue app. It is one of the checks before a pull request.

It caught our own catalogue on its first run: padding on a `Card`, a background on a `Button`, an inline style and an off-scale width. Those are fixed in the same task.

## How it was checked

- A test, `packages/ui/src/lint/policy.test.ts`, lints correct use, ten deliberate breaks and the marked door.
- The packed package was installed in a scratch project outside the repository, with the two-line config above. One file of correct use passed. One file of 27 deliberate breaks was reported 27 times.

## Limits

- **ESLint only.** With Oxlint, a config that is shared the way ours is does not pass its settings on, and a restyled `Button` was reported as clean in the research. Oxlint is not supported in 0.1.0.
- **Only what is written is seen.** A class that comes from a variable or is built while running is reported as unreadable, not checked.
- **A parent can still restyle a child** with a selector such as `[&_button]:bg-danger`. The tool lists this as a limit of its own.
- **About half of our rules are about meaning** and no linter sees them. Those are for the exam (work package 12).
- **The tool is young**: first released in September 2026. If it is abandoned, what we lose is this one policy file.
- **The names of the three sizes a component owns** (height, and for some width) are written in the policy by hand. A new component needs a line there if it owns its size.
