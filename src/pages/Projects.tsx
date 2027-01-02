import { Card, CardContent, CardHeader, CardTitle, Link, Progress } from "@8gn1/ui";
import { PROJECTS, isLate, type Task } from "../model";
import { useStore } from "../store";

export function share(tasks: Task[]) {
  const done = tasks.filter((t) => t.stage === "done").length;
  return { done, total: tasks.length, percent: tasks.length ? Math.round((done / tasks.length) * 100) : 0 };
}

export function Projects() {
  const { tasks } = useStore();
  return (
    <div className="flex flex-col gap-4">
      <h2 className="sr-only">Our projects</h2>
      {PROJECTS.map((project) => {
        const own = tasks.filter((t) => t.projectId === project.id);
        const { done, total, percent } = share(own);
        return (
          <Card key={project.id}>
            <CardHeader>
              <CardTitle>
                <Link href={`#/projects/${project.id}`}>{project.name}</Link>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-2">
                <Progress value={percent} aria-label={`${project.name}: tasks done`} />
                <p className="text-small role-subtle">
                  {done} of {total} tasks done ({percent}%), {own.filter(isLate).length} late
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
