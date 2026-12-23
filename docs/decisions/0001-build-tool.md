# Decision 1: build `@8gn1/ui` with tsdown

23 December 2026. Made in task #14.

## Decision

The package is built with [tsdown](https://tsdown.dev), in unbundled mode, to JavaScript modules with TypeScript type files.

## What the build has to do

1. Keep one output file per source file, so each component has its own import path.
2. Keep the `"use client"` marker at the top of the files that carry it.
3. Produce type files next to the JavaScript.
4. Copy the theme stylesheet into the output unchanged.

## What was tried

tsdown 0.23.11, on Node 22, with a placeholder component that carries `"use client"`.

| Requirement | Result |
|---|---|
| One file per source file | Yes, with `unbundle: true` |
| `"use client"` kept | Yes, it is the first line of the built file. The build prints a warning that directives "may not be preserved when bundling"; in unbundled mode it is preserved |
| Type files | Yes, with `dts: true` |
| Stylesheet copied | Yes, with the `copy` option |
| Installs and resolves in a fresh project | Yes: the root import, the per-component path and the stylesheet path all resolve, under both the `Bundler` and `NodeNext` TypeScript settings |

## Why tsdown

- It met all four requirements with a ten-line config.
- It is actively released (0.23.11 on 19 December 2026).

## What was not tried

- tsup, the other common choice, was not run. It could likely do the same job. It was not needed once tsdown passed.
- The real components. They include a large dependency loaded on demand (the Markdown editor) and files that import each other. Extraction will show whether the config needs more.
- tsdown is still below version 1.0, so its options may change. The version is pinned in the lockfile.

## Other choices made here

- TypeScript 5, the same major version the source package uses, so type-checking behaves the same after extraction.
- The per-component export uses the pattern `./components/*` mapped to `dist/components/*/*.js`. The `*` appears twice on purpose: the folder and the file share the component's name.
