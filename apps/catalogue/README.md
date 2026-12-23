# 8GN1 catalogue

Every component, rendered live with the real code and theme, beside its instructions for agents.

A component appears here as soon as its folder in `packages/ui/src/components/` has both a `<name>.samples.tsx` and a `<name>.md`. Nothing in this app names a component.

```
pnpm --filter @8gn1/catalogue dev       work on it
pnpm --filter @8gn1/catalogue build     build the static site into apps/catalogue/dist
```

The page itself is built only from 8GN1 components.
