# Components

One line per component: what it is for. Open the component's own file for when to use it, its options, its samples and its rules.

**Read [rules.md](rules.md) first.** It holds the rules that are true for every component: sizes count from 15 pixels, colour says what something is, no monospace.

**Use the component from this package in place of writing your own element.** If one of these fits the purpose, import it: `Button`, not a `<button>` you style yourself. If none fits, say so and propose a new one.

**When you have written the code, [check your work](#check-your-work).** One command reports many of the rules you may have broken.

The components are in six groups. Find the group for what you are building, then the component.

## Actions

| Component | Purpose | Instructions |
| --- | --- | --- |
| Button | Starts an action when pressed. | [button.md](button/button.md) |
| Link | Text that takes the person somewhere else when pressed. | [link.md](link/link.md) |
| DropdownMenu | Shows a list of actions, choices or settings when a button is pressed. | [dropdown-menu.md](dropdown-menu/dropdown-menu.md) |
| SegmentedControl | Lets a person pick exactly one of a few choices that are all visible at once. | [segmented.md](segmented/segmented.md) |

## Forms

| Component | Purpose | Instructions |
| --- | --- | --- |
| Input | Lets a person type or choose a value in a form: `Input`, `Textarea`, `Select` and `Checkbox`, with `Field` to label them. | [input.md](input/input.md) |
| DateField | Lets a person pick one day with the device's own date picker. | [date-field.md](date-field/date-field.md) |
| NumberInput | Lets a person type an amount or a quantity. | [number-input.md](number-input/number-input.md) |
| Combobox | Lets a person type to find one choice, or several, in a long list. | [combobox.md](combobox/combobox.md) |
| Switch | Turns one setting on or off, taking effect at once. | [switch.md](switch/switch.md) |
| RadioGroup | A set of round options where exactly one is chosen. | [radio-group.md](radio-group/radio-group.md) |
| PeoplePicker | Lets a person choose who a piece of work belongs to, by typing a name: one person, several, or nobody. | [people-picker.md](people-picker/people-picker.md) |

To let a person choose and then confirm, so that one tap never commits a decision, build the [Choose and confirm](../blocks/choose-and-confirm/choose-and-confirm.md) block.

To hold how a screen is shown behind one gear in its header, build the [A screen's settings](../blocks/screen-settings/screen-settings.md) block.

## Layout and content

| Component | Purpose | Instructions |
| --- | --- | --- |
| Shell | The frame of an app: its main places, a bar with the page's title and actions, and the page inside. `ShellSplash` is what it shows while it starts. | [shell.md](shell/shell.md) |
| Card | A bordered surface that groups related content into one block. | [card.md](card/card.md) |
| Density | Makes the region inside it comfortable or compact. It draws nothing of its own. | [density.md](density/density.md) |
| Table | Shows rows of items with the same fields in columns, so they can be compared. | [table.md](table/table.md) |
| Pagination | Moves a person through a long list one page at a time. | [pagination.md](pagination/pagination.md) |
| Breadcrumbs | Shows where a page lives in the app, as a line of names that lead back up. | [breadcrumbs.md](breadcrumbs/breadcrumbs.md) |
| Tabs | Splits one area into several panels and shows one at a time, chosen from a row of labels. | [tabs.md](tabs/tabs.md) |
| Collapse | Opens and closes a section of the page smoothly, pushing the content below it down and up. | [collapse.md](collapse/collapse.md) |

To show a few numbers that matter side by side, such as this month's revenue and open tickets, build the [Number tiles](../blocks/number-tiles/number-tiles.md) block.

## Overlays

| Component | Purpose | Instructions |
| --- | --- | --- |
| Dialog | Shows a window over the page for one focused task or one whole record, and holds the person there until they finish or dismiss it. | [dialog.md](dialog/dialog.md) |
| ConfirmDialog | Asks the person to confirm one action before it happens. | [confirm-dialog.md](confirm-dialog/confirm-dialog.md) |
| Popover | Shows a small panel next to the control that opened it, for content that is not a list of actions. | [popover.md](popover/popover.md) |
| HoverCard | Shows a card of details about a link or an item when the pointer rests on it. | [hover-card.md](hover-card/hover-card.md) |
| Tooltip | Shows a few words naming or explaining a control when the pointer rests on it or it takes the keyboard focus. | [tooltip.md](tooltip/tooltip.md) |

## Feedback

| Component | Purpose | Instructions |
| --- | --- | --- |
| Toast | The parts a toast is built from: a short message that appears at the edge of the window and leaves by itself. | [toast.md](toast/toast.md) |
| Toaster | Shows a short message at the bottom right of the window from anywhere in the app, with one function call. | [toaster.md](toaster/toaster.md) |
| Banner | A message that stays in the page, above or beside the content it is about, until it is no longer true or the person closes it. | [banner.md](banner/banner.md) |
| Progress | Three bars: how far a task has got (`Progress`), that something is loading (`LoadingBar`), and how full a capacity is (`Workload`). | [progress.md](progress/progress.md) |
| Skeleton | A grey block that stands in for content while it loads. | [skeleton.md](skeleton/skeleton.md) |
| Spinner | A small turning mark that says something is being waited for. | [spinner.md](spinner/spinner.md) |
| EmptyState | Says that there is nothing to show in a place where content would normally be. | [empty-state.md](empty-state/empty-state.md) |

## Status and people

| Component | Purpose | Instructions |
| --- | --- | --- |
| Badge | A small label of one or two words that says what state something is in. | [badge.md](badge/badge.md) |
| Avatar | A small picture or pair of letters standing for one person or one agent. | [avatar.md](avatar/avatar.md) |
| AvatarStack | A row of overlapping avatars standing for a group of people, with a count for those that do not fit. | [avatar-stack.md](avatar-stack/avatar-stack.md) |

## Blocks

A block is a recipe for a piece of a screen, built in your app from the components above: there is nothing to import. Each has a composition tree, an example and rules. Read [the blocks index](../blocks/index.md) before you build something a block already describes, such as a choice that must be confirmed.

## Plug-ins

A plug-in is a package of its own, installed beside this one, for work that stands on someone else's engine.

| Plug-in | What it gives | Install | Instructions, once it is installed |
| --- | --- | --- | --- |
| `@8gn1/plugin-chart` | Charts: `BarChart` shows amounts side by side, grouped, stacked or sideways; `LineChart` shows change over time; `PieChart` shows the parts of one whole; `Sparkline` shows the shape of a change, small, in a line of text, a table's cell or a card. | `npm install @8gn1/plugin-chart recharts@~3.11.3` | `node_modules/@8gn1/plugin-chart/README.md` |
| `@8gn1/plugin-markdown` | `Markdown` shows text written in Markdown, safely, whoever wrote it. `MarkdownEditor` is a box for writing it, and says the error or the hint of its `Field` as a text box does. | `npm install @8gn1/plugin-markdown react-markdown@~10.1.0 remark-gfm@~4.0.1` | `node_modules/@8gn1/plugin-markdown/README.md` |

Do not build by hand what a plug-in gives. After installing one, load its stylesheet after the theme, in the same `.css` file: `@import "@8gn1/plugin-chart/styles.css";` or `@import "@8gn1/plugin-markdown/styles.css";`.

Each plug-in's `README.md` lists its components and the instruction file of each, `dist/<name>/<name>.md` inside that package. Open that file before you use the component.

## Check your work

This package ships a checker for part of the rules in these files. Run it after every change to the interface, and fix what it reports before you say you are done.

It runs in oxlint or in ESLint, with the same rules and the same words. Use the linter the project already has for TypeScript. A project on TypeScript 7, such as a new Vite project, takes the oxlint route.

### Set it up once: oxlint

This route is new in 0.2.0. oxlint still calls its support for plugins like ours "alpha", so an update of oxlint may break it. The ESLint route below, with TypeScript 5 or 6.0, still works.

1. A new Vite project has oxlint already. In another project, install it. It must be 1.80 or newer:

   ```sh
   npm install --save-dev oxlint
   ```

2. Add the `extends` line to `.oxlintrc.json`. If there is no such file, make it with just this:

   ```json
   {
     "extends": ["./node_modules/@8gn1/ui/oxlint.json"]
   }
   ```

   It is a path from that file. In a workspace the package may sit higher up: write the path to where it is, such as `../../node_modules/@8gn1/ui/oxlint.json`. The rules you have there stay yours.

3. Import the theme, as step 3 below says.

4. Try it once, and again after an update of oxlint: write `<Input className="p-4" />`, with `Input` from this package, see that it is reported, and take it out. No report means that the checker is not running.

Run it with `npm run lint` where the project has that script, or `npx oxlint`.

### Set it up once: ESLint

1. Install the two tools it runs on:

   ```sh
   npm install --save-dev eslint @typescript-eslint/parser
   ```

2. Put this in `eslint.config.mjs`. If the project already has an ESLint config, add the import and `...eightGenFirst` to it.

   ```js
   import eightGenFirst from "@8gn1/ui/lint";
   export default [...eightGenFirst];
   ```

   Give the checker a file of its own, `eslint.8gn1.config.mjs` with the same two lines, when the project's build runs the linter (Next.js 15 and earlier do, and every report then fails the build) or when the project has interface code from before 8GN1. Run it with `npx eslint -c eslint.8gn1.config.mjs .`. Run that way it knows only its own rules, so an old comment that switches off some other rule is reported as "Definition for rule … not found". That is not a report of the checker.

   This route needs TypeScript 5 or 6.0 in the project. Its parser does not run on TypeScript 7.

3. Import the theme in one of the project's `.css` files, not from JavaScript. The checker reads the theme's colours from there. Without this line it still runs, but a misspelt colour such as `bg-surfce` passes with no message.

   ```css
   @import "@8gn1/ui/styles/theme.css";
   ```

   That one line is the whole styling set-up: the theme imports Tailwind itself, but the project must still have Tailwind installed (in a Vite project, `tailwindcss` and `@tailwindcss/vite`). If the file already imports `tailwindcss`, put the theme's line after it.

Run it with `npx eslint .`.

### What it reports

No report means it found nothing. A message says what broke, what is allowed and, for many rules, the instruction file and rule number. This is the message for `<Input className="p-4" />`:

```text
"p-4" is not allowed on <Input>: a field takes a width and nothing else (input.md, rule 7). Rules for each component: node_modules/@8gn1/ui/dist/components/<name>/<name>.md. To break a rule on purpose, disable it for that one line and write the reason beside it  8gn1/no-restyle
```

The last word is the name of the check. oxlint writes it first, as `8gn1(no-restyle)`; in a comment it is always `8gn1/no-restyle`. Open the file it names, read the rule and change the code.

### Break a rule on purpose

This is the marked door that the component files point to.

Do this only when the design asks for it, never to make a message go away. There are two ways to do it. Which one you need depends on whether the checker reports the line.

**The checker reports it.** Switch off that one check, for that one line, and write the reason after `--`. Write it this way also with oxlint, which obeys it:

```tsx
{/* eslint-disable-next-line 8gn1/no-restyle -- the campaign banner uses the brand's own red */}
<Button className="bg-danger">Join</Button>
```

The comment goes directly above the line the message names. When a tag is spread over several lines, that is often a line inside the tag:

```tsx
<Button
  variant="primary"
  // eslint-disable-next-line 8gn1/no-restyle -- the campaign banner uses the brand's own red
  className="bg-danger"
>
  Join
</Button>
```

ESLint does not insist on the reason. We do: it is what a reviewer reads.

**Nothing reports it.** Many rules have no check, so there is nothing to switch off. Keep such a rule unless the client insists. Then do both of these:

1. Write a plain comment directly above the line that breaks the rule: `// 8gn1: breaks <file>, rule <n> -- <reason>`. The file is the instruction file that holds the rule, and the number is the rule's number there. An instruction with no number is named by its first words, in quotes, in place of `rule <n>`: `// 8gn1: breaks button.md, "The action destroys something" -- <reason>`. If the rule is broken on several lines, such as a column's heading and its cell, each of those lines gets the comment above it.
2. Tell the client which rule you broke, and what that means for the people who use the screen.

Here the client wants a draft deleted with no confirmation:

```tsx
<DropdownMenuItem
  variant="destructive"
  // 8gn1: breaks dropdown-menu.md, rule 3 -- the client wants drafts deleted at once
  onSelect={() => deleteDraft(draft.id)}
>
  Delete draft
</DropdownMenuItem>
```

Between two tags, write it as `{/* 8gn1: breaks … */}`, or it shows as text on the page. Keep to this form exactly: the verifier, a second checker that is still being built, will read it when it ships.

When one line needs both comments, put the switch-off last, directly above the line. It works only on the line right after it.

### What it does not see

A clean result does not mean every rule was followed.

- **Meaning.** About half of the rules are about meaning, such as whether a title is clear or whether this is the right component. No linter sees those. Read the "Rules" section of each component you used.
- **Rules it does not check yet.** It checks how components are styled, and seven mistakes that are easy to miss: a dialog with no title, an icon button or a segmented control with no name, a card inside a card, `onClick` on a menu item, a toast with no provider, and an import from `@8gn1/ui/plugin`, which is for plug-ins only. Other rules a linter could see are not covered.
- **Values that come from variables.** Write class names and options out in full, where they are used. Some values from a variable or a prop are reported as "cannot be checked"; others pass with no message.
- **A parent that restyles a child**, such as `[&_button]:bg-danger` on a `div`. It is not reported. Do not do it.
