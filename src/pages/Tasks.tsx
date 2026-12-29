import { useState, type FormEvent } from "react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Field,
  InlineDate,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  keepOpenWhileEditing,
  useToast,
} from "@8gn1/ui";
import {
  PRIORITIES,
  PRIORITY_NAME,
  PROJECTS,
  STAGES,
  STAGE_NAME,
  byDue,
  formatDay,
  projectName,
  type Priority,
  type Task,
} from "../model";
import { DueText, OwnerPicker, PageTitle, PriorityLabel, StageBadge, TapButton, TextLink } from "../parts";
import { taskHref } from "../router";
import { useApp, type Column, type NewTask } from "../store";

const COLUMNS: { id: Column; name: string }[] = [
  { id: "owner", name: "Owner" },
  { id: "due", name: "Due date" },
  { id: "priority", name: "Priority" },
  { id: "stage", name: "Stage" },
  { id: "project", name: "Project" },
];

export function Tasks({ base, openId }: { base: string; openId: string | null }) {
  const { tasks, people, settings, view, setView, personName } = useApp();
  const [adding, setAdding] = useState(false);

  const search = view.search.trim().toLowerCase();
  const matching = tasks.filter(
    (t) =>
      (view.stage === "all" || t.stage === view.stage) &&
      (view.owner === "all" || (t.ownerId ?? "nobody") === view.owner) &&
      (view.priority === "all" || t.priority === view.priority) &&
      t.title.toLowerCase().includes(search),
  );
  // Asking for the Done stage by name shows done tasks, whatever the setting says.
  const hideDone = !settings.showDoneInLists && view.stage !== "done";
  const shown = matching
    .filter((t) => !hideDone || t.stage !== "done")
    .sort((a, b) => Number(a.stage === "done") - Number(b.stage === "done") || byDue(a, b));
  const hidden = matching.length - shown.length;
  const filtered = search !== "" || view.stage !== "all" || view.owner !== "all" || view.priority !== "all";
  const groups = view.grouped
    ? PROJECTS.map((p) => ({ name: p.name, tasks: shown.filter((t) => t.projectId === p.id) })).filter(
        (g) => g.tasks.length > 0,
      )
    : [{ name: "", tasks: shown }];
  const columns = COLUMNS.filter((c) => view.columns[c.id]);

  const clear = () => setView((v) => ({ ...v, search: "", stage: "all", owner: "all", priority: "all" }));

  function cell(task: Task, column: Column) {
    if (column === "owner") return <span className="whitespace-nowrap">{personName(task.ownerId)}</span>;
    if (column === "due") return <DueText task={task} />;
    if (column === "priority") return <PriorityLabel priority={task.priority} />;
    if (column === "stage") return <StageBadge stage={task.stage} />;
    return <span className="whitespace-nowrap">{projectName(task.projectId)}</span>;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageTitle
        actions={
          <>
            <ViewSettings />
            <TapButton onClick={() => setAdding(true)}>Add task</TapButton>
          </>
        }
      >
        Tasks
      </PageTitle>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
        <div className="col-span-2 sm:w-56">
          <Field htmlFor="search" label="Search titles">
            <Input
              id="search"
              type="search"
              value={view.search}
              onChange={(e) => setView((v) => ({ ...v, search: e.target.value }))}
            />
          </Field>
        </div>
        <Field htmlFor="stage" label="Stage">
          <Select id="stage" value={view.stage} onChange={(e) => setView((v) => ({ ...v, stage: e.target.value }))}>
            <option value="all">All stages</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_NAME[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field htmlFor="owner" label="Owner">
          <Select id="owner" value={view.owner} onChange={(e) => setView((v) => ({ ...v, owner: e.target.value }))}>
            <option value="all">All owners</option>
            <option value="nobody">Nobody</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field htmlFor="priority" label="Priority">
          <Select
            id="priority"
            value={view.priority}
            onChange={(e) => setView((v) => ({ ...v, priority: e.target.value }))}
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_NAME[p]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span role="status">
          {shown.length} {shown.length === 1 ? "task" : "tasks"}
        </span>
        {hidden > 0 ? (
          <span>
            {hidden} done hidden. <TextLink href="#/settings">Change in Settings</TextLink>
          </span>
        ) : null}
        {filtered && shown.length > 0 ? (
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear filters
          </Button>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          title={filtered ? "No tasks match these filters" : "No tasks to show"}
          action={
            filtered ? (
              <Button variant="secondary" size="sm" onClick={clear}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Title</TableHead>
              {columns.map((c) => (
                <TableHead scope="col" key={c.id} className="whitespace-nowrap">
                  {c.name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          {groups.map((group) => (
            <TableBody key={group.name}>
              {group.name ? (
                <TableRow>
                  <TableHead scope="colgroup" colSpan={columns.length + 1} className="text-foreground">
                    {group.name} ({group.tasks.length})
                  </TableHead>
                </TableRow>
              ) : null}
              {group.tasks.map((task) => (
                <TableRow key={task.id} aria-current={task.id === openId ? "true" : undefined}>
                  <TableCell className="text-foreground">
                    {/* The bar marks the task that is open beside the list. */}
                    <div className={task.id === openId ? "min-w-48 border-l-4 border-primary pl-2" : "min-w-48"}>
                      <TextLink href={taskHref(base, task.id)}>{task.title}</TextLink>
                    </div>
                  </TableCell>
                  {columns.map((c) => (
                    <TableCell key={c.id} className="text-foreground-2">
                      {cell(task, c.id)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          ))}
        </Table>
      )}

      {adding ? <AddTask base={base} onClose={() => setAdding(false)} /> : null}
    </div>
  );
}

/** How this screen is shown: kept behind one button until asked for. */
function ViewSettings() {
  const { view, setView } = useApp();
  const row = (id: string, title: string, checked: boolean, onChange: (next: boolean) => void) => (
    <div key={id} className="flex min-h-8 items-center justify-between gap-3 max-sm:min-h-12">
      <label htmlFor={id} className="flex-1 text-sm text-foreground">
        {title}
      </label>
      <Switch id={id} label={title} checked={checked} onCheckedChange={onChange} />
    </div>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <TapButton variant="secondary">View settings</TapButton>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-3" aria-label="View settings">
        <p className="pb-1 text-xs font-semibold text-muted">Columns shown</p>
        {COLUMNS.map((c) =>
          row(`column-${c.id}`, c.name, view.columns[c.id], (next) =>
            setView((v) => ({ ...v, columns: { ...v.columns, [c.id]: next } })),
          ),
        )}
        <div className="mt-2 border-t border-border pt-2">
          {row("grouped", "Group by project", view.grouped, (grouped) => setView((v) => ({ ...v, grouped })))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AddTask({ base, onClose }: { base: string; onClose: () => void }) {
  const { add, personName } = useApp();
  const toast = useToast();
  const empty: NewTask = { title: "", projectId: PROJECTS[0].id, ownerId: null, due: null, priority: "none" };
  const [draft, setDraft] = useState<NewTask>(empty);
  const [error, setError] = useState("");
  const set = (patch: Partial<NewTask>) => setDraft((d) => ({ ...d, ...patch }));
  const touched = JSON.stringify(draft) !== JSON.stringify(empty);

  function submit(event: FormEvent) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) {
      setError("Enter a title, such as Fix the gate latch.");
      document.getElementById("new-title")?.focus();
      return;
    }
    const id = add({ ...draft, title });
    onClose();
    toast({
      title: "Task added",
      description: title,
      variant: "ok",
      action: { label: "Open", onClick: () => (window.location.hash = taskHref(base, id)) },
    });
  }

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent
        aria-describedby={undefined}
        // A slip of the thumb must not throw away what was typed; Cancel still closes.
        onPointerDownOutside={(e) => (touched ? e.preventDefault() : undefined)}
        onEscapeKeyDown={(e) => (touched ? e.preventDefault() : keepOpenWhileEditing(e))}
      >
        <DialogHeader>
          <DialogTitle>Add task</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <Field htmlFor="new-title" label="Title (required)" error={error || undefined}>
            <Input
              id="new-title"
              required
              value={draft.title}
              aria-invalid={error ? true : undefined}
              onChange={(e) => {
                set({ title: e.target.value });
                setError("");
              }}
            />
          </Field>
          <Field htmlFor="new-project" label="Project">
            <Select id="new-project" value={draft.projectId} onChange={(e) => set({ projectId: e.target.value })}>
              {PROJECTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field htmlFor="new-owner" label="Owner">
            <OwnerPicker value={draft.ownerId} onChange={(ownerId) => set({ ownerId })}>
              <TapButton
                id="new-owner"
                type="button"
                variant="secondary"
                aria-label={`Owner: ${personName(draft.ownerId)}`}
              >
                {personName(draft.ownerId)}
              </TapButton>
            </OwnerPicker>
          </Field>
          <Field htmlFor="new-due" label="Due date">
            <InlineDate
              boxed
              id="new-due"
              label="Due date"
              value={draft.due ?? ""}
              onCommit={(due) => set({ due: due || null })}
              format={formatDay}
            />
          </Field>
          <Field htmlFor="new-priority" label="Priority">
            <Select
              id="new-priority"
              value={draft.priority}
              onChange={(e) => set({ priority: e.target.value as Priority })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_NAME[p]}
                </option>
              ))}
            </Select>
          </Field>
          <DialogFooter>
            <TapButton type="button" variant="ghost" onClick={onClose}>
              Cancel
            </TapButton>
            <TapButton type="submit">Add task</TapButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
