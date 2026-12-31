import { useState, type FormEvent } from "react";
import {
  Avatar,
  Button,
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
  initials,
  PeopleGroup,
  PeoplePicker,
  Textarea,
} from "@8gn1/ui";
import { Markdown, MarkdownEditor } from "@8gn1/plugin-markdown";
import { formatDay, formatWhen, isLate, PRIORITIES, priorityLabel, projectName, stageLabel, STAGES, type Priority, type Stage, type Task } from "./model";
import { useStore } from "./store";

const tick = (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** A value that reads as text and opens its choices where it stands. */
function InlineChoice<T extends string>({
  label,
  value,
  words,
  options,
  onChange,
}: {
  label: string;
  value: T;
  words: string;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <Field label={label} orientation="horizontal">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="inline" size="sm" aria-label={`${label}: ${words}`}>
            {words}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
            {options.map((o) => (
              <DropdownMenuRadioItem key={o.value} value={o.value} className="justify-between">
                {o.label}
                <DropdownMenuItemIndicator>{tick}</DropdownMenuItemIndicator>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </Field>
  );
}

function Description({ task }: { task: Task }) {
  const { update } = useStore();
  const [editing, setEditing] = useState(false);
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-title role-strong">Description</h3>
        <Button variant="ghost" size="sm" onClick={() => setEditing(!editing)} aria-label={editing ? "Done editing description" : "Edit description"}>
          {editing ? "Done" : "Edit"}
        </Button>
      </div>
      {editing ? (
        <MarkdownEditor
          aria-label="Description"
          value={task.description}
          onChange={(description) => update(task.id, { description })}
          autoFocus
        />
      ) : task.description.trim() ? (
        <Markdown>{task.description}</Markdown>
      ) : (
        <p className="text-body role-subtle">No description yet.</p>
      )}
    </section>
  );
}

function Comments({ task }: { task: Task }) {
  const { personName, comment, drafts } = useStore();
  const [text, setText] = useState(() => drafts.get(task.id) ?? "");
  const write = (next: string) => {
    drafts.set(task.id, next);
    setText(next);
  };
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    comment(task.id, text.trim());
    write("");
  };
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-title role-strong">Comments</h3>
      {task.comments.length === 0 ? (
        <p className="text-body role-subtle">No comments yet.</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {task.comments.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar fallback={initials(personName(c.authorId))} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-small role-strong">{personName(c.authorId)}</span>
                  <span className="text-caption role-subtle">{formatWhen(c.at)}</span>
                </p>
                <p className="text-body role-default wrap-break-word whitespace-pre-line">{c.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={send} className="flex flex-col items-end gap-2">
        <Textarea aria-label="New comment" placeholder="Write a comment" rows={3} value={text} onChange={(e) => write(e.target.value)} className="w-full" />
        <Button type="submit" variant="secondary" disabled={!text.trim()}>
          Add comment
        </Button>
      </form>
    </section>
  );
}

export function TaskPanel({ taskId, place }: { taskId: string; place: string }) {
  const { tasks, people, me, personName, update, remove } = useStore();
  const [confirming, setConfirming] = useState(false);
  const task = tasks.find((t) => t.id === taskId);

  const back = (
    <Button asChild variant="ghost" size="sm">
      <a href={place}>
        <span aria-hidden="true">✕</span> Close task
      </a>
    </Button>
  );

  if (!task) {
    return (
      <div className="flex flex-col items-start gap-4 p-4">
        {back}
        <h2 tabIndex={-1} data-panel-title className="text-title role-strong">
          Task not found
        </h2>
        <EmptyState title="This task no longer exists" hint="It may have been deleted. Changes are also lost when the app is closed." />
      </div>
    );
  }

  const count = task.comments.length;

  return (
    <div className="flex flex-col gap-6 p-4">
      <div className="flex flex-col items-start gap-2">
        {back}
        <h2 tabIndex={-1} data-panel-title className="text-title role-strong wrap-break-word">
          {task.title}
        </h2>
      </div>

      <div>
        <Field label="Owner" htmlFor="task-owner" orientation="horizontal">
          <PeoplePicker
            inline
            size="sm"
            id="task-owner"
            aria-label="Owner"
            value={task.ownerId}
            onValueChange={(ownerId) => update(task.id, { ownerId })}
            me={me}
            nobodyLabel="Nobody"
          >
            <PeopleGroup label="Team" people={people.filter((p) => p.id !== me.id)} />
          </PeoplePicker>
        </Field>
        <Field label="Due" htmlFor="task-due" orientation="horizontal">
          <div className="flex flex-wrap items-center gap-2">
            <DateField
              inline
              size="sm"
              id="task-due"
              label={`Due: ${task.due ? formatDay(task.due) : "No date"}`}
              value={task.due ?? ""}
              onValueChange={(due) => update(task.id, { due: due || null })}
              format={formatDay}
            />
            {isLate(task) && <span className="text-small text-danger">Late</span>}
          </div>
        </Field>
        <InlineChoice<Priority>
          label="Priority"
          value={task.priority}
          words={priorityLabel(task.priority)}
          options={PRIORITIES}
          onChange={(priority) => update(task.id, { priority })}
        />
        <InlineChoice<Stage>
          label="Stage"
          value={task.stage}
          words={stageLabel(task.stage)}
          options={STAGES}
          onChange={(stage) => update(task.id, { stage })}
        />
        <Field label="Project" orientation="horizontal">
          {projectName(task.projectId)}
        </Field>
      </div>

      <Description task={task} />
      <Comments task={task} />

      <div className="flex flex-col items-start gap-2 border-t border-border pt-4">
        <Button variant="destructive" onClick={() => setConfirming(true)}>
          Delete task
        </Button>
        <p className="text-small role-subtle">Deleting cannot be undone.</p>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this task?"
        description={`“${task.title}” (${projectName(task.projectId)}, owner: ${personName(task.ownerId)}) and its ${count === 1 ? "1 comment" : `${count} comments`} will be deleted for good. This cannot be undone.`}
        confirmLabel="Delete task"
        onConfirm={() => {
          setConfirming(false);
          // Replace, so that Back does not return to the deleted task.
          location.replace(place);
          remove(task.id);
        }}
      />
    </div>
  );
}
