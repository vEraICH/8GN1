import { useEffect, type ReactNode } from "react";
import { Card, CardContent } from "@8gn1/ui";
import { STATUS_LABEL, type Status } from "./lib";

export const linkClass = "text-primary underline-offset-2 hover:underline";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Another Coffee`;
  }, [title]);
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="min-w-0 break-words text-xl font-semibold text-foreground">{title}</h1>
      {children}
    </header>
  );
}

const DOT: Record<Status, string> = { active: "bg-ok", "on-hold": "bg-warn", ended: "bg-muted" };

export function StatusLabel({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-foreground">
      <span aria-hidden className={`size-2 rounded-full ${DOT[status]}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card>
      <CardContent className="pt-3.5">
        <dl>
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="text-2xl font-semibold tabular-nums text-foreground">{value}</dd>
          {hint ? <dd className="text-xs text-muted">{hint}</dd> : null}
        </dl>
      </CardContent>
    </Card>
  );
}

/** The figures of a chart as text, for anyone who cannot see it. */
export function ChartText({ rows }: { rows: { key: string; label: string; valueLabel: string }[] }) {
  return (
    <ul className="sr-only">
      {rows.map((r) => (
        <li key={r.key}>
          {r.label}: {r.valueLabel}
        </li>
      ))}
    </ul>
  );
}
