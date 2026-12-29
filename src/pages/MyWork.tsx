import { Card, EmptyState, useToast } from "@8gn1/ui";
import { TODAY, WEEK_END, byDue, projectName, type Task } from "../model";
import { DueText, PageTitle, PriorityLabel, TapButton, TextLink } from "../parts";
import { taskHref } from "../router";
import { useApp } from "../store";

export function MyWork({ base }: { base: string }) {
  const { tasks, me, update } = useApp();
  const toast = useToast();
  const mine = tasks.filter((t) => t.ownerId === me.id && t.stage !== "done").sort(byDue);
  const groups = [
    { title: "Late", empty: "Nothing is late", tasks: mine.filter((t) => t.due !== null && t.due < TODAY) },
    {
      title: "Due this week",
      empty: "Nothing more due this week",
      tasks: mine.filter((t) => t.due !== null && t.due >= TODAY && t.due <= WEEK_END),
    },
    { title: "Later", empty: "Nothing later", tasks: mine.filter((t) => t.due === null || t.due > WEEK_END) },
  ];

  function markDone(task: Task) {
    update(task.id, { stage: "done" });
    toast({
      title: "Marked as done",
      description: task.title,
      variant: "ok",
      action: { label: "Undo", onClick: () => update(task.id, { stage: task.stage }) },
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTitle>My work</PageTitle>
      {groups.map((group) => (
        <section key={group.title} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-foreground-2">
            {group.title} ({group.tasks.length})
          </h2>
          {group.tasks.length === 0 ? (
            <EmptyState compact title={group.empty} />
          ) : (
            <Card>
              <ul className="divide-y divide-border">
                {group.tasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm">
                        <TextLink href={taskHref(base, task.id)}>{task.title}</TextLink>
                      </p>
                      <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                        <DueText task={task} />
                        <span>{projectName(task.projectId)}</span>
                        <PriorityLabel priority={task.priority} />
                      </p>
                    </div>
                    <TapButton variant="secondary" aria-label={`Mark done: ${task.title}`} onClick={() => markDone(task)}>
                      Mark done
                    </TapButton>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </section>
      ))}
    </div>
  );
}
