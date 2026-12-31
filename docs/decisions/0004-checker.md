# Decision 4: the checker is built on `@shadcn/lint`

24 December 2026. Task #65. Design: [the checker](../design/phase-1-checker-rough-design.md). Research: [can a linter check that an agent followed the rules?](../research/2026-12-checking-agents-follow-the-rules.md)

## Decision

`@8gn1/ui` exports an ESLint config, `@8gn1/ui/lint`. It carries our policy for [`@shadcn/lint`](https://github.com/shadcn-ui/lint): what each component accepts through `className`.

A client adds it in `eslint.config.mjs`:

```js
import eightGenFirst from "@8gn1/ui/lint";
export default [...eightGenFirst];
```

and installs the two tools it runs on, `eslint` and `@typescript-eslint/parser`. They are optional peer dependencies, so a client that does not lint installs neither.

| Tool | Version used here | How a client gets it | Licence |
|---|---|---|---|
| `@shadcn/lint` | 0.2.5 | A dependency of `@8gn1/ui`, pinned to exactly this version | MIT |
| `eslint` | 9.39.5 | Optional peer, `>=9.30.0` | MIT |
| `@typescript-eslint/parser` | 8.77.0 | Optional peer, `>=8.40.0` | MIT |

None of them is part of what a client ships to its own users. `@shadcn/lint` is installed beside our package as its own package, with its own licence file, and is not copied into ours.

### One name for a client (task #89)

Decided by the owner on 24 December 2026: nothing a client reads or types while using the checker names another project.

- **Every rule is reported under our name.** The rules that come from `@shadcn/lint` are switched on as `8gn1/no-restyle`, `8gn1/no-raw-colors` and so on, beside our own six. ESLint lets a config register a plugin's rules under any name; the rules themselves are unchanged.
- **The package brings its lint along.** It was an optional peer a client installed by name. It is now a pinned dependency. A second gain: our policy was tested against one exact version, and a client can no longer drift to another.
- **The cost:** every client downloads it, also one that never runs the checker.
- **Credit stays here and in the source.** This document and the comment at the top of `packages/ui/src/lint/index.ts` say what the checker is built on. The borrowed rules still read their settings under the key `settings.shadcn`; only someone changing the policy sees that.

## What the policy says

- **A component accepts layout only**: where it sits, never how it looks. Margins, a place in a grid or a flex row, `w-full`.
- **A contract widens or narrows that for one component**, and says the same as that component's instruction file. `Input` also takes a width. `Skeleton` takes a size and a corner shape. `PopoverContent` takes a width and padding. A dialog may not be given a height, an avatar may not be given a size.
- **Everywhere, on any element**: no raw palette colours, no values off the scale, no inline styles, no classes the theme does not know, no class strings built while running.
- **Messages cite the rule**: for a component with a contract, the instruction file and rule number. Every message ends with where the instruction files are and how to use the marked door.

The policy is one file, `packages/ui/src/lint/index.ts`.

## Six rules of our own

Added in task #66. They are in `packages/ui/src/lint/rules.ts`, as a small ESLint plugin the config switches on under the name `8gn1/`. They are for mistakes that fail silently or that `@shadcn/lint` cannot see.

| Rule | Reports | From |
|---|---|---|
| `8gn1/window-title` | A `DialogContent` with no `DialogTitle` inside it; a `ModalContent` with no `ModalTitle` | `dialog.md` 1, `modal.md` 1 |
| `8gn1/icon-button-name` | A `Button` with `size="icon"` and no `aria-label` | `button.md` 2 |
| `8gn1/segmented-name` | A `SegmentedControl` with no `aria-label` | `segmented.md` 2 |
| `8gn1/no-nested-cards` | A `Card` inside a `Card`, at any depth in one file | `card.md` 6 |
| `8gn1/menu-item-select` | `onClick` on a `DropdownMenuItem` or `DropdownMenuRadioItem` | `dropdown-menu.md` 2 |
| `8gn1/toast-provider` | `useToast` called in a project where `<ToasterProvider` is written nowhere | `toaster.md` 1 and 7 |

They look only at components imported from this package, so another library's `Card` is left alone.

**A seventh since 0.2.0** (31 December 2026, #668): `8gn1/plugin-door` reports an app that imports `@8gn1/ui/plugin`, the door that is promised to plug-ins only. It comes from [decision 7](0007-native-and-plug-in.md).

What they cannot see:

- **A title, a card or a name that arrives from another file.** A `DialogContent` whose title is inside a component of yours is reported. Use the marked door for that line and say where the title is.
- **A name passed as a spread** (`{...props}`) is taken as present. It may not be.
- **Where the toast provider is mounted.** The rule reads the project's `.tsx` and `.jsx` files (at most 5,000) for the words `<ToasterProvider`. If they are nowhere, every toast is silent and it says so. A provider that exists but sits beside the component, not above it, is not seen. That is left for the exam.

## The marked door

To break a rule on purpose, switch it off for one line and write the reason:

```tsx
{/* eslint-disable-next-line 8gn1/no-restyle -- the campaign banner uses the brand's own red */}
<Button className="bg-danger">Join</Button>
```

ESLint lists every such line, with its reason, in its JSON report (`suppressedMessages`). So the doors in use can be counted. Counting them is not built yet.

## We run it on ourselves

`pnpm lint`, at the root, runs the same policy over the 42 sample files and the catalogue app. Its config is `eslint.config.ts`, a TypeScript file so that it can load the policy from source; ESLint needs `jiti` for that, which is a development dependency here. It is one of the checks before a pull request.

It caught our own catalogue on its first run: padding on a `Card`, a background on a `Button`, an inline style and an off-scale width. Those are fixed in the same task.

## How it was checked

- A test, `packages/ui/src/lint/policy.test.ts`, lints correct use, ten deliberate breaks and the marked door.
- A test, `packages/ui/src/lint/rules.test.ts`, shows each of the six rules catching its mistake and passing the correct use.
- The packed package was installed in a scratch project outside the repository, with the two-line config above. One file of correct use passed. One file of 27 deliberate breaks was reported 27 times.

## Limits

- **ESLint only.** With Oxlint, a config that is shared the way ours is does not pass its settings on, and a restyled `Button` was reported as clean in the research. Oxlint is not supported in 0.1.0.
- **Only what is written is seen.** A class that comes from a variable or is built while running is not checked. Some are reported as "cannot be checked"; others pass with no message (found in task #68).
- **The theme must be imported in a `.css` file.** If a client imports it only from JavaScript, the checker still runs, but a misspelt colour passes with no message (found in task #68).
- **A parent can still restyle a child** with a selector such as `[&_button]:bg-danger`. The tool lists this as a limit of its own.
- **About half of our rules are about meaning** and no linter sees them. Those are for the exam (work package 12).
- **The tool is young**: first released in September 2026. If it is abandoned, what we lose is this one policy file.
- **The names of the three sizes a component owns** (height, and for some width) are written in the policy by hand. A new component needs a line there if it owns its size.
