This part is for a project that keeps its own copy of these components, in a folder or in a package of its own inside the project, and wants to use `@8gn1/ui` instead. It is written so that an agent can do the move from this page alone.

If the project never had these components, this is the wrong page. Go to [Get started](https://veraich.github.io/8GN1/start/).

**If you are an agent reading this:** a plain-text copy of this page is at https://veraich.github.io/8GN1/move.md. Do the steps in order. The steps have letters, A to G, so they are not mixed up with steps 1 to 4 of Get started, which this page sends you to twice. Read that page too: https://veraich.github.io/8GN1/start.md. Do not start the checker's reports (G) before the move itself is finished and checked (F).

The aim is a move that no person can see. `@8gn1/ui` 0.1.0 was made from that copy and compared with it picture by picture, so the components look and behave the same. The list below is every difference a client can meet. It was made by comparing the two, name by name and file by file.

## What is the same

- **Every exported name.** All 190 names exported from the package's entry are the same: components, types, helpers, tokens.
- **The two import paths.** The entry, and `styles/theme.css`.
- **The colours, sizes and motion** of the light and dark themes.

## A. Install

Do steps 1 and 2 of Get started. Install the exact version, so the starting point does not move:

```sh
npm install @8gn1/ui@0.1.0
```

Use the project's own package manager (`pnpm add`, `yarn add`). In a workspace, add it to every app that imports the components.

## B. Change the imports

Replace the old package name with `@8gn1/ui` in every import, in code and in CSS. Nothing else in the import changes.

```ts
// before
import { Button, Card } from "<your old package>";
// after
import { Button, Card } from "@8gn1/ui";
```

```css
/* before */
@import "<your old package>/styles/theme.css";
/* after */
@import "@8gn1/ui/styles/theme.css";
```

Find them all first, and count them before and after. The searches on this page use `git grep`, which reads only the files git tracks, so built files and `node_modules` stay out of the results:

```sh
git grep -n "<your old package>"
```

A test that mocks the package by name (`vi.mock("<your old package>")`) needs the new name too.

## C. Remove the set-up the old copy needed

The old copy was read as source code. `@8gn1/ui` is built, so three kinds of set-up are no longer needed. Remove each one you find:

- **A setting that compiles the package**, such as `transpilePackages` in a Next.js config. Take the old name out of the list. Do not add `@8gn1/ui`.
- **A Tailwind `@source` line that points at the old components.** The theme file now carries that line itself. If you leave the old one, nothing breaks, but it points at a folder you are about to delete.
- **A path alias** for the old name in `tsconfig.json`, a bundler config or a test config.

The components that need the browser carry `"use client"` in the built files, so a server-rendering framework treats them as before.

## D. Two attributes have new names

Two attributes the theme uses for motion had a prefix of the old project. They are now:

| Now | What it does |
|---|---|
| `data-8gn1-arrive` | The gentle rise of content that has just arrived |
| `data-8gn1-toast` | The motion of a toast |

The components set these themselves. You only need to act where **your own code** names the old attribute: on an element of your own that should rise in, in a CSS selector, or in a test that finds a toast by it. Search for both endings and rename what is not already `data-8gn1-`:

```sh
git grep -n -e "-arrive" -e "-toast"
```

If you miss one, nothing fails: that element just stops moving, or that test finds nothing. So look at the results one by one.

## E. The third theme is gone

There are two themes now, light and dark. The large-screen theme named `tower` was removed. If your project uses it, these stop working:

- `data-theme="tower"` no longer changes anything.
- The `tower:` variant in a class no longer exists.
- `ThemeName` is `"light" | "dark"`, and `THEMES` has two entries. Code that passes `"tower"` stops type-checking.

Search for the word. If the project does not use it outside the old copy, there is nothing to do. If it does, stop and ask the project's owner: keeping a theme of your own is a decision, not part of this move.

```sh
git grep -n -w "tower"
```

## F. Check the move, then delete the old copy

Run the project's own checks before you delete anything: type-check, tests, build, and its picture tests if it has them. All of them should pass with no picture changed.

Two things can differ, and both are known:

- **A table inside a narrow page.** The frame of `Table` is now `relative`. This fixes a page that scrolled sideways on a phone. A picture of a table can change by nothing at all, or by a scrollbar that is gone.
- **Markdown editor tests that compare exact text.** They depend on the exact version of the editor underneath. If one fails, compare the version of `@milkdown/kit` the project resolved before and after, before you suspect the move.

Anything else that changed is not expected. Do not accept a changed picture to get past it. Say what changed and where.

When the checks pass, delete the old copy and take it out of the workspace and the lock file. Dependencies the project only needed for the old copy, such as the Radix packages, can go too if nothing else imports them. Then run the checks once more.

## G. After the move: the agent's note and the checker

Do steps 3 and 4 of Get started now. They are their own piece of work, apart from the move:

- **Step 3** replaces whatever the project's agents read before about the components. The instruction files in the package are the ones that match the code.
- **Step 4**, the checker, will report on interface code written before it existed. That is expected and it is not caused by the move. Do not fix the reports in the same change as the move, and do not switch rules off to make them quiet. Count the reports for each rule, tell the project's owner, and fix them as planned work.

## What to report when you are done

Say the result first, then what you could not check:

- how many imports changed, and in how many files;
- which of the three kinds of set-up you found and removed;
- how many places named the two attributes, and how many named the third theme;
- the project's checks, each with pass or fail, and any picture that changed;
- how many reports the checker gives for each rule;
- anything on this page that was wrong, missing or unclear. That last one matters most to us: [open an issue](https://github.com/vEraICH/8GN1/issues).
