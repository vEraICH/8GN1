import { Button, Card, CardContent, EmptyState, useToast } from "@8gn1/ui";
import { byDue, isLate, isThisWeek, ME, projectName, type Task } from "./model";
import { Due, PriorityBadge, StageBadge, TaskLink } from "./parts";
import { useStore } from "./store";

export function MyWork({ place, openId }: { place: string; openId: string | null }) {
  const { tasks, update } = useStore();
  const toast = useToast();
  const mine = tasks.filter((t) => t.ownerId === ME && t.stage !== "done").sort(byDue);
  const groups = [
    { name: "Late", tasks: mine.filter(isLate), empty: "Nothing is late" },
    { name: "Due this week", tasks: mine.filter(isThisWeek), empty: "Nothing else is due this week" },
    { name: "Later", tasks: mine.filter((t) => !isLate(t) && !isThisWeek(t)), empty: "Nothing later" },
  ];

  const markDone = (task: Task) => {
    update(task.id, { stage: "done" });
    toast({
      title: "Task marked as done",
      description: task.title,
      variant: "ok",
      action: { label: "Undo", onClick: () => update(task.id, { stage: task.stage }) },
    });
  };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {groups.map((group) => (
        <section key={group.name} className="flex flex-col gap-2">
          <h2 className="text-title role-strong">
            {group.name} <span className="role-subtle">({group.tasks.length})</span>
          </h2>
          {group.tasks.length === 0 ? (
            <EmptyState compact title={group.empty} />
          ) : (
            <Card>
              <CardContent className="pt-3.5">
                <ul className="flex flex-col divide-y divide-border">
                  {group.tasks.map((task) => (
                    <li key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex min-w-48 flex-1 flex-col gap-1">
                        <span className="text-body wrap-break-word">
                          <TaskLink task={task} place={place} current={task.id === openId} />
                        </span>
                        <span className="flex flex-wrap items-center gap-2 text-small role-subtle">
                          {projectName(task.projectId)} · <Due task={task} />
                          <PriorityBadge priority={task.priority} />
                          <StageBadge stage={task.stage} />
                        </span>
                      </div>
                      <Button variant="secondary" onClick={() => markDone(task)} aria-label={`Mark done: ${task.title}`}>
                        Mark done
                      </Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </section>
      ))}
    </div>
  );
}
