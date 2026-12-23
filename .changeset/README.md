# Changesets

Every pull request that changes what users of `@8gn1/ui` get carries a changeset: a small file in this folder that says which bump the change needs and gives one line for the change notes.

Add one with:

```
pnpm changeset
```

Or write the file by hand:

```
---
"@8gn1/ui": patch
---

Button: fix the focus ring in the dark theme
```

## Which bump

While the version starts with 0:

- `patch`: a fix that changes nothing a client relies on.
- `minor`: anything new, and anything that changes a component's look, its options or its markup. A minor bump may break clients, so it comes with an upgrade note.

Docs-only and test-only changes need no changeset.

## Releasing

The lead agent opens a release pull request from `develop` into `main` with the version bump and the updated changelog. The owner merges it, publishes and tags. Agents never publish.
