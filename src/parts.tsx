import { PRIORITIES, STAGES, formatDay, isLate, type Priority, type Stage, type Task } from "./model";

function Dot({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
      <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${tone}`} />
      {label}
    </span>
  );
}

export function PriorityMark({ priority }: { priority: Priority }) {
  const found = PRIORITIES.find((p) => p.value === priority)!;
  return <Dot tone={found.dot} label={found.label} />;
}

export function StageMark({ stage }: { stage: Stage }) {
  const found = STAGES.find((s) => s.value === stage)!;
  return <Dot tone={found.dot} label={found.label} />;
}

export function Due({ task }: { task: Task }) {
  if (!task.due) return <span className="role-subtle">No date</span>;
  return (
    <span className={isLate(task) ? "whitespace-nowrap text-danger" : "whitespace-nowrap"}>
      {formatDay(task.due)}
      {isLate(task) && ", late"}
    </span>
  );
}

const draw = (path: string) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);

export const icons = {
  myWork: draw("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0"),
  tasks: draw("M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"),
  projects: draw("M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"),
  settings: draw("M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"),
  view: draw("M4 5h16v14H4ZM10 5v14M15 5v14"),
  back: draw("M19 12H5m6-6-6 6 6 6"),
  tick: draw("M5 12.5l4.5 4.5L19 7.5"),
};
