// The checker's second door: the same rules, as a JavaScript plugin for oxlint. A project on TypeScript 7 lints
// with oxlint, which needs no parser of ours. A client does not name this file. They extend the `oxlint.json` at
// the package's root, which loads it (see scripts/gen-oxlint.mjs).
//
// An oxlint config that extends another does not get its `settings`, and without them faults pass with no
// message. So every rule sets them for itself, and a client's own `settings.shadcn` still wins, key by key.
import type { Rule } from "eslint";
import { plugin as policy, settings } from "./policy";

function withSettings(rule: Rule.RuleModule): Rule.RuleModule {
  return {
    ...rule,
    create(context) {
      const own = context.settings as { shadcn?: object };
      const value = { ...own, shadcn: { ...settings.shadcn, ...own?.shadcn } };
      return rule.create(Object.create(context, { settings: { value } }));
    },
  };
}

// The name is what the rules are reported under.
const plugin = {
  meta: { name: "8gn1" },
  rules: Object.fromEntries(Object.entries(policy.rules as Record<string, Rule.RuleModule>).map(([name, rule]) => [name, withSettings(rule)])),
};

export default plugin;
