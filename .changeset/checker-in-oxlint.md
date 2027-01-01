---
"@8gn1/ui": minor
---

The checker now also runs in oxlint, so a new Vite project on TypeScript 7 can check its work: add `"extends": ["./node_modules/@8gn1/ui/oxlint.json"]` to `.oxlintrc.json` and run `npm run lint`. The rules, their words and their lines are the same as with ESLint, and the ESLint setup does not change. This route is new, and oxlint still calls its plugin support "alpha".

`oxlint` is a new optional peer dependency, 1.40 or newer. A project with an older one pinned must update it, or npm refuses to install the package.
