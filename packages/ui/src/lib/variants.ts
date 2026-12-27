/** One component's choices: for each option, the class names of each of its values. */
type Choices = Record<string, Record<string, string>>;

/** What a caller may pass: for each option, one of its values, or nothing for the default. */
export type VariantsOf<C extends Choices> = { [K in keyof C]?: keyof C[K] | null };

/**
 * Builds the function that picks a component's class names by its options.
 *
 *   const buttonVariants = variants("inline-flex", { size: { sm: "control-sm", md: "control-md" } }, { size: "md" });
 *   buttonVariants({ size: "sm" })  // "inline-flex control-sm"
 *   buttonVariants()                // "inline-flex control-md"
 *
 * It joins and does nothing more. A caller's own `className` is merged afterwards, with `cn`.
 */
export function variants<C extends Choices>(base: string, choices: C, defaults: { [K in keyof C]: keyof C[K] }) {
  return (chosen: VariantsOf<C> = {}): string => {
    const parts = [base];
    for (const option of Object.keys(choices) as (keyof C)[]) {
      const value = chosen[option] ?? defaults[option];
      const classes = choices[option]![value as string];
      if (classes) parts.push(classes);
    }
    return parts.join(" ");
  };
}
