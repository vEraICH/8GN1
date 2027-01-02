<img alt="" src="https://raw.githubusercontent.com/vEraICH/8GN1/main/assets/brand/png/tile-180.png" width="72" height="72">

# @8gn1/ui

**What tomorrow is built on.** The component package of [8GN1](https://github.com/vEraICH/8GN1), an agent-first design system for React.

It ships with its **design harness**: the instructions, checks and proofs that let an agent build a screen right the first time. [What a design harness is](https://8gn1.dev/harness/).

See every component live: [the catalogue](https://8gn1.dev).

**8GN1 is pre-alpha.** Names, looks and options can still change from one version to the next.

## Install

```sh
npm install @8gn1/ui
```

It needs React 18.3 or 19 and Tailwind CSS 4. In one of your CSS files, after Tailwind:

```css
@import "@8gn1/ui/styles/theme.css";
```

That is all the styling set-up there is. The theme also tells Tailwind where the components are.

## For agents

Read this file before writing interface code:

```text
node_modules/@8gn1/ui/dist/components/index.md
```

It lists every component in its group, where its instruction file is, and how to check your work. Each component's instruction file is beside its code: `dist/components/<name>/<name>.md`.

## What is in it

- 39 React components for work screens, built on the browser's own dialog and popover and on Tailwind CSS 4.
- Two themes, light and dark, switched with `data-theme="dark"` on the `<html>` element.
- One brand colour, `--brand-accent`, that a client sets.
- An instruction file for every component, written for agents.
- A checker, for oxlint and for ESLint.

## Check your work

The checker runs in oxlint or in ESLint. It reports code that breaks the components' rules and says what to do instead: how components are styled, and seven mistakes that are easy to miss, such as an icon button with no name. About half of all the rules are about meaning, and no linter sees those.

On TypeScript 7, such as in a new Vite project, add the `extends` line to `.oxlintrc.json` and run `npx oxlint`:

```json
{
  "extends": ["./node_modules/@8gn1/ui/oxlint.json"]
}
```

On TypeScript 5 or 6.0, with ESLint:

```sh
npm install --save-dev eslint @typescript-eslint/parser
```

```js
// eslint.config.mjs
import eightGenFirst from "@8gn1/ui/lint";
export default [...eightGenFirst];
```

```sh
npx eslint .
```

How to read a message and how to break a rule on purpose: the "Check your work" part of `dist/components/index.md`, or [Get started](https://8gn1.dev/start/).

## More

- [Accessibility: what is tested and what is missing](https://github.com/vEraICH/8GN1/blob/main/ACCESSIBILITY.md)
- [Design reference](https://github.com/vEraICH/8GN1/blob/main/packages/ui/Design.md)
- [Report a bug or an instruction that led an agent wrong](https://github.com/vEraICH/8GN1/issues)

## Licence

MIT. Third-party notices: https://github.com/vEraICH/8GN1/blob/main/THIRD-PARTY-NOTICES.md
