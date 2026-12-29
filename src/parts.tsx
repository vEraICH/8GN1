import { useState, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { Badge, Button, PeoplePicker, PriorityIcon } from "@8gn1/ui";
import { PRIORITY_NAME, STAGE_NAME, formatDay, isLate, type Priority, type Stage, type Task } from "./model";
import { useApp } from "./store";

/** A button a thumb can hit: taller on a phone, the library's own size elsewhere. */
export function TapButton(props: Omit<ComponentProps<typeof Button>, "className">) {
  // eslint-disable-next-line 8gn1/no-restyle -- the team works on phones in a boiler room; the largest size is 26px tall, too small to tap
  return <Button {...props} className="max-sm:h-12" />;
}

export function PageTitle({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-lg font-semibold text-foreground">{children}</h1>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="rounded-sm font-medium text-foreground underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </a>
  );
}

export function PriorityLabel({ priority }: { priority: Priority }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span aria-hidden className="inline-flex">
        <PriorityIcon priority={priority} />
      </span>
      {PRIORITY_NAME[priority]}
    </span>
  );
}

export function StageBadge({ stage }: { stage: Stage }) {
  if (stage === "done") return <Badge variant="done">{STAGE_NAME.done}</Badge>;
  if (stage === "doing") return <Badge variant="in_progress">{STAGE_NAME.doing}</Badge>;
  return <Badge variant="todo">{STAGE_NAME.todo}</Badge>;
}

export function DueText({ task }: { task: Task }) {
  if (!task.due) return <span className="text-muted">No date</span>;
  return (
    <span className={isLate(task) ? "whitespace-nowrap text-danger" : "whitespace-nowrap"}>
      {formatDay(task.due)}
      {isLate(task) ? " · late" : ""}
    </span>
  );
}

/** One of our six people, or nobody. The child is the control that opens the picker. */
export function OwnerPicker({
  value,
  onChange,
  children,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
  children: ReactElement;
}) {
  const { people, me } = useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = (name: string) => name.toLowerCase().includes(query.trim().toLowerCase());
  return (
    <PeoplePicker
      open={open}
      onOpenChange={setOpen}
      value={value}
      onChange={(id) => {
        onChange(id);
        setOpen(false);
        setQuery("");
      }}
      query={query}
      onQueryChange={setQuery}
      groups={{
        me: matches(me.name) ? me : null,
        project: people.filter((p) => p.id !== me.id && matches(p.name)),
        everyone: [],
      }}
      viewerId={me.id}
      projectKey=""
      canGrantAccess={false}
      labels={{ thisProject: "Our team", unassigned: "Nobody", search: "Search people" }}
    >
      {children}
    </PeoplePicker>
  );
}
