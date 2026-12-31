import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Link,
  LoadingBar,
  Progress,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@8gn1/ui";
import { BarChart, Series } from "@8gn1/plugin-chart";
import { byDue, isLate, PROJECTS, STAGES, type Task } from "./model";
import { Due, PriorityBadge, TaskLink } from "./parts";
import { useStore } from "./store";

function share(tasks: Task[]) {
  const done = tasks.filter((t) => t.stage === "done").length;
  return { done, total: tasks.length, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 };
}

function HowFar({ tasks, name }: { tasks: Task[]; name: string }) {
  const { done, total, percent } = share(tasks);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-body role-default">
        <span className="text-heading role-strong">{percent}%</span> done: {done} of {total} tasks
      </p>
      <Progress value={percent} aria-label={`${name}: tasks done`} />
    </div>
  );
}

export function ProjectList() {
  const { tasks } = useStore();
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h2 className="sr-only">All projects</h2>
      {PROJECTS.map((p) => (
        <Card key={p.id}>
          <CardHeader>
            <CardTitle>
              <Link href={`#/projects/${p.id}`}>{p.name}</Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <HowFar tasks={tasks.filter((t) => t.projectId === p.id)} name={p.name} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

/** Stands for a fetch: the numbers arrive after about a second. */
function useArrival() {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setArrived(true), 1000);
    return () => clearTimeout(timer);
  }, []);
  return arrived;
}

export function ProjectPage({ projectId, place, openId }: { projectId: string; place: string; openId: string | null }) {
  const { tasks, people, personName } = useStore();
  const arrived = useArrival();
  const project = PROJECTS.find((p) => p.id === projectId);

  if (!project) return <EmptyState title="There is no such project" hint="Choose a project in the navigation." />;

  if (!arrived) {
    return (
      <div className="flex max-w-3xl flex-col gap-4" aria-busy="true">
        <LoadingBar label={`Loading ${project.name}`} className="w-full bg-surface-2" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const own = tasks.filter((t) => t.projectId === projectId);
  const open = own.filter((t) => t.stage !== "done");
  const late = own.filter(isLate).sort(byDue);
  const unowned = open.filter((t) => !t.ownerId).length;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h2 className="text-title role-strong">Progress</h2>
        <HowFar tasks={own} name={project.name} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-title role-strong">Tasks by stage</h2>
        <BarChart
          data={STAGES.map((s) => ({ stage: s.label, tasks: own.filter((t) => t.stage === s.value).length }))}
          x="stage"
          label={`Tasks in each stage, ${project.name}`}
          hideTitle
          showValues
          size="sm"
          emptyLabel="No tasks in this project"
        >
          <Series field="tasks" label="Tasks" />
        </BarChart>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-title role-strong">Open tasks by person</h2>
        <Table aria-label="Open tasks by person">
          <TableHeader>
            <TableRow>
              <TableHead>Person</TableHead>
              <TableHead className="text-end">Open tasks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {people.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="role-default">{personName(p.id)}</TableCell>
                <TableCell className="role-default text-end">{open.filter((t) => t.ownerId === p.id).length}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {unowned > 0 && (
          <p className="text-small role-subtle">
            {unowned === 1 ? "1 open task has" : `${unowned} open tasks have`} no owner.
          </p>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-title role-strong">
          Late tasks <span className="role-subtle">({late.length})</span>
        </h2>
        {late.length === 0 ? (
          <EmptyState compact title="Nothing is late" />
        ) : (
          <Card>
            <CardContent className="pt-3.5">
              <ul className="flex flex-col divide-y divide-border">
                {late.map((task) => (
                  <li key={task.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
                    <span className="text-body wrap-break-word">
                      <TaskLink task={task} place={place} current={task.id === openId} />
                    </span>
                    <span className="flex flex-wrap items-center gap-2 text-small role-subtle">
                      {personName(task.ownerId)} · <Due task={task} />
                      <PriorityBadge priority={task.priority} />
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
