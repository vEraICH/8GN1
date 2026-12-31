import { Fragment } from "react";
import { Button, EmptyState, Input, Link, Select, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@8gn1/ui";
import { byDue, PRIORITIES, PROJECTS, STAGES, type Task } from "./model";
import { Due, PriorityBadge, StageBadge, TaskLink } from "./parts";
import { useStore } from "./store";

export function Tasks({ place, openId }: { place: string; openId: string | null }) {
  const { tasks, people, settings, view, setView, personName } = useStore();
  const { columns } = view;
  const set = (change: Partial<typeof view>) => setView((now) => ({ ...now, ...change }));

  // Asking for the Done stage shows done tasks, whatever the setting says.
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
    .sort(byDue);
  const filtered = search !== "" || view.stage !== "all" || view.owner !== "all" || view.priority !== "all";
  const clear = () => set({ search: "", stage: "all", owner: "all", priority: "all" });

  const groups = view.grouped
    ? PROJECTS.map((p) => ({ name: p.name, rows: rows.filter((t) => t.projectId === p.id) })).filter((g) => g.rows.length)
    : [{ name: null, rows }];
  const width = 1 + Object.values(columns).filter(Boolean).length;

  const row = (task: Task) => (
    <TableRow key={task.id}>
      <TableCell className="role-default">
        {/* 8gn1: breaks table.md, rule 5 -- titles are long, so they wrap to stay readable on a phone */}
        <div className="min-w-48 wrap-break-word">
          <TaskLink task={task} place={place} current={task.id === openId} />
        </div>
      </TableCell>
      {columns.owner && <TableCell className="role-subtle whitespace-nowrap">{personName(task.ownerId)}</TableCell>}
      {columns.due && (
        <TableCell className="role-subtle whitespace-nowrap">
          <Due task={task} />
        </TableCell>
      )}
      {columns.priority && (
        <TableCell className="whitespace-nowrap">
          <PriorityBadge priority={task.priority} />
        </TableCell>
      )}
      {columns.stage && (
        <TableCell className="whitespace-nowrap">
          <StageBadge stage={task.stage} />
        </TableCell>
      )}
      {columns.project && (
        <TableCell className="role-subtle whitespace-nowrap">{PROJECTS.find((p) => p.id === task.projectId)?.name}</TableCell>
      )}
    </TableRow>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="search" aria-label="Search by title" placeholder="Search by title" value={view.search} onChange={(e) => set({ search: e.target.value })} className="w-full sm:w-56" />
        <Select aria-label="Stage" value={view.stage} onChange={(e) => set({ stage: e.target.value })} className="w-full sm:w-40">
          <option value="all">All stages</option>
          {STAGES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        <Select aria-label="Owner" value={view.owner} onChange={(e) => set({ owner: e.target.value })} className="w-full sm:w-44">
          <option value="all">All owners</option>
          <option value="nobody">Nobody</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Priority" value={view.priority} onChange={(e) => set({ priority: e.target.value })} className="w-full sm:w-44">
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

      <p className="text-small role-subtle" role="status">
        {rows.length === 1 ? "1 task" : `${rows.length} tasks`}
        {hidingDone && (
          <>
            . Done tasks are hidden: <Link href="#/settings">change in Settings</Link>
          </>
        )}
      </p>

      {rows.length === 0 ? (
        <div className="h-64">
          <EmptyState
            title={filtered ? "No tasks match these filters" : "No tasks yet"}
            action={
              filtered ? (
                <Button variant="secondary" size="sm" onClick={clear}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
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
              <Fragment key={group.name ?? "all"}>
                {group.name && (
                  <TableRow>
                    <TableHead colSpan={width} scope="colgroup" className="role-strong">
                      {group.name} ({group.rows.length})
                    </TableHead>
                  </TableRow>
                )}
                {group.rows.map(row)}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
