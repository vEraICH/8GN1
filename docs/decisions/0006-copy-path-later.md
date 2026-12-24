# Decision 6: the copy path waits for 0.2.0

24 December 2026. Work package 8. Decided by the owner.

## Decision

Version 0.1.0 ships one way to take 8GN1: the npm package. The copy path, for people who want to own the source, moves to 0.2.0.

## Why

- The copy path that was first approved is a `registry.json` file in the format of another project's command-line tool. A client would copy a component by running that tool, by its name. On the same day the owner decided that nothing a client reads or types while using 8GN1 should name another project (decision 4, "One name for a client").
- The owner wants the system to settle before it opens up. A copied component is outside our promise from the moment it is copied.
- Nothing in 0.1.0 needs it. The first client takes the package.

## What this changes

- The phase 1 design said a build, a published package and a copy path. Phase 1 now ends with the first two.
- The release of 0.1.0 no longer waits for work package 8.

## For 0.2.0

Two ways were on the table and neither is chosen yet:

- **Our own small command**, which copies a component's source out of the installed package. No other name appears.
- **The registry format**, as first approved: the standard that tools and agents already know.

They can be offered together. The first design's open question still stands too: whether the theme can travel the same way as a single component.
