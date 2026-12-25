---
"@8gn1/ui": patch
---

From the first project that moved to the package.

- **The theme is one line.** `@import "@8gn1/ui/styles/theme.css";` is the whole styling set-up: the theme already brought Tailwind in, so the separate `@import "tailwindcss";` was never needed. Leaving it in place changes nothing you can see.
- **Rules for every screen ship in the package.** `dist/components/rules.md` holds what is true for every component: sizes count from 15 pixels, colour says what something is, no monospace. The index points at it first. Also at `@8gn1/ui/docs/rules.md`.
- **The rich editor's helpers have an import path:** `richSerialize`, `richRoundTrips` and `richProfileFor` from `@8gn1/ui/rich-markdown`, so a test no longer reads a built file by its path.
- **The checker prints the real path to the instruction files,** worked out from where the package is installed. In a workspace with several apps the old fixed path was wrong.
- **The index says when the checker needs a file of its own** (a build that runs the linter, as Next.js 15 does, or a project with older interface code), what "Definition for rule … not found" means there, and that the checker needs TypeScript 5 or 6.0.
