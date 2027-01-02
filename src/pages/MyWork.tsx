import { Button, Card, EmptyState, Link, useToast } from "@8gn1/ui";
import { END_OF_WEEK, ME, TODAY, byUrgency, projectName, type Task } from "../model";
import { useStore } from "../store";
import { Due, PriorityMark } from "../parts";

export function MyWork({ openId }: { openId: string | null }) {
  const { tasks, updateTask } = useStore();
  const toast = useToast();
  const mine = tasks.filter((t) => t.ownerId === ME && t.stage !== "done").sort(byUrgency);

  const groups = [
    { title: "Late", empty: "Nothing is late", rows: mine.filter((t) => t.due !== null && t.due < TODAY) },
    {
      title: "Due this week",
      empty: "Nothing else is due this week",
      rows: mine.filter((t) => t.due !== null && t.due >= TODAY && t.due <= END_OF_WEEK),
    },
    { title: "Later", empty: "Nothing later", rows: mine.filter((t) => t.due === null || t.due > END_OF_WEEK) },
  ];

  const done = (task: Task) => {
    updateTask(task.id, { stage: "done" });
    toast({
      title: "Task marked as done",
      description: task.title,
      variant: "ok",
      action: { label: "Undo", onClick: () => updateTask(task.id, { stage: task.stage }) },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.title} className="flex flex-col gap-2">
          <h2 className="text-title role-strong">
            {group.title} <span className="role-subtle">({group.rows.length})</span>
          </h2>
          <Card>
            {group.rows.length === 0 ? (
              <div className="p-4">
                <EmptyState compact title={group.empty} />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {group.rows.map((task) => (
                  <li key={task.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1 basis-52">
                      <p className="text-body role-default wrap-break-word">
                        <Link quiet href={`#/my-work/${task.id}`} aria-current={openId === task.id || undefined}>
                          {task.title}
                        </Link>
                      </p>
                      <p className="flex flex-wrap gap-x-3 text-small role-subtle">
                        <span>{projectName(task.projectId)}</span>
                        <Due task={task} />
                        <PriorityMark priority={task.priority} />
                      </p>
                    </div>
                    <Button variant="secondary" size="sm" aria-label={`Mark done: ${task.title}`} onClick={() => done(task)}>
                      Mark done
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      ))}
    </div>
  );
}
