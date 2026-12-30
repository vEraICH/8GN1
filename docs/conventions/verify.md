# `pnpm verify`: the design rules, checked in the code

Run it at the root before every pull request that changes a sample, a component or the catalogue:

```
pnpm verify                      our samples and the catalogue app
pnpm verify <folder or file>     other screens, such as a sample app
```

It reads the code as a tree of what is drawn, and runs fourteen design rules over it. It needs no browser and no `pnpm install`.

**It needs Rust 1.98 or newer.** If Rust is missing or too old, the command stops and says how to get it. Then nothing was checked. Say so in your pull request; do not count it as a clean run.

## What it checks

`pnpm lint` looks at one element at a time. This looks at what stands together on a screen.

| Name in a report | The rule |
| --- | --- |
| `one-main-action` | At most one `primary` button in a view (`button.md` 1) |
| `main-action-last` | In a dialog the main action comes last, and Cancel is `ghost` (`dialog.md` 2) |
| `same-height` | Controls placed together are the same height (`0.2.0-rules.md` 7) |
| `control-has-name` | Every control has a name, and a `Field`'s `htmlFor` matches its control's `id` (`input.md` 1 and 2) |
| `visible-label` | A `MarkdownEditor` has a name, and its visible label points at it (`markdown-editor.md` 3, in the Markdown plug-in) |
| `short-fixed-list` | `Select` is for a short, fixed list (`input.md` 5) |
| `short-labels` | Segmented labels have one or two words (`segmented.md` 3) |
| `value-has-label` | In a horizontal `Field`, a value that nothing ties to the label says the label too, such as "Owner: Robin Stone" (`input.md` 9) |
| `cell-colour` | Cells in a table have a text colour (`table.md` 3) |
| `heading-order` | A level 2 heading comes before a `CardTitle` (`card.md` 3) |
| `actions-in-footer` | A card's actions are in its footer (`card.md` 4) |
| `figures-in-text` | A chart's numbers are also in the text (`chart.md` 2). No component draws figures since 0.2.0, so it reports nothing |
| `read-once` | An avatar is hidden beside a visible name, and has a name when alone (`avatar.md` 3) |
| `bar-has-name` | Every progress bar has a name (`progress.md` 1) |
| `block-composition` | A block that names itself with `data-8gn1-block` is composed as its recipe says: which parts, inside which, how many, in what order (the block's recipe, "Composition") |
| `component-composition` | A component with parts is composed as its instruction file says. Today the shell, the breadcrumbs and the dialog: one bar and one main, a brand in the navigation or in the bar and not in both, at most one current place, an icon on every place of the side frame, no level 1 heading in the page, at most three actions with the main one last and only plain Buttons among them, the last name of a trail current and no link, one shell and one trail on a screen (`shell.md` 1 to 3 and 5 to 7, `breadcrumbs.md` 1 and 8). What opens over the page, another panel of the same tabs, and what is handed to a component that was not read, such as a route, is not counted with the page. Not asked on a drawn page, which does not carry `icon` or `current` |

## What a report looks like

```
packages/ui/src/components/avatar/avatar.samples.tsx:32:5  read-once
    This <Avatar> is not hidden, and it has no name: only its letters are read. (avatar.md, rule 3)
```

The first line is the place and the name of the rule. The second says what is wrong and where the rule is written.

- **A plain report is certain.** The code can only mean this. The run fails.
- **`(may be)`** depends on something the code does not show, such as a list that comes from a server. Look at it yourself. The run does not fail.

**A clean run is not proof.** It covers fourteen rules, and it does not see the drawn page: a class that changes a height, text on two lines, or what a phone hides.

It follows imports between the files it is given, but not what a framework puts together. So it does not see:

- **What a layout is given.** A heading inside a page that a layout draws as `{children}` is in another file, and the layout's `ShellMain` cannot be held to "no heading of its own" there.
- **What a text becomes.** A `# Title` inside a Markdown text is a heading only once it is drawn.
- **Very long chains of choices.** Past a thousand conditions on one value, or a function or component inside itself again and again, it stops telling the cases apart and reports "may be" at most.

## What to do about a report

1. **Read the rule** it names, in the component's instruction file.
2. **It is right:** fix the code.
3. **The rule is broken on purpose:** make a door. Write a comment on the line above, with the rule's name and your reason:

   ```tsx
   {/* verify-disable-next-line one-main-action -- both answers weigh the same here */}
   <Button>No</Button>
   ```

   Outside an element, use `// verify-disable-next-line …`. For two rules, put a comma between their names. Every run prints the doors and their reasons. A door with no reason, with a wrong name, or that nobody needs any more fails the run.
4. **It is a sample that lines things up,** such as every size of a button: put `data-sample-lineup` on the element around them. This covers `one-main-action` and `same-height`, and only in samples.
5. **The report is false:** do not bend the code to please it. Open an issue with the label `kind:bug`, the place, and why it is false. Until it is fixed, make a door with the reason `false report, #<issue>`.

A **known fault** is a real mistake that waits for its own issue. It is in `research/verifier/known.json`, is printed on every run and does not fail it. When you fix one, take its line out; the run fails until you do. Only the lead agent adds one.

## When a component changes

- **Its height changed:** run `node research/verifier/heights.mjs` and put the new numbers in `research/verifier/table.json`. The code reader takes heights from there.
- **It is new:** the run says that the verifier knows nothing about it. Add it to the same table.

## Blocks

A block names itself on its outer element, `data-8gn1-block="<name>"` (on the button that opens it, when the outer component draws none: see below), and is then held to its composition. The composition is the data file beside the recipe, `packages/ui/src/blocks/<name>/<name>.composition.json`; the verifier holds nothing about any one block. `pnpm verify` also reads every block's own example.

What it cannot count it leaves alone: parts drawn from a list of unknown length, and a part whose kind depends on a value the code does not settle. A block that does not name itself is not checked as a block; its components are still checked one by one.

A block whose outer component draws no element, such as a menu, has its name on the button that opens it. Its data says so with `root.holds`, and the verifier takes the menu around that button as the block. The data can also say "at most so many of these kinds together" (`most`) and "never this kind of item" (a part with option values in `never`). A part that comes `after` another also comes after what that one comes after. It has nothing to keep to when none of them is there, or when they are never on the screen together. A name or a key in the data that the verifier does not know stops the run.

A part that may be left out can still be asked for when the whole has certain option values: a `DialogContent` with `size="lg"` and no `DialogBody` is a "may be", never certain, and silent where something that was not read may hold the body: a component of your own, or `{children}`. A value in an HTML element for text, such as a paragraph or a list item, does not hold it; nor does one in a component the data names (`never_in`), such as a title or a field. A body in a second dialog inside it is that dialog's.

In `ShellActions`, a menu opened by an icon-only button, such as a screen's gear, is the frame's own. It is not reported, and its button is not counted with the page's actions.

`research/verifier/broken-block.tsx` and `broken-settings.tsx` hold the planted faults and the right blocks that must stay silent.

## Plug-ins

A plug-in opens itself to the verifier with a manifest, and proves it with planted faults of its own. The report ends with a part "Plug-ins" that says, for each one, how much of it was opened, whether its proof holds, and whether the installed versions are among those it was proven with. A proof that does not hold fails the run. The format is in [plugin-manifest.md](plugin-manifest.md).

`research/verifier/plugin-fixture/` is a plug-in made up for the verifier's own tests.
