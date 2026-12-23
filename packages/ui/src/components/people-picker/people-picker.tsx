"use client";

import * as React from "react";
import { Avatar } from "../avatar/avatar";
import { initials } from "../avatar-stack/avatar-stack";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { cn } from "../../lib/cn";

/**
 * The assignee picker (UX-02, P2–P5). Presentational: the caller fetches the people, builds the groups
 * (the shared `groupPeople` in contracts) and owns the search text, so this component knows nothing
 * about projects, roles or the API. Built on the DS Popover.
 *
 * Order: Assign to me · Unassigned · This project · Everyone else (collapsed). People only: work never belongs to an agent.
 * A search spans every group and opens the collapsed one if it matched — the caller reports that in
 * `groups.open`.
 *
 * The access guard (P5) lives here because it is a state of the PICKER, not of any one screen: picking
 * someone who can't see a private project either asks to add them (`canGrantAccess`) or explains why
 * not. The caller confirms nothing — `onChange(id, { grantAccess: true })` fires only after the user
 * pressed the confirm button.
 *
 * Keyboard: focus starts in the search box; ↓ moves into the options and between them, ↑ from the first
 * returns to the box; Enter/Space picks; `I` on the options picks "Assign to me"; Esc closes (Radix).
 */
export interface PickerPerson {
  id: string;
  name: string;
  /** Small secondary text — role and open count, assembled by the caller. */
  detail?: string;
  /** Marked "recent" (P3). */
  recent?: boolean;
  /** False → the row carries a "can't see KEY" tag and picking runs the guard. Default true. */
  canView?: boolean;
  /** The role the guard offers: contributor, or commenter for a workspace guest. Default contributor. */
  grantRole?: "contributor" | "commenter";
}

export interface PickerGroups {
  me: PickerPerson | null;
  project: PickerPerson[];
  everyone: PickerPerson[];
  /** The collapsed group, when a non-empty search matched into it. */
  open?: { everyone: boolean };
}

export interface PeoplePickerLabels {
  search: string;
  assignToMe: string;
  unassigned: string;
  thisProject: string;
  everyoneElse: string;
  recent: string;
  show: string;
  hide: string;
  empty: string;
  cantSee: (projectKey: string) => string;
  guardTitle: (name: string, projectKey: string) => string;
  guardBody: (name: string) => string;
  addAndAssign: (role: "contributor" | "commenter") => string;
  cancel: string;
  noAccess: string;
}

export const DEFAULT_PEOPLE_PICKER_LABELS: PeoplePickerLabels = {
  search: "Search people",
  assignToMe: "Assign to me",
  unassigned: "Unassigned",
  thisProject: "This project",
  everyoneElse: "Everyone else",
  recent: "recent",
  show: "Show",
  hide: "Hide",
  empty: "Nobody matches. Check the spelling or ask an admin to add them to the workspace.",
  cantSee: (key) => `can't see ${key}`,
  guardTitle: (name, key) => `${name} can't see ${key}.`,
  guardBody: (name) => `It's a private project and ${name} isn't a member.`,
  addAndAssign: (role) => `Add as ${role} and assign`,
  cancel: "Cancel",
  noAccess: "Only a project admin can add people to a private project.",
};

export interface PeoplePickerProps {
  /** The trigger (rendered `asChild`, so pass a single focusable element). */
  children: React.ReactElement;
  groups: PickerGroups;
  /** The current assignee id, or null for unassigned. */
  value: string | null;
  onChange: (id: string | null, opts: { grantAccess: boolean }) => void;
  query: string;
  onQueryChange: (query: string) => void;
  viewerId: string;
  projectKey: string;
  /** The viewer holds `project:manage_members`: the guard offers "Add … and assign". */
  canGrantAccess: boolean;
  labels?: Partial<PeoplePickerLabels>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const OPTION =
  "flex w-full items-center gap-2 rounded-[6px] px-2 py-1 text-left text-sm text-foreground outline-none " +
  "hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-surface-2 " +
  "aria-disabled:text-muted";
const TAG = "shrink-0 rounded-[4px] border border-border px-1 text-[10px] text-muted";

export function PeoplePicker({
  children, groups, value, onChange, query, onQueryChange, viewerId, projectKey, canGrantAccess,
  labels: labelOverrides, open, onOpenChange,
}: PeoplePickerProps) {
  const L = { ...DEFAULT_PEOPLE_PICKER_LABELS, ...labelOverrides };
  const uid = React.useId();
  const [everyoneShown, setEveryoneShown] = React.useState(false);
  const [guard, setGuard] = React.useState<PickerPerson | null>(null);
  const [refused, setRefused] = React.useState<PickerPerson | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const searching = query.trim() !== "";
  const everyoneOpen = everyoneShown || (searching && !!groups.open?.everyone);

  const reset = () => { setGuard(null); setRefused(null); };
  const options = () => Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);

  const pick = (p: PickerPerson | null) => {
    reset();
    if (p === null) return onChange(null, { grantAccess: false });
    if (p.canView === false) return canGrantAccess ? setGuard(p) : setRefused(p);
    onChange(p.id, { grantAccess: false });
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const all = options();
    const i = all.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); all[Math.min(i + 1, all.length - 1)]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (i <= 0) inputRef.current?.focus(); else all[i - 1]?.focus(); }
    else if ((e.key === "i" || e.key === "I") && !e.metaKey && !e.ctrlKey && !e.altKey && groups.me) { e.preventDefault(); pick(groups.me); }
  };

  const row = (p: PickerPerson, opts: { me?: boolean } = {}) => {
    const blocked = p.canView === false;
    return (
      <button
        key={opts.me ? `me-${p.id}` : p.id}
        type="button"
        role="option"
        tabIndex={-1}
        aria-selected={opts.me ? value === viewerId : value === p.id}
        aria-disabled={blocked && !canGrantAccess ? true : undefined}
        data-person={p.id}
        className={OPTION}
        onClick={() => pick(p)}
      >
        <Avatar size="md" fallback={initials(p.name)} aria-hidden />
        <span className="min-w-0 flex-1 truncate">
          {opts.me ? L.assignToMe : p.name}
          {p.recent ? <small className="ml-1 text-[11px] text-muted">{L.recent}</small> : null}
          {p.detail && !opts.me ? <small className="ml-1 text-[11px] text-muted">{p.detail}</small> : null}
        </span>
        {blocked ? <span className={cn(TAG, "border-danger/40 text-danger")}>{L.cantSee(projectKey)}</span> : null}
        {opts.me ? <kbd className={TAG} aria-hidden>I</kbd> : null}
        {(opts.me ? value === viewerId : value === p.id) ? <span aria-hidden className="shrink-0 text-primary">✓</span> : null}
      </button>
    );
  };

  const section = (key: "project" | "everyone", title: string, people: PickerPerson[]) => {
    const collapsible = key !== "project";
    if (people.length === 0) return null;
    const expanded = !collapsible || everyoneOpen;
    const hid = `${uid}-${key}`;
    return (
      <div role="group" aria-labelledby={hid} key={key}>
        <div className="flex items-center justify-between px-2 pb-0.5 pt-2 text-[11px] font-medium uppercase tracking-wide text-muted">
          <span id={hid}>{title} ({people.length})</span>
          {collapsible && !searching ? (
            <button
              type="button"
              className="rounded-[4px] px-1 normal-case tracking-normal hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-ring"
              aria-expanded={expanded}
              aria-label={`${expanded ? L.hide : L.show} ${title}`}
              onClick={() => setEveryoneShown((s) => !s)}
            >
              {expanded ? L.hide : L.show}
            </button>
          ) : null}
        </div>
        {expanded ? people.map((p) => row(p)) : null}
      </div>
    );
  };

  const unassigned = (
    <button
      type="button" role="option" tabIndex={-1} aria-selected={value === null} className={OPTION}
      onClick={() => pick(null)} data-person=""
    >
      <span aria-hidden className="inline-block h-5 w-5 shrink-0 rounded-full border border-dashed border-border-strong" />
      <span className="flex-1">{L.unassigned}</span>
      {value === null ? <span aria-hidden className="shrink-0 text-primary">✓</span> : null}
    </button>
  );

  const sections = [
    section("project", L.thisProject, groups.project),
    section("everyone", L.everyoneElse, groups.everyone),
  ];
  const nothing = !groups.me && groups.project.length + groups.everyone.length === 0;
  const grantRole = guard?.grantRole ?? "contributor";

  return (
    <Popover open={open} onOpenChange={(o) => { if (!o) { reset(); onQueryChange(""); } onOpenChange?.(o); }}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-72 p-1"
        onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}
      >
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder={L.search}
          aria-label={L.search}
          className="mb-1 w-full rounded-[6px] border border-border-strong bg-surface px-2 py-1 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring"
          onChange={(e) => { reset(); onQueryChange(e.target.value); }}
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); options()[0]?.focus(); } }}
        />
        {guard ? (
          <div role="alert" className="mb-1 rounded-[6px] border border-warning/40 bg-surface-2 p-2 text-sm">
            <p><b>{L.guardTitle(guard.name, projectKey)}</b> {L.guardBody(guard.name)}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                className="rounded-[6px] bg-primary px-2 py-1 text-xs font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => { const g = guard; reset(); onChange(g.id, { grantAccess: true }); }}
              >
                {L.addAndAssign(grantRole)}
              </button>
              <button type="button" className="rounded-[6px] border border-border-strong px-2 py-1 text-xs focus-visible:ring-2 focus-visible:ring-ring" onClick={reset}>
                {L.cancel}
              </button>
            </div>
          </div>
        ) : null}
        {refused ? (
          <p role="alert" className="mb-1 rounded-[6px] border border-danger/40 bg-surface-2 p-2 text-sm">
            <b>{L.guardTitle(refused.name, projectKey)}</b> {L.noAccess}
          </p>
        ) : null}
        <div ref={listRef} role="listbox" aria-label={L.search} className="max-h-80 overflow-y-auto" onKeyDown={onListKey}>
          {!searching ? (
            <>
              {groups.me ? row(groups.me, { me: true }) : null}
              {unassigned}
            </>
          ) : groups.me ? row(groups.me) : null}
          {sections}
        </div>
        {searching && nothing ? <p className="px-2 py-3 text-sm text-muted">{L.empty}</p> : null}
      </PopoverContent>
    </Popover>
  );
}
