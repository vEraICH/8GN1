**If you are an agent reading this:** a plain-text copy of this page is at https://8gn1.dev/start.md. Find your situation in the first part, follow its route, and finish with the report the route asks for. The two routes for a new project were tried on 2 January 2027 with the package of 0.2.0, just before it came out.

## Which situation is this?

Look at the project's files before you change anything.

| What you find | Route |
|---|---|
| An empty folder, or no `package.json` | **A new project**, below |
| A React project with no component library | **An existing project**, below |
| A project with its own copy of these very components | [Moving to the package](https://8gn1.dev/move/), plain text at https://8gn1.dev/move.md |
| A project built on another component library | Not covered yet. Stop and tell the project's owner |
| A project that does not use React | 8GN1 does not fit. Stop and tell the project's owner |

A project has a component library when `package.json` depends on one, or when a folder of ready-made buttons, dialogs and fields was generated into it. A few components the project wrote for itself do not count.

## What 8GN1 needs

| Needs | Why |
|---|---|
| React 18.3 or 19 | The components |
| Tailwind CSS 4 | The components are styled with its classes. Version 3 does not work |
| TypeScript 5, 6.0 or 7 | The components and their types |
| A linter, for the checker: oxlint 1.80 or later, or ESLint 9.30 or later | It runs in either, with the same rules. oxlint runs beside any of the three. ESLint needs TypeScript 5 or 6.0 |

## A new project

**1. Create it**, if nothing is there yet. If the owner did not say which framework, ask. Both of these were tried:

```sh
# Next.js 16: comes with Tailwind CSS 4, ESLint and TypeScript 5. Nothing to add.
npx create-next-app@latest my-app --ts --tailwind --eslint --app

# Vite: comes with oxlint and TypeScript 7. Needs Tailwind CSS, below.
npm create vite@latest my-app -- --template react-ts
```

**2. With Vite only, add Tailwind.** A project made by its template today has none.

```sh
npm install tailwindcss @tailwindcss/vite
```

Add Tailwind to `vite.config.ts`:

```ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```

Keep the template's TypeScript 7 and its linter, oxlint. The checker runs in it: in step 4 below, take the oxlint route.

**3. Empty the template's own styling.** The template's CSS file sets its own colours, text size and `body` rule. Left in place, they fight the theme. In a new project, replace the whole file with the one line of step 2 below, and delete the template's sample page and its CSS. Until that page is gone, the checker reports its class names.

**4. Do the four steps** below, in order.

**5. Build a first page** from the components, following the index from step 3. A small one is enough: a card with a field and a button.

**6. Know that it worked.** All of these, not some:

- the type-check passes;
- the checker reports nothing: `npm run lint` with Vite, `npx eslint .` with Next.js;
- the build passes;
- you opened the page and it is styled: the button has a background, the card has a border. A page that builds but shows bare text means step 2 was missed.

**7. Report:** which framework and versions, what you added or removed, the four results above, and anything on this page that was wrong, missing or unclear.

## An existing project

The aim is to set 8GN1 up beside the code that is there, without rewriting it.

**1. Look first, change nothing.** Find and write down:

- the versions of React, Tailwind CSS and TypeScript, and which linter reads the TypeScript: oxlint, ESLint or none;
- where the project's global CSS is, and whether it sets a text size on `html` or rules on `body`.

**2. Stop if one of these is true,** and tell the owner. Each is a decision, not a step:

- **React below 18.3.**
- **Tailwind CSS 3.** Moving to version 4 changes the whole project and is its own piece of work.

**3. Know what the theme does to pages that are already there.** Importing the theme is not invisible. Take a picture of two or three existing pages before step 2 below, and again after.

- **`body`** gets the theme's background, text colour and font, unless the project sets its own on `body` later in the CSS.
- **The root text size becomes 15 pixels.** Every size in the components counts from that. If the project sets its own size on `html`, one of the two loses: either the old pages change size, or the components come out larger or smaller than designed. Do not pick. Report which one happened.
- **If the project had no Tailwind,** adding it brings Tailwind's base reset: headings, lists, buttons and margins lose the browser's own styling wherever the project did not style them itself.
- **Tailwind's own text sizes stop working.** `text-sm`, `text-lg` and the rest make no CSS, so words on the old pages change size, and `@apply text-sm` stops the build. To keep them, set each one in an `@theme` of the project's own, after the theme's line.

If the pictures changed, show the owner before you go on. Accepting a changed page is the owner's decision.

**4. Do the four steps** below, in order. In step 2, put the theme's line at the top of the project's global CSS, after its Tailwind import if it has one, and keep what is there.

**5. Leave the old interface code alone.** Build new screens with 8GN1. Replacing old buttons and dialogs is planned work, piece by piece, not part of setting up.

**6. The checker will report on code written before it existed.** That is expected, and the count can be large: the first project that moved to 8GN1 had 1,715 reports in 138 files. Give the checker a file of its own, as step 4 below says, so the project's own lint and its build are not affected. Do not fix those reports in the same change, and do not switch rules off to make them quiet. Count the reports for each rule and give the count to the owner.

**7. Know that it worked:** the project's own checks pass as before; one new small page built from the components is styled; the pictures from step 3 are the same, or the owner has seen the difference.

**8. Report:** what you found in step 1, anything that stopped you, what changed in the pictures, the checker's count for each rule, and anything on this page that was wrong, missing or unclear.

## 1. Install the package

The components, their instruction files and the checker come together.

```sh
npm install @8gn1/ui
```

Use the project's own package manager. It works with any React framework.

## 2. Import the theme

One line, in one CSS file. This is all the styling set-up there is: the theme brings Tailwind in itself and tells it where the components are.

```css
@import "@8gn1/ui/styles/theme.css";
```

If the file already has `@import "tailwindcss";`, as a project that used Tailwind before does, leave it and put the theme's line after it. Having both lines costs a quarter of a kilobyte. The theme's line comes last, because it takes Tailwind's own text sizes away.

There are two themes, light and dark. Light is the default. For dark, set `data-theme="dark"` on the `<html>` element.

Your brand colour is one value. Set `--brand-accent` on `<html>` and every component follows, in both themes.

The theme names two fonts, Inter for text and Space Grotesk for headings, and does not ship them. Without them the page uses the device's own font, which is fine. To use them, load them the way your framework loads fonts.

## 3. Point your agent at the index

One file lists every component in its group, where its instructions are and how to check the work:

```text
node_modules/@8gn1/ui/dist/components/index.md
```

Add a line to the note your agent reads when it starts, such as `AGENTS.md`. If the file exists, add to it and keep what is there:

```text
Before you write interface code, read node_modules/@8gn1/ui/dist/components/index.md.
```

**In a workspace with several apps,** the package is not in the root `node_modules`. It is in the `node_modules` of the app that depends on it, for example `apps/web/node_modules/@8gn1/ui/`. Write that path in the note. To find it, run this in the app's folder:

```sh
node -p "require.resolve('@8gn1/ui/package.json')"
```

The checker's messages print the short path too. Read them as starting from that app's folder.

## 4. Check your work

{{check}}

### When the checker needs a file of its own

Put the checker in its own file, not in the project's own lint config, when either of these is true:

- **The build runs the linter.** Next.js 15 and earlier do. Every report then fails `next build`, and with it a deploy. Next.js 16 does not lint in a build.
- **The project has interface code from before 8GN1.** The checker will report on it, and those reports should not stop the project's own lint.

```js
// eslint.8gn1.config.mjs
import eightGenFirst from "@8gn1/ui/lint";

export default [...eightGenFirst];
```

```sh
npx eslint -c eslint.8gn1.config.mjs .
```

With oxlint, the file is `oxlint.8gn1.json`, and it holds only this:

```json
{
  "extends": ["./node_modules/@8gn1/ui/oxlint.json"]
}
```

```sh
npx oxlint -c oxlint.8gn1.json
```

Tried in a Next.js 15.5 project: with the checker in the project's own config, one report failed the build; in its own file, the build passed and the command above gave the report.

Run this way with ESLint, the checker knows only its own rules. A comment in old code that switches off some other rule, such as `// eslint-disable-next-line react-hooks/exhaustive-deps`, is then reported as "Definition for rule … not found". Those lines are not reports of the checker. Leave them out of any count, and leave the comments in place: the project's own lint still needs them.

## Not covered yet

- **Moving from another component library.** There is no route for it. It will get its own page.
- **Frameworks other than Next.js and Vite.** The four steps are the same; the commands of the two routes were only tried on those two.

Something wrong, missing or unclear on this page? [Open an issue](https://github.com/vEraICH/8GN1/issues). That is the report we want most.
