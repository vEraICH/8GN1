# Can a linter check that an agent followed 8GN1's rules?

24 December 2026. Task #60. Our code: `d0c3017` on `develop`.

## Recommendation

**Yes, for about half of the rules. Use `@shadcn/lint` with a policy of ours, shipped as a config inside `@8gn1/ui`, plus a small set of our own rules.**

124 of our 231 rules (54%) can be checked by a machine. TypeScript already holds 11. `@shadcn/lint` holds 28 more with configuration only. 85 need a rule of our own. The other 107 are about meaning, and no linter will see them.

**In phase 1, two small tasks:**

1. The policy: one config file, exported from `@8gn1/ui`, that says which classes each component accepts. The trial version was about 25 lines.
2. The first own rules: the five in this report that were tried and work, and the missing toast provider. Start with what fails silently. A dialog without a title opened in the browser with no name and no warning of any kind.

Before task 1, our samples need a decision. Agents are told to copy them, and 37 of 42 sample files fail the strict policy (see "False alarms").

**What can wait:** the other own rules, checks on the rendered page, a command, counting overrides, and the exam. The exam is the only way found to cover the 107 rules a linter cannot see, so it should come next, not never.

**The main risk** is the tool's age. Its first release was on 14 September 2026, it is at 0.2.5, and the last release was on 2 November. We would depend on it only for checking, not in what a client ships, and the policy is a short file. So leaving it later would be cheap.

## What was tried

A scratch project outside the repository installed the packed `@8gn1/ui` and the linter, as a client would.

| What | Version | Licence |
|---|---|---|
| `@shadcn/lint` | 0.2.5 | MIT |
| ESLint | 9.39.5. The breaks were also run with 10.17.0, and also gave nine errors | |
| Oxlint | 1.99.0 | |
| TypeScript | 5.9.3 | |
| Node | 24.22.3, on macOS | |

It works without shadcn/ui. Two settings tell it which imports are our components and where our theme is. It then read our variants and sizes from the built package by itself.

## Breaking the rules on purpose

Sixteen breaks, one per file. "Own rule" means a one-line pattern for ESLint's built-in `no-restricted-syntax`, written for this test.

| Break | Caught by | What the message said |
|---|---|---|
| `Button` restyled with `className` | `@shadcn/lint` | "`p-4` is not allowed on `<Button>`: `<Button>` owns its spacing. Use a size (sm, md, lg, icon), or margin here or gap on the parent for space around it…" |
| Raw colours, `bg-pink-500` and `text-[#ff0000]` | `@shadcn/lint` | "…uses the raw Tailwind palette and no declared theme color is close to it. Use one of: active, background, border…" and "Nearest theme tokens: text-danger" |
| `Button` with an inline `style` | `@shadcn/lint` | "Inline style sets background. Style through classes; use CSS custom properties for dynamic values" |
| A class built while running, on a `Badge` | `@shadcn/lint` | "Dynamically built className on `<Badge>` cannot be checked. Use static class strings" |
| `Button` restyled through a wrapper | `@shadcn/lint` | "`<Fancy>` forwards className to `<Button>`, which owns its color. Use a variant: primary, secondary, outline, ghost, destructive…" |
| `Switch` without `onCheckedChange` | TypeScript | "Property 'onCheckedChange' is missing" |
| `Button` with a variant that does not exist | TypeScript | "Type '"success"' is not assignable to type '"primary" \| "secondary" …" |
| Icon button without a name | Own rule | "An icon-only Button needs an aria-label (button.md, rule 2)." An existing accessibility linter, `eslint-plugin-jsx-a11y`, also caught it |
| `DialogContent` without a title | Own rule | "Every DialogContent has a DialogTitle (dialog.md, rule 1)." |
| A `Card` in a `Card` | Own rule | "Do not nest cards (card.md, rule 6)." |
| `SegmentedControl` without a name | Own rule | "SegmentedControl needs an aria-label (segmented.md, rule 2)." |
| `onClick` on a menu item | Own rule | "Use onSelect, not onClick (dropdown-menu.md, rule 2)." |
| A home-made `<button>` | Own rule | "Use Button from @8gn1/ui." None of our numbered rules says this |
| `Tooltip` without a provider | **No linter** | The screen crashes when it runs: "`Tooltip` must be used within `TooltipProvider`" |
| Two primary buttons | **Nothing** | |
| `Button` restyled from its parent, `[&_button]:bg-danger` | **Nothing** | The tool's own documents list this as a limit |

A second set of 15 breaks tried exact limits per component, such as a height on a `Dialog`, a width on a `HoverCard` and padding on a table cell. All 15 were caught. Eight allowed uses, such as a width on an `Input`, passed.

## False alarms

Our 42 sample files are correct use, so anything reported there is a false alarm or a sample that breaks a rule. A simpler trial policy with all six of the tool's rules on gave 289 errors in 37 files. The run took half a second.

| Rule | Errors | Why |
|---|---|---|
| Inline styles | 270 | The samples lay themselves out with `style={{ … }}` |
| Values off the scale | 13 | 11 are fixed corner sizes that have a name on the scale. Two are column widths |
| Restyling | 6 | The policy was too tight for `ToastClose` and the `LoadingBar` track. One comes from `popover.md` contradicting itself, below |

Our own rules gave none.

**The decision needed:** either the samples stop using inline styles, or that one rule stays off for layout. The first is better, because an agent copies what it sees.

## How the 231 rules sort

| Group | Rules | Share |
|---|---|---|
| Already enforced by TypeScript | 11 | 5% |
| Enforceable by `@shadcn/lint` as it is | 28 | 12% |
| Enforceable only with a rule of our own | 85 | 37% |
| Not checkable by a machine | 107 | 46% |

Of the 85, 75 look at one file, 5 need the rendered page and 5 need the whole project. Many can only see values written in place: a label that comes from a variable is not checked.

A rule is sorted by its main instruction, the bold part. The note says what is left over. I sorted them by hand, one reading. Only those marked "Tried" were tested on that exact rule. The rest are a judgement, and another reader would move some.

The full table is at the end.

## How the check would reach a client

| Way | For | Cost |
|---|---|---|
| **A config inside `@8gn1/ui`** (recommended) | The rules always match the installed version of the components. The client adds one line to its ESLint config | Smallest. One file and one export. The linter becomes an optional peer dependency. Oxlint clients must copy the settings by hand, see below |
| A separate package, such as `@8gn1/lint` | Clients that do not lint install nothing more. Can be fixed without releasing the components | A second package to release, and its version can fall behind the components |
| A command, such as `8gn1 check` | One thing for an agent to run. Could also check the rendered page and count overrides | The most to build and maintain. It would still use the same config inside, so it can come later |

The first was tried with a stand-in package: ESLint read the policy from it and caught all 15 breaks.

**With Oxlint, a shared config can fail silently.** Oxlint does not pass on the settings of a config it extends. In the trial, a restyled `Button` was reported as clean. An Oxlint client must have the two settings in its own file, and our instructions would have to say so.

## Overrides can be counted

The manifesto wants every override to be deliberate, visible and counted. A comment that switches a rule off for one line does that: ESLint lists every such case in its JSON report, and the reason can be written beside it. In the trial, one suppressed error was listed. This could be the "one named escape hatch", but that is a design choice for the owner.

## Two other approaches

**An exam of fixed tasks.** A fresh agent gets only our instructions and a task, and its screen must pass the checks first time. *For:* it is the manifesto's own test, and it can judge what a linter cannot, such as whether a title is clear. It tests our instructions too, not only the agent. *Against:* it checks us at release time, not a client's code. It costs model calls each run, results vary between runs, and the 107 meaning rules need a judge, a person or a model. It needs the linter first, as its pass mark. The authors of `@shadcn/lint` run something close: they report that almost every task reached zero errors after one round of corrections. That is their claim and was not repeated here.

**Generated UI limited to a catalogue**, as `json-render` does (`@json-render/core` 0.24.0, Apache-2.0). An agent writes JSON, not code, and each part is checked against a schema. *For:* the strictest. A restyled button cannot be written at all. *Against:* it answers another question. It suits an app that makes screens while running, not an agent writing code in a client project. It needs a schema for each of 42 components and a renderer in the client. Read about, not tried.

## Rules that are unclear or cannot be checked

Listed only. Nothing was changed.

1. **`popover.md` contradicts itself.** Rule 4 says to set a width and change nothing else. Its options section says setting a width and padding is expected, and the sample sets both.
2. **Some rules are facts, not rules.** For example `markdown-editor` 2, 7 and 8, `tabs` 5 and `time-strip` 5. They are useful, but there is nothing to obey. They could move to another section.
3. **`settings-row` speaks to people building 8GN1,** but its file ships to clients, who cannot import it.
4. **No rule says to use our `Button` instead of writing one.** The linter cannot suggest it either. The same holds for the other components.
5. **No rule mentions `style`.** Many say "do not restyle with `className`", but most components also accept `style`.
6. **"In a view" and "per screen"** (`button` 1, `mode-mark` 1, `screen-settings` 1) have no exact meaning in code.

## What was not checked

- A real client project. How many errors the first client would get today is not known, and it decides whether the check can start as an error or only as a warning.
- A real agent working with these messages.
- The 80 own rules that were not written. They are judged possible, not proved.
- `json-render` and an exam were not run.
- Oxlint with the full policy. Only three of the six rules were run in it.
- How the linter behaves on a large project.
- Windows and Linux.

## Sources

Read on 24 December 2026.

- `@shadcn/lint`: the README in the 0.2.5 package, and from its repository the pages on rules, `no-restyle`, design systems, evals and limits: https://github.com/shadcn-ui/lint
- `@shadcn/lint` on npm, for version, licence and dates: https://www.npmjs.com/package/@shadcn/lint
- `json-render`, README: https://github.com/vercel-labs/json-render
- Our [manifesto](../../design-system-manifesto.md) and the "Rules" section of all 42 instruction files

## Every rule, sorted

"Own rule (file)" looks at one file, "(page)" at the rendered page, "(project)" at the whole project.

| Component | No. | Rule | Group | Note |
|---|---|---|---|---|
| avatar | 1 | Always set `kind="agent"` for an AI agent or any automated actor | Not checkable | Needs to know who is an agent |
| avatar | 2 | Make the letters with `initials(name)` | Own rule (file) | `fallback` must be a call to `initials` |
| avatar | 3 | Next to a visible name, hide the avatar from screen readers | Own rule (file) | One of `alt`, `aria-label` or `aria-hidden` must be there. Which one is right needs a person |
| avatar | 4 | Do not change the size with `className` | `@shadcn/lint` |  |
| avatar | 5 | Do not use colour to mean something else | Not checkable | Meaning |
| avatar-stack | 1 | Pass everyone in `people`, not only those you want shown | Own rule (file) | Flag a list cut with `slice` in `people` |
| avatar-stack | 2 | Put the most relevant people first | Not checkable | Needs to know who matters |
| avatar-stack | 3 | Mark agents with `kind: "agent"` | Not checkable | Needs to know who is an agent |
| avatar-stack | 4 | Place it on a surface-coloured background | Not checkable | Depends on what is behind it |
| avatar-stack | 5 | When words beside it already say who these are, pass the same words as `label` | Not checkable | Needs to understand the words beside it |
| avatar-stack | 6 | Keep `max` small | Own rule (file) | Flag a written `max` above 5 |
| badge | 1 | Always put the word inside | Own rule (file) | Flag a badge with nothing inside |
| badge | 2 | Use a variant only for its own meaning | Not checkable | Meaning |
| badge | 3 | Keep the text to one or two words | Own rule (file) | Count the words, when the text is written in place |
| badge | 4 | Write the words in sentence case | Own rule (file) | Check the capitals, when the text is written in place |
| badge | 5 | Do not restyle with `className` | `@shadcn/lint` |  |
| button | 1 | At most one primary button in a view | Own rule (file) | Count primary buttons in one component. A view made of several files needs a rendered check |
| button | 2 | An icon-only button has an `aria-label` | Own rule (file) | Tried: caught |
| button | 3 | Use `size="icon"` only for a button with no text | Own rule (file) | Flag text inside `size="icon"` |
| button | 4 | Set `type="button"` inside a form unless the button submits it | Own rule (file) | Flag a `Button` without `type` inside a `form` |
| button | 5 | Do not restyle with `className` | `@shadcn/lint` | Tried: caught |
| button | 6 | Label with a verb that names the result | Not checkable | A list of banned words ("OK", "Yes") would catch the worst |
| card | 1 | Put the parts in order | Own rule (file) | Check the order of the parts |
| card | 2 | When `CardContent` is the first part, give it top padding | Own rule (file) | `CardContent` first, without `pt-3.5` |
| card | 3 | `CardTitle` is a level 3 heading | Own rule (page) | Heading order on the rendered page |
| card | 4 | Actions go in `CardFooter` | Not checkable | Needs to know what is an action |
| card | 5 | If the whole card is one link, wrap the title's text in the link | Own rule (file) | Flag `onClick` on `Card` |
| card | 6 | Do not nest cards | Own rule (file) | Tried: caught. The `className` part is `@shadcn/lint` |
| chart | 1 | Write `label` as the finding, with its numbers | Not checkable | TypeScript makes `label` required, not good |
| chart | 2 | State the same numbers in text on the page | Not checkable | Meaning |
| chart | 3 | You do the formatting | Not checkable | States a fact |
| chart | 4 | Give a burn-up real stored points and a separate `now` | Not checkable | TypeScript makes `now` required. Whether the points are real, nobody can see |
| chart | 5 | Use `muted` only for a period that is not over | Not checkable | Meaning |
| chart | 6 | Give the chart's container a width | Not checkable | Depends on the layout around it |
| chart | 7 | Do not change colours | `@shadcn/lint` |  |
| collapse | 1 | The control that opens it is a real button with `aria-expanded` | Own rule (file) | Look for `aria-expanded` on a button in the same component |
| collapse | 2 | The button's label or arrow shows the state | Not checkable | Meaning |
| collapse | 3 | Do not keep state inside the content that must survive closing | Not checkable | Needs to know what must survive |
| collapse | 4 | Do not set a height or `overflow` on it | `@shadcn/lint` | The margin on the child is not covered |
| collapse | 5 | Do not nest a `Collapse` in a `Collapse` that open at the same moment | Not checkable | Whether both open at once is not in the code |
| confirm-dialog | 1 | The title names the action and its object as a question | Own rule (file) | Must end with a question mark and not be "Are you sure?" |
| confirm-dialog | 2 | `confirmLabel` repeats the action | Own rule (file) | Flag "OK" and "Yes" |
| confirm-dialog | 3 | The description says what is lost and whether it can be undone | Not checkable | Meaning |
| confirm-dialog | 4 | Cancel has the focus when the dialog opens | TypeScript | There is no option to move the focus |
| confirm-dialog | 5 | Set `busy` while `onConfirm` is working | Own rule (file) | Flag a missing `busy` |
| confirm-dialog | 6 | Leave `destructive` on unless the action destroys nothing | Not checkable | Needs to know what the action destroys |
| dialog | 1 | Every dialog has a `DialogTitle` | Own rule (file) | Tried: caught. A title kept in another file needs a rendered check |
| dialog | 2 | Put the main action last in `DialogFooter` | Own rule (file) | Check the order inside `DialogFooter` |
| dialog | 3 | One main action | Own rule (file) | As `button` 1 |
| dialog | 4 | Escape and a press outside close the dialog | Own rule (file) | Flag a handler that stops Escape or an outside press, for a person to judge |
| dialog | 5 | Do not open a dialog from inside a dialog | Own rule (file) | Flag a dialog inside a dialog in one file |
| dialog | 6 | Do not set a height | `@shadcn/lint` | Tried: caught |
| dialog | 7 | Do not restyle with `className` | `@shadcn/lint` |  |
| dropdown-menu | 1 | Put a destructive item last, after a separator | Own rule (file) | The destructive item must be last, with a separator before it |
| dropdown-menu | 2 | Use `onSelect`, not `onClick` | Own rule (file) | Tried: caught |
| dropdown-menu | 3 | A destructive item still confirms | Not checkable | Needs to follow what the handler does |
| dropdown-menu | 4 | Label items with a verb | Not checkable | Meaning |
| dropdown-menu | 5 | Keep it to about eight items | Own rule (file) | Count the items, when they are written in place |
| dropdown-menu | 6 | Do not put controls other than menu items inside | Own rule (file) | Allow only the menu's own parts inside |
| dropdown-menu | 7 | Do not restyle with `className` | `@shadcn/lint` | Tried: caught, and `justify-between` allowed |
| empty-state | 1 | Write the title as a plain fact | Not checkable | A list of banned words would catch "Oops" and "!" |
| empty-state | 2 | Say which kind of empty it is | Not checkable | Meaning |
| empty-state | 3 | Offer an action only when it fixes the emptiness | Not checkable | Meaning |
| empty-state | 4 | Use `compact` inside narrow or busy places | Not checkable | Depends on the place |
| empty-state | 5 | The icon is decoration and is hidden from screen readers | Not checkable | Meaning |
| empty-state | 6 | Do not restyle with `className` | `@shadcn/lint` |  |
| field-row | 1 | Keep labels to one short word or two | Own rule (file) | Count the words |
| field-row | 2 | The label is not tied to the control | Own rule (file) | The control inside must have an `aria-label` |
| field-row | 3 | Give plain text values `className="block px-2"` | Own rule (file) | Flag plain text without those two classes |
| field-row | 4 | Stack rows directly, with nothing between them | Own rule (file) | Flag a gap class on the parent |
| field-row | 5 | One value per row | Own rule (file) | Count the children |
| git-icon | 1 | Set `decorative` when the text beside it already names the kind | Not checkable | Needs to understand the text beside it |
| git-icon | 2 | Name the service in text | Not checkable | Meaning |
| git-icon | 3 | Set its colour through the text colour | `@shadcn/lint` |  |
| hover-card | 1 | The trigger goes somewhere | Own rule (file) | The trigger's child must be a link or a button |
| hover-card | 2 | Nothing in the card is the only way to do something | Not checkable | Meaning |
| hover-card | 3 | Keep the default open delay | Own rule (file) | Flag `openDelay` |
| hover-card | 4 | Keep the card short | Not checkable | Judgement |
| hover-card | 5 | Do not change its width | `@shadcn/lint` | Tried: caught |
| inline-date | 1 | Pass your app's one `format` function | Not checkable | Needs to compare every use in the app |
| inline-date | 2 | `value` is always `YYYY-MM-DD` or an empty string | Own rule (file) | TypeScript refuses a `Date`, not a string in the wrong form |
| inline-date | 3 | Save in `onCommit` | Not checkable | States when to save |
| inline-date | 4 | Inside a dialog or modal, pass `keepOpenWhileEditing` as `onEscapeKeyDown` | Own rule (file) | Flag an `InlineDate` in a dialog without it, in one file |
| inline-date | 5 | Use `boxed` in a form and leave it off in a details panel | Not checkable | Depends on the place |
| inline-date | 6 | Include the value in `label` | Not checkable | Needs to understand what is beside it |
| inline-date | 7 | Do not build your own calendar on top of it | Not checkable | Meaning |
| inline-value | 1 | Give it an `aria-label` that says the property and the value | Own rule (file) | Must have an `aria-label`. Its words need a person |
| inline-value | 2 | Use it as the trigger of a picker | Own rule (file) | Must be the child of a trigger with `asChild` |
| inline-value | 3 | When there is no value, say so in words | Not checkable | The empty case is only known when running |
| inline-value | 4 | Do not add a border or background | `@shadcn/lint` | Tried: caught |
| inline-value | 5 | On a touch screen there is no pointing | Not checkable | Judgement |
| input | 1 | Every control has a name | Own rule (file) | Must be in a `Field` or a `label`, or have `aria-label` |
| input | 2 | `Field`'s `htmlFor` matches the control's `id` | Own rule (file) | TypeScript makes `htmlFor` required. Matching it to the `id` is ours |
| input | 3 | Mark an invalid control with `aria-invalid="true"` | Own rule (file) | A `Field` with `error` needs a control with `aria-invalid` |
| input | 4 | Write the error as what to do next | Not checkable | Meaning |
| input | 5 | `Select` is for short, fixed lists | Not checkable | Judgement |
| input | 6 | A `Select` owns the Escape key while it is open | Not checkable | Needs to follow a handler elsewhere |
| input | 7 | Do not restyle with `className` | `@shadcn/lint` | Tried: caught, and a width allowed |
| markdown | 1 | Use this for every piece of Markdown shown | Own rule (file) | Ban importing another Markdown library, and `dangerouslySetInnerHTML` |
| markdown | 2 | Do not try to turn HTML, pictures or other links back on | TypeScript | There is no option to turn them on |
| markdown | 3 | Pass the text as it was written | Not checkable | Needs to follow the value through the app |
| markdown | 4 | Make sure a level 2 heading comes before it on the page | Own rule (page) | Heading order on the rendered page |
| markdown | 5 | Keep `decorateText` cheap and safe | Not checkable | Judgement |
| markdown | 6 | Set width on a container | Not checkable | Depends on the layout around it |
| markdown-editor | 1 | Store `value` exactly as `onChange` gives it | Not checkable | Needs to follow the value through the app |
| markdown-editor | 2 | `onChange` is called only when the text changes | Not checkable | States a fact |
| markdown-editor | 3 | Show the saved text with `Markdown` | Not checkable | Needs to know where the text came from |
| markdown-editor | 4 | Always pass `aria-label` | TypeScript | Required by the type. Pairing `id` with a label is not covered |
| markdown-editor | 5 | Use `onKeyDown` for your own shortcuts | Not checkable | Needs to know what the wrapper is for |
| markdown-editor | 6 | Do not force a mode | TypeScript | There is no option to set the mode |
| markdown-editor | 7 | Expect a moment of "Loading editor…" the first time | Not checkable | States a fact |
| markdown-editor | 8 | Pasted content becomes plain text | Not checkable | States a fact |
| modal | 1 | Every modal has a `ModalTitle` | Own rule (file) | As `dialog` 1 |
| modal | 2 | Give it a visible way to close | Own rule (file) | Look for a `ModalClose` inside |
| modal | 3 | Make the body scroll, not the window | Not checkable | Shows only when the content is long |
| modal | 4 | Do not open a modal from inside a modal | Own rule (file) | Flag a modal inside a modal in one file |
| modal | 5 | Do not set a width or height | `@shadcn/lint` | Tried: caught |
| mode-mark | 1 | Show it once per screen | Own rule (page) | Count them on the rendered page |
| mode-mark | 2 | Do not hide the word to save space | Not checkable | The type has no option for it, but CSS around it can still hide the word |
| mode-mark | 3 | The words are English and fixed | TypeScript | There is no option to change them |
| mode-mark | 4 | Do not change its colour | `@shadcn/lint` |  |
| option-picker | 1 | Do not pre-select an option | TypeScript | There is no option to pre-select |
| option-picker | 2 | Keep the options in the order you were given | Not checkable | Needs to know the order given |
| option-picker | 3 | Record the decision only in `onConfirm` | TypeScript | `onConfirm` is the only callback |
| option-picker | 4 | Set `busy` while `onConfirm` is working | Own rule (file) | Flag a missing `busy` |
| option-picker | 5 | Write each label as the outcome | Not checkable | Meaning |
| option-picker | 6 | Do not restyle with `className` | `@shadcn/lint` |  |
| people-picker | 1 | You do the searching and grouping | Not checkable | States what the caller must do |
| people-picker | 2 | Set `canView: false` truthfully | Not checkable | Needs to know who can see what |
| people-picker | 3 | The picker does not close itself after a choice | Own rule (file) | Must have both `open` and `onOpenChange` |
| people-picker | 4 | The trigger is one control that can take focus, with a name that includes the current value | Own rule (file) | The trigger must have an `aria-label` |
| people-picker | 5 | Pass `labels` for every language other than English | Not checkable | Needs to know the languages used |
| people-picker | 6 | Do not list agents | Not checkable | Needs to know who is an agent |
| popover | 1 | The trigger is a real control | Own rule (file) | The trigger must be a button, or use `asChild` around one |
| popover | 2 | Keep the panel small | Not checkable | Judgement |
| popover | 3 | Apply changes as they are made, or give one clear Apply button | Not checkable | Meaning |
| popover | 4 | Give the panel a width with `className` | Own rule (file) | Flag a missing width. "Change nothing else" is `@shadcn/lint`, tried: caught |
| priority-icon | 1 | Show `none` as the crossed circle | Not checkable | Needs to see what is left out |
| priority-icon | 2 | Next to the priority's name in words, hide the icon | Not checkable | Needs to understand the text beside it |
| priority-icon | 3 | Alone, leave it as it is | Not checkable | Needs to understand the text beside it |
| priority-icon | 4 | Do not change its colour | `@shadcn/lint` | Tried: caught |
| progress | 1 | Name every bar for a screen reader | Own rule (file) | Each of the three needs its own name |
| progress | 2 | Use `Progress` only when you know the amount | Not checkable | Needs to know if the amount is real |
| progress | 3 | Show the number next to a `Workload` | Not checkable | Needs to understand what is beside it |
| progress | 4 | Keep `scale` the same for every `Workload` in a list | Not checkable | Needs to compare the values in a list |
| progress | 5 | Do not change a bar's height or colours with `className` | `@shadcn/lint` | Tried: caught |
| screen-settings | 1 | One gear per screen | Own rule (page) | Count them on the rendered page |
| screen-settings | 2 | Fill it only with `SettingsSwitch` and `SettingsAction` rows | Own rule (file) | Allow only the two kinds of row inside |
| screen-settings | 3 | `advanced` shows the mode; it does not change it | Not checkable | Meaning |
| screen-settings | 4 | Settings take effect at once | Not checkable | States a fact |
| screen-settings | 5 | A `TooltipProvider` must be above it | Own rule (project) | Without it the screen crashes, with a clear message |
| screen-settings | 6 | Name it for the screen | Own rule (file) | Flag the bare word "Settings" |
| screen-settings | 7 | Never put a warning, an error or anything the person must see inside | Not checkable | Meaning |
| segmented | 1 | Exactly one `SegmentedButton` is `active` | Own rule (page) | Count the active buttons on the rendered page |
| segmented | 2 | Give `SegmentedControl` an `aria-label` | Own rule (file) | Tried: caught |
| segmented | 3 | Keep labels to one or two words | Own rule (file) | Count the words, when written in place |
| segmented | 4 | Put only `SegmentedButton` inside `SegmentedControl` | Own rule (file) | Allow only `SegmentedButton` inside |
| segmented | 5 | Do not restyle with `className` | `@shadcn/lint` |  |
| settings-action | 1 | Close the settings menu in `onClick` | Not checkable | Needs to follow the handler |
| settings-action | 2 | Show the current choice in `detail` | Not checkable | Meaning |
| settings-action | 3 | The title names the thing, not the gesture | Not checkable | A list of banned words would catch "Click" |
| settings-action | 4 | Because it is always indented, place it under the switch it relates to | Not checkable | Meaning |
| settings-row | 1 | Do not import this from an app | TypeScript | The package does not export it. Tried: refused |
| settings-row | 2 | A new row kind uses both pieces unchanged | Not checkable | About work inside 8GN1, not in a client |
| settings-switch | 1 | Write the title as the thing that is true when the switch is on | Not checkable | Meaning |
| settings-switch | 2 | The change takes effect at once | Not checkable | Needs to follow the handler |
| settings-switch | 3 | Use `sub` only directly under the row it depends on | Own rule (file) | A `sub` row must come after another row |
| settings-switch | 4 | Keep `detail` to one short line | Not checkable | Judgement |
| skeleton | 1 | Match the real layout | Not checkable | Needs to compare two layouts |
| skeleton | 2 | Skeletons are hidden from screen readers | Not checkable | Needs to know what area is loading |
| skeleton | 3 | Use a few blocks, not many | Not checkable | Judgement |
| skeleton | 4 | Set only size and corner shape with `className` | `@shadcn/lint` | Tried: caught, and size and corners allowed |
| skeleton | 5 | Do not put text or controls inside a skeleton | Own rule (file) | Flag anything inside |
| splash | 1 | One splash per app start | Not checkable | Shows only over time |
| splash | 2 | Pass the product's own logo and name | TypeScript | Both are required by the type. That they are the right ones is not checked |
| splash | 3 | Use a logo that works on both light and dark backgrounds | Not checkable | Needs to look at the picture |
| splash | 4 | Add no text, spinner or progress bar | TypeScript | It takes nothing inside |
| splash | 5 | Leave the height alone | `@shadcn/lint` |  |
| state-icon | 1 | Pick the category by meaning, not by look | Not checkable | Meaning |
| state-icon | 2 | When the state has its own name, pass it as `label` | Not checkable | Needs to know the state's name |
| state-icon | 3 | Next to the state's name in words, hide the icon | Not checkable | Needs to understand the text beside it |
| state-icon | 4 | Do not use colour alone to tell two states apart | Not checkable | Meaning |
| state-icon | 5 | Use `progress` only if it means something | Not checkable | Meaning |
| state-icon | 6 | Place it on a surface-coloured background | Not checkable | Depends on what is behind it |
| switch | 1 | Always pass both `checked` and `onCheckedChange` | TypeScript | Tried: refused |
| switch | 2 | Every switch has a name | Own rule (file) | Must have `label` or `aria-labelledby` |
| switch | 3 | Name the setting, not the action | Not checkable | A list of banned words would catch "Toggle" |
| switch | 4 | Apply the change at once | Not checkable | Needs to follow the handler |
| switch | 5 | Do not restyle with `className` | `@shadcn/lint` |  |
| table | 1 | Every column has a `TableHead` | Own rule (file) | Count headings and cells, when written in place |
| table | 2 | Right-align columns of numbers | Not checkable | Needs to know which columns are numbers |
| table | 3 | Set text colour on cells yourself | Own rule (file) | Flag a cell with no text colour. Other styling is `@shadcn/lint` |
| table | 4 | Do not change row height or padding | `@shadcn/lint` | Tried: caught |
| table | 5 | On a phone, let it scroll sideways | Not checkable | Judgement |
| table | 6 | When there are no rows, show an `EmptyState` in place of the table | Not checkable | The empty case is only known when running |
| table | 7 | A row is not a button | Own rule (file) | Flag `onClick` on `TableRow` |
| tabs | 1 | Every `TabsTrigger` has one `TabsContent` with the same `value` | Own rule (file) | Match the values, when written in place |
| tabs | 2 | Always give `defaultValue` or `value` | Own rule (file) | One of the two must be there. The type allows neither |
| tabs | 3 | Labels are one or two words, in sentence case | Own rule (file) | Count the words, when written in place |
| tabs | 4 | Two to five tabs | Own rule (file) | Count the tabs, when written in place |
| tabs | 5 | `TabsContent` sets its text to the muted colour | Not checkable | States a fact |
| tabs | 6 | A panel that is not chosen is removed from the page | Not checkable | Needs to know what must survive |
| tabs | 7 | Do not restyle with `className` | `@shadcn/lint` |  |
| time-strip | 1 | Write `label` as the full reading, with numbers | Not checkable | TypeScript makes `label` required, not good |
| time-strip | 2 | Show the same numbers in text beside the strip | Not checkable | Needs to understand what is beside it |
| time-strip | 3 | Use one unit for every value and the marker | Not checkable | Needs to know the units |
| time-strip | 4 | `agent` is for time worked by AI agents and `person` for time people added | Not checkable | Meaning |
| time-strip | 5 | Going over the estimate is not shown in red | Not checkable | States a fact |
| time-strip | 6 | Do not change its height or colours | `@shadcn/lint` |  |
| toast | 1 | Reach for `useToast` first | Own rule (file) | Flag importing the parts, for a person to judge |
| toast | 2 | One `ToastViewport` in the app | Own rule (project) | Count them in the project |
| toast | 3 | The title is one short sentence saying what happened | Own rule (file) | Flag a full stop at the end. The rest is meaning |
| toast | 4 | Tone follows meaning | Not checkable | Meaning |
| toast | 5 | At most one action | Own rule (file) | Count the actions. The rest is meaning |
| toast | 6 | Do not restyle `Toast` with `className` | `@shadcn/lint` |  |
| toaster | 1 | Mount `ToasterProvider` once | Own rule (project) | Count them in the project |
| toaster | 2 | The title is one short sentence saying what happened | Own rule (file) | Flag a full stop at the end. The rest is meaning |
| toaster | 3 | Tone follows meaning | Not checkable | Meaning |
| toaster | 4 | Never put the only way to do something in a toast | Not checkable | Meaning |
| toaster | 5 | A failure toast says what to do next | Own rule (file) | Flag `danger` without a `description` |
| toaster | 6 | One toast per event | Not checkable | Shows only when running |
| toaster | 7 | `useToast` outside a `ToasterProvider` does nothing and gives no error | Own rule (project) | Used, but no provider anywhere. It fails silently, so nothing else would tell |
| tooltip | 1 | A tooltip adds to a control's name; it does not replace it | Own rule (file) | As `button` 2 |
| tooltip | 2 | Mount `TooltipProvider` once, near the top of the app | Own rule (project) | Tried: no linter caught it. The screen crashes, with a clear message |
| tooltip | 3 | Keep it to one short line | Own rule (file) | Count the words and flag a full stop |
| tooltip | 4 | Wrap exactly one control | Own rule (file) | One child, and one that can take focus |
| tooltip | 5 | Never put the only copy of important information in a tooltip | Not checkable | Meaning |
| tooltip | 6 | Do not restyle with `className` | `@shadcn/lint` |  |
| type-icon | 1 | Write a type's name with `TYPE_LABEL` | Not checkable | Needs to know the text is a type's name |
| type-icon | 2 | Next to the name in words, hide the icon | Not checkable | Needs to understand the text beside it |
| type-icon | 3 | Set its colour through the text colour | `@shadcn/lint` |  |
