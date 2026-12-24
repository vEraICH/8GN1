// Lint for this repository: the checker's own policy, run on what agents copy (the samples) and on our own
// app (the catalogue). See docs/decisions/0004-checker.md.
import tsParser from "@typescript-eslint/parser";
import eightGenFirst from "./packages/ui/src/lint/index.ts";

export default [
  { ignores: ["**/dist/**", "**/node_modules/**", "packages/ui/.source/**", "packages/ui/screenshots/**"] },
  ...eightGenFirst.map((block) => ({
    ...block,
    files: ["packages/ui/src/components/**/*.samples.tsx", "apps/catalogue/src/**/*.{ts,tsx}"],
    settings: {
      shadcn: {
        ...block.settings.shadcn,
        // Inside this repository a sample imports its component from the folder beside it, not from the package.
        componentImports: ["^@8gn1/ui(/|$)", "^\\.\\.?/"],
      },
    },
  })),
];
