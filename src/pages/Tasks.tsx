import { Fragment } from "react";
import {
  Button,
  Density,
  EmptyState,
  Input,
  Link,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@8gn1/ui";
import { PRIORITIES, PROJECTS, STAGES, byUrgency, projectName, type Task } from "../model";
import { NEW_VIEW, useName, useStore, type ListView } from "../store";
import { Due, PriorityMark, StageMark } from "../parts";

export function Tasks({ openId }: { openId: string | null }) {
  const { tasks, people, settings, view, setView } = useStore();
  const name = useName();
  const { columns } = view;

  // Asking for the done stage shows done tasks, whatever the setting says.
  const hidingDone = !settings.showDoneInLists && view.stage !== "done";
  const search = view.search.trim().toLowerCase();
  const rows = tasks
    .filter(
      (t) =>
        !(hidingDone && t.stage === "done") &&
        (view.stage === "all" || t.stage === view.stage) &&
        (view.owner === "all" || (t.ownerId ?? "nobody") === view.owner) &&
        (view.priority === "all" || t.priority === view.priority) &&
        t.title.toLowerCase().includes(search),
    )
    .sort(byUrgency);

  const groups = view.grouped
    ? PROJECTS.map((p) => ({ id: p.id, name: p.name, rows: rows.filter((t) => t.projectId === p.id) })).filter(
        (g) => g.rows.length > 0,
      )
    : [{ id: "all", name: null, rows }];

  const filtered = view.search !== "" || view.stage !== "all" || view.owner !== "all" || view.priority !== "all";
  const clear = () => setView({ search: "", stage: NEW_VIEW.stage, owner: NEW_VIEW.owner, priority: NEW_VIEW.priority });
  const columnCount = 1 + Object.values(columns).filter(Boolean).length;

  const row = (task: Task) => (
    <TableRow key={task.id}>
      <TableCell className="role-default">
        <span className={openId === task.id ? "block min-w-48 role-strong" : "block min-w-48"}>
          <Link href={`#/tasks/${task.id}`} aria-current={openId === task.id || undefined}>
            {task.title}
          </Link>
        </span>
      </TableCell>
      {columns.owner && (
        <TableCell className="whitespace-nowrap role-default">{name(task.ownerId)}</TableCell>
      )}
      {columns.due && (
        <TableCell className="whitespace-nowrap role-default">
          <Due task={task} />
        </TableCell>
      )}
      {columns.priority && (
        <TableCell className="whitespace-nowrap role-default">
          <PriorityMark priority={task.priority} />
        </TableCell>
      )}
      {columns.stage && (
        <TableCell className="whitespace-nowrap role-default">
          <StageMark stage={task.stage} />
        </TableCell>
      )}
      {columns.project && (
        <TableCell className="whitespace-nowrap role-default">{projectName(task.projectId)}</TableCell>
      )}
    </TableRow>
  );

  return (
    <div className="flex flex-col gap-4">
      <div role="search" aria-label="Filter tasks" className="flex flex-wrap gap-2">
        <Input
          type="search"
          aria-label="Search by title"
          placeholder="Search by title"
          value={view.search}
          onChange={(e) => setView({ search: e.target.value })}
          className="w-full sm:w-60"
        />
        <Select
          aria-label="Stage"
          value={view.stage}
          onChange={(e) => setView({ stage: e.target.value as ListView["stage"] })}
          className="w-full sm:w-40"
        >
          <option value="all">All stages</option>
          {STAGES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Owner"
          value={view.owner}
          onChange={(e) => setView({ owner: e.target.value })}
          className="w-full sm:w-44"
        >
          <option value="all">All owners</option>
          <option value="nobody">Nobody</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Priority"
          value={view.priority}
          onChange={(e) => setView({ priority: e.target.value as ListView["priority"] })}
          className="w-full sm:w-40"
        >
          <option value="all">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.value === "none" ? "No priority" : p.label}
            </option>
          ))}
        </Select>
        {filtered && (
          <Button variant="ghost" onClick={clear}>
            Clear filters
          </Button>
        )}
      </div>

      <p role="status" className="text-small role-subtle">
        {rows.length} {rows.length === 1 ? "task" : "tasks"}
        {hidingDone && (
          <>
            . Done tasks are hidden: change this in <Link href="#/settings">Settings</Link>.
          </>
        )}
      </p>

      {rows.length === 0 ? (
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
        <Density value="compact">
          <Table aria-label="Tasks">
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                {columns.owner && <TableHead>Owner</TableHead>}
                {columns.due && <TableHead>Due</TableHead>}
                {columns.priority && <TableHead>Priority</TableHead>}
                {columns.stage && <TableHead>Stage</TableHead>}
                {columns.project && <TableHead>Project</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((group) => (
                <Fragment key={group.id}>
                  {group.name && (
                    <TableRow>
                      <TableHead colSpan={columnCount} scope="colgroup" className="role-strong">
                        {group.name} ({group.rows.length})
                      </TableHead>
                    </TableRow>
                  )}
                  {group.rows.map(row)}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </Density>
      )}
    </div>
  );
}
