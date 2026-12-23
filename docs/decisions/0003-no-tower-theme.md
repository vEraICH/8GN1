# Decision 3: no tower theme

23 December 2026. Decided by the owner. Done in task #36.

## Decision

8GN1 ships two themes, light and dark. The tower theme that came across with the components is removed.

## What tower was

A third theme for wall displays: the dark theme with a larger root font size (19px against 15px), slightly higher contrast and a lighter accent.

## Why it goes

- The first client does not use it. Nothing outside the component package set it.
- A theme for one kind of screen is not something most design systems carry, and every theme multiplies what has to be tested, documented and kept right: one third fewer screenshots per sample without it.

## If it is needed again

A client can get the same effect without a theme in 8GN1: set a larger root font size and override the few colour variables tower changed. Those were `--background`, `--sidebar`, `--foreground`, `--foreground-2`, `--muted`, `--border`, `--border-strong` and `--brand-accent`.
