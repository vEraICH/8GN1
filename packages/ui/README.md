# @8gn1/ui

The component package of [8GN1](https://github.com/vEraICH/8GN1), an agent-first design system for React.

Not released yet. There is nothing to install until version 0.1.0.

## What is in it

- React components built on Radix primitives and Tailwind CSS v4.
- Two themes, light and dark, switched with a `data-theme` attribute.
- One brand accent variable, `--brand-accent`, that a client overrides.

See [Design.md](Design.md) for the tokens and the components as they stand.

## Check your work

The package ships a checker: an ESLint config, `@8gn1/ui/lint`, that reports code which breaks the components' rules and says what to do instead. It checks part of the rules: how components are styled, and six mistakes that are easy to miss, such as an icon button with no name. About half of all the rules are about meaning, and no linter sees those.

How to set it up, run it and break a rule on purpose: [Check your work](src/components/index.md#check-your-work). In an installed package, the same text is in `node_modules/@8gn1/ui/dist/components/index.md`.

## Working on it

```
pnpm install
pnpm --filter @8gn1/ui build
pnpm --filter @8gn1/ui typecheck
pnpm --filter @8gn1/ui test
```

Read [AGENTS.md](../../AGENTS.md) first.

## Licence

MIT. Third-party notices are in [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md).
