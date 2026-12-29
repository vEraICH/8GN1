// Lint for this repository: the checker's own policy, run on what agents copy (the samples) and on our own
// app (the catalogue). See docs/decisions/0004-checker.md.
import tsParser from "@typescript-eslint/parser";
import eightGenFirst from "./packages/ui/src/lint/index";

export default [
  { ignores: ["**/dist/**", "**/dist-single/**", "**/.astro/**", "**/node_modules/**", "packages/ui/.source/**", "packages/ui/screenshots/**"] },
  ...eightGenFirst.map((block) => ({
    ...block,
    files: ["packages/ui/src/components/**/*.samples.tsx", "packages/plugin-*/src/**/*.samples.tsx", "apps/catalogue/src/**/*.{ts,tsx}"],
    settings: {
      shadcn: {
        ...block.settings.shadcn,
        // Inside this repository a sample imports its component from the folder beside it, not from the package.
        componentImports: [...block.settings.shadcn.componentImports, "^\\.\\.?/"],
      },
    },
  })),
  // The catalogue's shell has its own stylesheet (apps/catalogue/src/site/site.css): 8GN1 has no large
  // headlines, bands or stages yet. Its class names are not Tailwind's, so this one check is off for the
  // shell's files, and only there. Every other check stays on. See docs/decisions/0005-catalogue-site.md.
  { files: ["apps/catalogue/src/site/**/*.{ts,tsx}"], rules: { "8gn1/no-unknown-classes": "off" } },
];
