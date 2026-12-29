import { useEffect, useState } from "react";
import { BarChart, Card, CardContent, EmptyState, LoadingBar, Progress, Skeleton } from "@8gn1/ui";
import { PROJECTS, STAGES, STAGE_NAME, byDue, isLate, projectName } from "../model";
import { DueText, PageTitle, TextLink } from "../parts";
import { taskHref } from "../router";
import { useApp } from "../store";

export function ProjectList() {
  const { tasks } = useApp();
  return (
    <div className="flex flex-col gap-4">
      <PageTitle>Projects</PageTitle>
      <Card>
        <ul className="divide-y divide-border">
          {PROJECTS.map((p) => {
            const open = tasks.filter((t) => t.projectId === p.id && t.stage !== "done").length;
            return (
              <li key={p.id}>
                <a
                  href={`#/projects/${p.id}`}
                  className="flex min-h-12 items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-medium text-foreground">{p.name}</span>
                  <span className="text-muted">{open} open</span>
                </a>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

export function Project({ projectId, base }: { projectId: string; base: string }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 1000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex max-w-3xl flex-col gap-6" aria-busy={loading}>
      <PageTitle>{projectName(projectId)}</PageTitle>
      {loading ? <Loading /> : <Numbers projectId={projectId} base={base} />}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex flex-col gap-4">
      <LoadingBar label="Loading the project's numbers" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function Numbers({ projectId, base }: { projectId: string; base: string }) {
  const { tasks, people, personName } = useApp();
  const all = tasks.filter((t) => t.projectId === projectId);
  const done = all.filter((t) => t.stage === "done").length;
  const share = all.length ? Math.round((done / all.length) * 100) : 0;
  const open = all.filter((t) => t.stage !== "done");
  const late = all.filter(isLate).sort(byDue);
  const stages = STAGES.map((s) => ({ stage: s, count: all.filter((t) => t.stage === s).length }));
  const owners = [...people.map((p) => p.id), null].map((id) => ({
    id: id ?? "nobody",
    name: personName(id),
    count: open.filter((t) => t.ownerId === id).length,
  }));
  const summary = stages.map((s) => `${STAGE_NAME[s.stage]} ${s.count}`).join(", ");

  return (
    <>
      <Card>
        <CardContent className="pt-3.5">
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-foreground">Progress</h2>
            <p className="text-sm text-foreground-2">
              <span className="text-lg font-semibold text-foreground">{share}%</span> done: {done} of {all.length} tasks
            </p>
            <Progress value={share} aria-label={`${share}% of tasks done`} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-3.5">
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-foreground">Tasks in each stage</h2>
            <BarChart
              orientation="vertical"
              label={`Tasks in each stage: ${summary}`}
              bars={stages.map((s) => ({
                key: s.stage,
                label: STAGE_NAME[s.stage],
                value: s.count,
                valueLabel: String(s.count),
              }))}
            />
            <p className="text-xs text-muted">{summary}</p>
          </div>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-foreground">Open tasks by person</h2>
        <Card>
          <ul className="divide-y divide-border">
            {owners.map((o) => (
              <li key={o.id}className="flex min-h-9 items-center justify-between gap-3 px-3 py-1 text-sm">
                <span className="text-foreground">{o.name}</span>
                <span className="tabular-nums text-foreground-2">{o.count} open</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-foreground">Late tasks ({late.length})</h2>
        {late.length === 0 ? (
          <EmptyState compact title="Nothing is late in this project" />
        ) : (
          <Card>
            <ul className="divide-y divide-border">
              {late.map((t) => (
                <li key={t.id} className="flex min-h-12 flex-col justify-center px-3 py-2 text-sm">
                  <TextLink href={taskHref(base, t.id)}>{t.title}</TextLink>
                  <span className="flex flex-wrap gap-x-3 text-xs text-muted">
                    <DueText task={t} />
                    <span>{personName(t.ownerId)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>
    </>
  );
}
