// The checker's policy: what each 8GN1 component accepts through `className`, as an ESLint config.
//
// In a client project, in eslint.config.mjs:
//
//   import eightGenFirst from "@8gn1/ui/lint";
//   export default [...eightGenFirst];
//
// It needs `eslint` and `@typescript-eslint/parser` installed. They are optional peer dependencies of this
// package: a project that does not lint installs neither.
//
// For a project that lints with oxlint, see ./oxlint.ts. What both check is in ./policy.ts.
import type { Linter } from "eslint";
import tsParser from "@typescript-eslint/parser";
import { plugin, ruleEntries, settings } from "./policy";

export { contracts } from "./policy";

const files = ["**/*.{js,jsx,ts,tsx}"];

/** The config. Spread it into the array an ESLint config file exports. */
const config: Linter.Config[] = [
  {
    name: "8gn1/policy",
    files,
    languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "8gn1": plugin },
    settings,
    rules: ruleEntries,
  },
];

export { plugin as rules };
export default config;
