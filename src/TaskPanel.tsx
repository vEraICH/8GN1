import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Avatar,
  Button,
  Card,
  ConfirmDialog,
  DateField,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  EmptyState,
  Field,
  Link,
  PeopleGroup,
  PeoplePicker,
  Textarea,
  initials,
  useToast,
} from "@8gn1/ui";
import { Markdown, MarkdownEditor } from "@8gn1/plugin-markdown";
import { ME, PRIORITIES, STAGES, formatDay, formatWhen, isLate, projectName, type Task } from "./model";
import { useName, useStore } from "./store";
import { PriorityMark, StageMark, icons } from "./parts";

/** One task, beside the list on a wide screen and in its place on a narrow one. */
export function TaskPanel({ taskId, base }: { taskId: string; base: string }) {
  const { tasks } = useStore();
  const task = tasks.find((t) => t.id === taskId);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [taskId]);

  return (
    <aside aria-label="Task" className="min-w-0 lg:min-h-0 lg:overflow-y-auto">
      <Card>
        <div className="flex items-center justify-between gap-2 px-4 pt-3">
          <Button asChild variant="ghost" size="sm">
            <a href={base}>
              {icons.back}
              Back to list
            </a>
          </Button>
        </div>
        {task ? (
          <TaskBody key={task.id} task={task} base={base} headingRef={heading} />
        ) : (
          <div className="p-4">
            <EmptyState title="This task no longer exists" hint="It may have been deleted." />
          </div>
        )}
      </Card>
    </aside>
  );
}

function TaskBody({
  task,
  base,
  headingRef,
}: {
  task: Task;
  base: string;
  headingRef: React.Ref<HTMLHeadingElement>;
}) {
  const { people, updateTask, addComment, deleteTask } = useStore();
  const name = useName();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState("");
  const [deleting, setDeleting] = useState(false);
  const me = people.find((p) => p.id === ME)!;
  const priority = PRIORITIES.find((p) => p.value === task.priority)!;
  const stage = STAGES.find((s) => s.value === task.stage)!;

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!comment.trim()) return;
    addComment(task.id, comment.trim());
    setComment("");
  };

  const remove = () => {
    setDeleting(false);
    deleteTask(task.id);
    // Replace, so that Back does not lead to a task that is gone.
    window.location.replace(base);
    toast({ title: "Task deleted" });
  };

  return (
    <div className="flex flex-col gap-6 p-4">
      <h2 ref={headingRef} tabIndex={-1} className="text-title role-strong wrap-break-word">
        {task.title}
      </h2>

      <div>
        <Field label="Owner" htmlFor="task-owner" orientation="horizontal">
          <PeoplePicker
            inline
            size="sm"
            id="task-owner"
            aria-label="Owner"
            me={me}
            nobodyLabel="Nobody"
            value={task.ownerId}
            onValueChange={(ownerId) => updateTask(task.id, { ownerId })}
          >
            <PeopleGroup label="Our team" people={people} />
          </PeoplePicker>
        </Field>
        <Field label="Due" htmlFor="task-due" orientation="horizontal">
          <div className="flex flex-wrap items-center gap-2">
            <DateField
              inline
              size="sm"
              id="task-due"
              label={task.due ? `Due: ${formatDay(task.due)}` : "Due: no date"}
              value={task.due ?? ""}
              format={formatDay}
              onValueChange={(due) => updateTask(task.id, { due: due || null })}
            />
            {isLate(task) && <span className="text-small text-danger">Late</span>}
          </div>
        </Field>
        <Field label="Priority" orientation="horizontal">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="inline" size="sm" aria-label={`Priority: ${priority.label}`}>
                <PriorityMark priority={task.priority} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup
                value={task.priority}
                onValueChange={(value) => updateTask(task.id, { priority: value as Task["priority"] })}
              >
                {PRIORITIES.map((p) => (
                  <DropdownMenuRadioItem key={p.value} value={p.value} className="justify-between">
                    <PriorityMark priority={p.value} />
                    <DropdownMenuItemIndicator>{icons.tick}</DropdownMenuItemIndicator>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </Field>
        <Field label="Stage" orientation="horizontal">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="inline" size="sm" aria-label={`Stage: ${stage.label}`}>
                <StageMark stage={task.stage} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup
                value={task.stage}
                onValueChange={(value) => updateTask(task.id, { stage: value as Task["stage"] })}
              >
                {STAGES.map((s) => (
                  <DropdownMenuRadioItem key={s.value} value={s.value} className="justify-between">
                    <StageMark stage={s.value} />
                    <DropdownMenuItemIndicator>{icons.tick}</DropdownMenuItemIndicator>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </Field>
        <Field label="Project" orientation="horizontal">
          <Link href={`#/projects/${task.projectId}`}>{projectName(task.projectId)}</Link>
        </Field>
      </div>

      <section aria-labelledby="description-heading" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 id="description-heading" className="text-body role-strong">
            Description
          </h3>
          <Button variant="secondary" size="sm" onClick={() => setEditing(!editing)}>
            {editing ? "Finish editing" : "Edit description"}
          </Button>
        </div>
        {editing ? (
          <MarkdownEditor
            autoFocus
            aria-label="Description"
            value={task.description}
            onChange={(description) => updateTask(task.id, { description })}
          />
        ) : task.description.trim() ? (
          <Markdown>{task.description}</Markdown>
        ) : (
          <EmptyState compact title="No description yet" />
        )}
      </section>

      <section aria-labelledby="comments-heading" className="flex flex-col gap-3">
        <h3 id="comments-heading" className="text-body role-strong">
          Comments
        </h3>
        {task.comments.length === 0 ? (
          <EmptyState compact title="No comments yet" />
        ) : (
          <ol className="flex flex-col gap-4">
            {task.comments.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Avatar fallback={initials(name(c.authorId))} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-small role-subtle">
                    <span className="role-strong">{name(c.authorId)}</span> · {formatWhen(c.at)}
                  </p>
                  <p className="text-body role-default whitespace-pre-wrap wrap-break-word">{c.text}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
        <form onSubmit={send} className="flex flex-col items-end gap-2">
          <Textarea
            aria-label="Add a comment"
            placeholder="Add a comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full"
          />
          <Button type="submit" variant="secondary" disabled={!comment.trim()}>
            Add comment
          </Button>
        </form>
      </section>

      <div className="flex flex-col items-start gap-2 border-t border-border pt-4">
        <Button variant="destructive" onClick={() => setDeleting(true)}>
          Delete task
        </Button>
        <p className="text-small role-subtle">Deleting cannot be undone.</p>
      </div>

      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title="Delete this task for good?"
        description={`“${task.title}”, its description and its comments (${task.comments.length}) will be gone. This cannot be undone.`}
        confirmLabel="Delete task"
        onConfirm={remove}
      />
    </div>
  );
}
