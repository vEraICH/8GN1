import { PriorityIcon } from "./priority-icon";

const row = { display: "flex", alignItems: "center", gap: 16 } as const;

/** The five priorities, from urgent to none. */
export const priorities = () => (
  <div style={row}>
    <PriorityIcon priority="urgent" size="lg" />
    <PriorityIcon priority="high" size="lg" />
    <PriorityIcon priority="medium" size="lg" />
    <PriorityIcon priority="low" size="lg" />
    <PriorityIcon priority="none" size="lg" />
  </div>
);

/** The three sizes: small, medium (the default) and large. */
export const sizes = () => (
  <div style={row}>
    <PriorityIcon priority="high" size="sm" />
    <PriorityIcon priority="high" size="md" />
    <PriorityIcon priority="high" size="lg" />
  </div>
);

/** Next to its name. The icon is hidden from screen readers here, because the word says it. */
export const withName = () => (
  <div style={{ display: "grid", gap: 6 }}>
    {(["urgent", "high", "medium", "low", "none"] as const).map((p) => (
      <span key={p} className="text-sm text-foreground" style={{ ...row, gap: 6 }}>
        <PriorityIcon priority={p} aria-hidden /> {{ urgent: "Urgent", high: "High", medium: "Medium", low: "Low", none: "No priority" }[p]}
      </span>
    ))}
  </div>
);
