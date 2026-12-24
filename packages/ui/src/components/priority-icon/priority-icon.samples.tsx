import { PriorityIcon } from "./priority-icon";

/** The five priorities, from urgent to none. */
export const priorities = () => (
  <div className="flex items-center gap-4">
    <PriorityIcon priority="urgent" size="lg" />
    <PriorityIcon priority="high" size="lg" />
    <PriorityIcon priority="medium" size="lg" />
    <PriorityIcon priority="low" size="lg" />
    <PriorityIcon priority="none" size="lg" />
  </div>
);

/** The three sizes: small, medium (the default) and large. */
export const sizes = () => (
  <div className="flex items-center gap-4">
    <PriorityIcon priority="high" size="sm" />
    <PriorityIcon priority="high" size="md" />
    <PriorityIcon priority="high" size="lg" />
  </div>
);

/** Next to its name. The icon is hidden from screen readers here, because the word says it. */
export const withName = () => (
  <div className="grid gap-1.5">
    {(["urgent", "high", "medium", "low", "none"] as const).map((p) => (
      <span key={p} className="flex items-center gap-1.5 text-sm text-foreground">
        <PriorityIcon priority={p} aria-hidden /> {{ urgent: "Urgent", high: "High", medium: "Medium", low: "Low", none: "No priority" }[p]}
      </span>
    ))}
  </div>
);
