**If you are an agent reading this:** a plain-text copy of this page is at https://veraich.github.io/8GN1/start.md. Find your situation in the first part, follow its route, and finish with the report the route asks for. Tried on 25 December 2026 with `@8gn1/ui` 0.1.0.

## Which situation is this?

Look at the project's files before you change anything.

| What you find | Route |
|---|---|
| An empty folder, or no `package.json` | **A new project**, below |
| A React project with no component library | **An existing project**, below |
| A project with its own copy of these very components | [Moving to the package](https://veraich.github.io/8GN1/move/), plain text at https://veraich.github.io/8GN1/move.md |
| A project built on another component library | Not covered yet. Stop and tell the project's owner |
| A project that does not use React | 8GN1 does not fit. Stop and tell the project's owner |

A project has a component library when `package.json` depends on one, or when a folder of ready-made buttons, dialogs and fields was generated into it. A few components the project wrote for itself do not count.

## What 8GN1 needs

| Needs | Why |
|---|---|
| React 18.3 or 19 | The components |
| Tailwind CSS 4 | The components are styled with its classes. Version 3 does not work |
| ESLint 9.30 or later | The checker. Tried with 9.39 and 10.17 |
| TypeScript 5 or 6.0 | The checker's parser does not run on TypeScript 7. The components themselves do not mind |

## A new project

**1. Create it**, if nothing is there yet. If the owner did not say which framework, ask. Both of these were tried:

```sh
# Next.js: comes with Tailwind CSS 4, ESLint and TypeScript 5. Nothing to add.
npx create-next-app@latest my-app --ts --tailwind --eslint --app

# Vite: needs the three changes below.
npm create vite@latest my-app -- --template react-ts
```

**2. With Vite only, three changes.** A project made by its template today has no Tailwind, TypeScript 7 and another linter.

```sh
npm install tailwindcss @tailwindcss/vite
npm install --save-dev typescript@~6.0
```

Add Tailwind to `vite.config.ts`:

```ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [react(), tailwindcss()] });
```

The template's `lint` script runs another linter. It cannot run the checker, so the checker gets ESLint in step 4. Keep the other linter or remove it; say which you did.

**3. Empty the template's own styling.** The template's CSS file sets its own colours, text size and `body` rule. Left in place, they fight the theme. In a new project, replace the whole file with the two lines of step 2 below, and delete the template's sample page and its CSS.

**4. Do the four steps** below, in order.

**5. Build a first page** from the components, following the index from step 3. A small one is enough: a card with a field and a button.

**6. Know that it worked.** All of these, not some:

- the type-check passes;
- `npx eslint .` prints nothing;
- the build passes;
- you opened the page and it is styled: the button has a background, the card has a border. A page that builds but shows bare text means step 2 was missed.

**7. Report:** which framework and versions, what you added or removed, the four results above, and anything on this page that was wrong, missing or unclear.

## An existing project

The aim is to set 8GN1 up beside the code that is there, without rewriting it.

**1. Look first, change nothing.** Find and write down:

- the versions of React, Tailwind CSS and TypeScript, and whether there is an ESLint config;
- where the project's global CSS is, and whether it sets a text size on `html` or rules on `body`.

**2. Stop if one of these is true,** and tell the owner. Each is a decision, not a step:

- **React below 18.3.**
- **Tailwind CSS 3.** Moving to version 4 changes the whole project and is its own piece of work.
- **TypeScript 7.** The components work. The checker does not run. The owner chooses: TypeScript 6.0, or no checker for now.

**3. Know what the theme does to pages that are already there.** Importing the theme is not invisible. Take a picture of two or three existing pages before step 2 below, and again after.

- **`body`** gets the theme's background, text colour and font, unless the project sets its own on `body` later in the CSS.
- **The root text size becomes 15 pixels.** Every size in the components counts from that. If the project sets its own size on `html`, one of the two loses: either the old pages change size, or the components come out larger or smaller than designed. Do not pick. Report which one happened.
- **If the project had no Tailwind,** adding it brings Tailwind's base reset: headings, lists, buttons and margins lose the browser's own styling wherever the project did not style them itself.

If the pictures changed, show the owner before you go on. Accepting a changed page is the owner's decision.

**4. Do the four steps** below, in order. In step 2, add the two lines at the top of the project's global CSS and keep what is there.

**5. Leave the old interface code alone.** Build new screens with 8GN1. Replacing old buttons and dialogs is planned work, piece by piece, not part of setting up.

**6. The checker will report on code written before it existed.** That is expected. Do not fix those reports in the same change, and do not switch rules off to make them quiet. Count the reports for each rule and give the count to the owner.

**7. Know that it worked:** the project's own checks pass as before; one new small page built from the components is styled; the pictures from step 3 are the same, or the owner has seen the difference.

**8. Report:** what you found in step 1, anything that stopped you, what changed in the pictures, the checker's count for each rule, and anything on this page that was wrong, missing or unclear.

## 1. Install the package

The components, their instruction files and the checker come together.

```sh
npm install @8gn1/ui
```

Use the project's own package manager. It works with any React framework.

## 2. Import the theme

In one CSS file, after Tailwind. This is all the styling set-up there is: the theme also tells Tailwind where the components are.

```css
@import "tailwindcss";
@import "@8gn1/ui/styles/theme.css";
```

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

## 4. Check your work

{{check}}

## Not covered yet

- **Moving from another component library.** There is no route for it. It will get its own page.
- **Frameworks other than Next.js and Vite.** The four steps are the same; the commands of the two routes were only tried on those two.

Something wrong, missing or unclear on this page? [Open an issue](https://github.com/vEraICH/8GN1/issues). That is the report we want most.
