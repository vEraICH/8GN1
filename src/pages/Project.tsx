import { useEffect, useState } from "react";
import {
  Avatar,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Link,
  LoadingBar,
  Progress,
  Skeleton,
  initials,
} from "@8gn1/ui";
import { BarChart, Series } from "@8gn1/plugin-chart";
import { STAGES, byUrgency, isLate, projectName } from "../model";
import { useName, useStore } from "../store";
import { Due, PriorityMark } from "../parts";
import { share } from "./Projects";

/** Stands in for a server that takes a second to answer. */
function useArrived() {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setArrived(true), 1000);
    return () => window.clearTimeout(timer);
  }, []);
  return arrived;
}

export function Project({ projectId, openId }: { projectId: string; openId: string | null }) {
  const { tasks, people } = useStore();
  const name = useName();
  const arrived = useArrived();

  if (!arrived) {
    return (
      <div aria-busy="true" className="flex flex-col gap-4">
        <LoadingBar label={`Loading ${projectName(projectId)}`} />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const own = tasks.filter((t) => t.projectId === projectId);
  const open = own.filter((t) => t.stage !== "done");
  const late = own.filter(isLate).sort(byUrgency);
  const { done, total, percent } = share(own);
  const counts = [
    ...people.map((p) => ({ id: p.id, name: p.name, open: open.filter((t) => t.ownerId === p.id).length })),
    { id: null, name: "Nobody yet", open: open.filter((t) => t.ownerId === null).length },
  ];

  return (
    <div className="flex flex-col gap-4">
      <h2 className="sr-only">How the project stands</h2>
      <Card>
        <CardHeader>
          <CardTitle>Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <p className="text-heading role-strong">{percent}% done</p>
            <Progress value={percent} aria-label="Share of tasks done" />
            <p className="text-small role-subtle">
              {done} of {total} tasks
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tasks in each stage</CardTitle>
        </CardHeader>
        <CardContent>
          <BarChart
            data={STAGES.map((s) => ({ stage: s.label, count: own.filter((t) => t.stage === s.value).length }))}
            x="stage"
            label="Tasks in each stage"
            hideTitle
            showValues
            size="sm"
          >
            <Series field="count" label="Tasks" />
          </BarChart>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Open tasks by person</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-3">
            {counts.map((row) => (
              <li key={row.id ?? "nobody"} className="flex items-center gap-3 text-body role-default">
                <Avatar fallback={row.id ? initials(row.name) : "?"} aria-hidden="true" />
                <span className="min-w-0 flex-1 wrap-break-word">{row.name}</span>
                <span className="tabular-nums">{row.open} open</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Late tasks ({late.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {late.length === 0 ? (
            <EmptyState compact title="Nothing is late" />
          ) : (
            <ul className="flex flex-col gap-4">
              {late.map((task) => (
                <li key={task.id}>
                  <p className="text-body role-default wrap-break-word">
                    <Link quiet href={`#/projects/${projectId}/${task.id}`} aria-current={openId === task.id || undefined}>
                      {task.title}
                    </Link>
                  </p>
                  <p className="flex flex-wrap gap-x-3 text-small role-subtle">
                    <span>{name(task.ownerId)}</span>
                    <Due task={task} />
                    <PriorityMark priority={task.priority} />
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
