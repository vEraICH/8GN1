# @8gn1/ui

The component package of [8GN1](https://github.com/vEraICH/8GN1), an agent-first design system for React.

Not released yet. There is nothing to install until version 0.1.0.

## What is in it

- React components built on Radix primitives and Tailwind CSS v4.
- Three themes: light, dark, and tower for wall displays, switched with a `data-theme` attribute.
- One brand accent variable, `--brand-accent`, that a client overrides.

See [Design.md](Design.md) for the tokens and the components as they stand.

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
