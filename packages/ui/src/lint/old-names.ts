// The names that 0.2.0 took out of the theme. The borrowed rules already report them, as they report any name that
// makes no CSS, but they can only guess what was meant: for `text-foreground-2` they say "text-foreground". This gives
// those reports the new name. It adds no report of its own, so a client whose theme has one of these names hears nothing.
import type { Rule } from "eslint";

/** Each of Tailwind's sizes, with the step of the ladder that has its size, or else the nearest. */
const STEPS: Record<string, [step: string, same: boolean]> = {
  xs: ["caption", true], sm: ["small", true], base: ["body", true], lg: ["title", true], xl: ["title", false], "2xl": ["heading", true],
  "3xl": ["heading", false], "4xl": ["heading", false], "5xl": ["heading", false], "6xl": ["heading", false], "7xl": ["heading", false], "8xl": ["heading", false], "9xl": ["heading", false],
};

/** What to write in place of an old name, with its variants and its `!` kept. `null` for every other name. */
export function insteadOf(token: string): string | null {
  // The variants, the `!` in front or behind, the name, and what stands behind a `/`.
  const [, variants = "", front = "", name = "", mod = "", back = ""] = /^(.*:)?(!?)([^:/!]+)(\/[^:!]+)?(!?)$/.exec(token) ?? [];
  const write = (other: string) => `"${variants}${front}${other}${mod}${back}"`;
  const size = /^text-(.+)$/.exec(name)?.[1];
  if (size && Object.hasOwn(STEPS, size)) {
    const [step, same] = STEPS[size]!;
    return `Write ${write(`text-${step}`)}${same ? "" : ", the nearest step of the ladder"}.`;
  }
  const grey = /^(.+)-foreground-2$/.exec(name)?.[1];
  // A role is a colour and a weight, and takes no `/70`. With anything around the name, such as `hover:` or `!`, it
  // would change the weight too, there or by force.
  if (grey === "text" && token !== name) return `Write ${write("text-foreground")}, or ${write("text-muted")} for supporting text.`;
  if (grey === "text") return `Write ${write("role-default")}, or ${write("role-subtle")} for supporting text.`;
  if (grey) return `Write ${write(`${grey}-muted`)}.`;
  if (name === "shadow-raised") return `Leave it out: what lies on the page has a border, "border border-border", and no shadow.`;
  if (name === "never-compact") return `Put <Density value="comfortable"> around the part.`;
  return null;
}

/** The same rule, whose report on an old name says what to write instead. */
export function namingTheNew(rule: Rule.RuleModule): Rule.RuleModule {
  return {
    ...rule,
    create(context) {
      const note: string = (context.settings as any)?.shadcn?.note ?? "";
      const report = (descriptor: any) => {
        const token: string = descriptor.data?.className ?? "";
        const instead = insteadOf(token);
        if (!instead) return context.report(descriptor);
        const message = `"${token}" left the theme in 0.2.0, so no CSS is generated for it. ${instead}`;
        context.report({ node: descriptor.node, message: note ? `${message} ${note}` : message });
      };
      return rule.create(Object.create(context, { report: { value: report } }));
    },
  };
}
