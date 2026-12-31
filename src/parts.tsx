import type { ReactNode } from "react";
import { Badge, Link } from "@8gn1/ui";
import { formatDay, isLate, priorityLabel, stageLabel, type Priority, type Stage, type Task } from "./model";
import { taskHref } from "./route";

const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {paths}
  </svg>
);

export const icons = {
  work: icon(<path d="M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9" />),
  tasks: icon(<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />),
  projects: icon(<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />),
  settings: icon(<path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />),
  view: icon(<path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" />),
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const tone = priority === "urgent" ? "danger" : priority === "high" ? "warning" : "neutral";
  return <Badge tone={tone}>{priority === "none" ? "No priority" : priorityLabel(priority)}</Badge>;
}

export function StageBadge({ stage }: { stage: Stage }) {
  return <Badge tone={stage === "done" ? "success" : stage === "doing" ? "accent" : "neutral"}>{stageLabel(stage)}</Badge>;
}

export function Due({ task }: { task: Task }) {
  if (!task.due) return <span>No date</span>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      {formatDay(task.due)}
      {isLate(task) && <Badge tone="danger">Late</Badge>}
    </span>
  );
}

/** The link that opens a task. `data-task` lets the focus come back to it. */
export function TaskLink({ task, place, current }: { task: Task; place: string; current: boolean }) {
  return (
    <Link href={taskHref(place, task.id)} data-task={task.id} aria-current={current ? "true" : undefined}>
      {task.title}
    </Link>
  );
}
