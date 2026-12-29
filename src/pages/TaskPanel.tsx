import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Avatar,
  ConfirmDialog,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  EmptyState,
  Field,
  FieldRow,
  InlineDate,
  InlineValue,
  Markdown,
  MarkdownEditor,
  Textarea,
  initials,
  useToast,
} from "@8gn1/ui";
import {
  PRIORITIES,
  PRIORITY_NAME,
  STAGES,
  STAGE_NAME,
  formatDay,
  formatMoment,
  isLate,
  projectName,
  type Priority,
  type Stage,
  type Task,
} from "../model";
import { OwnerPicker, PriorityLabel, StageBadge, TapButton, TextLink } from "../parts";
import { useApp } from "../store";

export function TaskPanel({ taskId, base }: { taskId: string; base: string }) {
  const task = useApp().tasks.find((t) => t.id === taskId);
  return (
    <div className="flex flex-col gap-5 p-4">
      <div className="text-sm">
        <TextLink href={base}>
          <span className="inline-block py-2">← Close task</span>
        </TextLink>
      </div>
      {task ? (
        <TaskDetails key={task.id} task={task} base={base} />
      ) : (
        <EmptyState title="This task does not exist" hint="It may have been deleted." />
      )}
    </div>
  );
}

function TaskDetails({ task, base }: { task: Task; base: string }) {
  const { update, remove, comment, personName, drafts } = useApp();
  const toast = useToast();
  const heading = useRef<HTMLHeadingElement>(null);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [text, setText] = useState(drafts.current.get(task.id) ?? "");

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  function type(next: string) {
    setText(next);
    drafts.current.set(task.id, next);
  }

  function addComment(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    comment(task.id, text.trim());
    type("");
  }

  function deleteTask() {
    setConfirming(false);
    // Replace, so Back does not return to a task that is gone.
    window.location.replace(base);
    remove(task.id);
    toast({ title: "Task deleted", description: task.title });
  }

  const count = task.comments.length;

  return (
    <>
      <div>
        <h2 ref={heading} tabIndex={-1} className="break-words text-base font-semibold text-foreground outline-none">
          {task.title}
        </h2>
        <p className="text-xs text-muted">
          {projectName(task.projectId)}
          {isLate(task) ? <span className="text-danger"> · Late</span> : null}
        </p>
      </div>

      <div>
        <FieldRow label="Owner">
          <OwnerPicker value={task.ownerId} onChange={(ownerId) => update(task.id, { ownerId })}>
            <InlineValue aria-label={`Owner: ${personName(task.ownerId)}`}>{personName(task.ownerId)}</InlineValue>
          </OwnerPicker>
        </FieldRow>
        <FieldRow label="Due">
          <InlineDate
            label={`Due date: ${task.due ? formatDay(task.due) : "none"}`}
            value={task.due ?? ""}
            onCommit={(due) => update(task.id, { due: due || null })}
            format={formatDay}
          />
        </FieldRow>
        <FieldRow label="Priority">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <InlineValue aria-label={`Priority: ${PRIORITY_NAME[task.priority]}`}>
                <PriorityLabel priority={task.priority} />
              </InlineValue>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup
                value={task.priority}
                onValueChange={(priority) => update(task.id, { priority: priority as Priority })}
              >
                {PRIORITIES.map((p) => (
                  <DropdownMenuRadioItem key={p} value={p} className="justify-between">
                    <PriorityLabel priority={p} />
                    <DropdownMenuItemIndicator>✓</DropdownMenuItemIndicator>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </FieldRow>
        <FieldRow label="Stage">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <InlineValue aria-label={`Stage: ${STAGE_NAME[task.stage]}`}>
                <StageBadge stage={task.stage} />
              </InlineValue>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup
                value={task.stage}
                onValueChange={(stage) => update(task.id, { stage: stage as Stage })}
              >
                {STAGES.map((s) => (
                  <DropdownMenuRadioItem key={s} value={s} className="justify-between">
                    {STAGE_NAME[s]}
                    <DropdownMenuItemIndicator>✓</DropdownMenuItemIndicator>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </FieldRow>
      </div>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-foreground">Description</h3>
          <TapButton variant="ghost" onClick={() => setEditing((e) => !e)}>
            {editing ? "Finish editing" : "Edit description"}
          </TapButton>
        </div>
        {editing ? (
          <MarkdownEditor
            aria-label="Description"
            autoFocus
            value={task.description}
            onChange={(description) => update(task.id, { description })}
          />
        ) : task.description ? (
          <div className="min-w-0 break-words text-foreground">
            <Markdown>{task.description}</Markdown>
          </div>
        ) : (
          <p className="text-sm text-muted">No description yet.</p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-foreground">Comments ({count})</h3>
        {count === 0 ? <EmptyState compact title="No comments yet" /> : null}
        <ol className="flex flex-col gap-3">
          {task.comments.map((c) => (
            <li key={c.id} className="flex gap-2">
              <Avatar aria-hidden fallback={initials(personName(c.authorId))} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">
                  <span className="font-medium text-foreground-2">{personName(c.authorId)}</span> · {formatMoment(c.at)}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm text-foreground">{c.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <form onSubmit={addComment} className="flex flex-col items-end gap-2">
          <div className="w-full">
            <Field htmlFor="comment" label="Add a comment">
              <Textarea id="comment" value={text} onChange={(e) => type(e.target.value)} />
            </Field>
          </div>
          <TapButton type="submit" variant="secondary" disabled={!text.trim()}>
            Add comment
          </TapButton>
        </form>
      </section>

      <section className="flex flex-col items-start gap-2 border-t border-border pt-4">
        <TapButton variant="destructive" onClick={() => setConfirming(true)}>
          Delete task
        </TapButton>
        <p className="text-xs text-muted">Deleting cannot be undone.</p>
      </section>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this task?"
        description={`“${task.title}” and its ${count} ${count === 1 ? "comment" : "comments"} will be deleted for good. This cannot be undone.`}
        confirmLabel="Delete task"
        onConfirm={deleteTask}
      />
    </>
  );
}
