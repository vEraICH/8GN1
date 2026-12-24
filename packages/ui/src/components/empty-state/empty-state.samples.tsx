import { Button } from "../button/button";
import { EmptyState } from "./empty-state";

const tray = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 13l3-8h12l3 8v5a1 1 0 01-1 1H4a1 1 0 01-1-1v-5zm0 0h5l1 2h6l1-2h5" />
  </svg>
);

/** The least it can be: one line saying what is not here. */
export const titleOnly = () => (
  <div className="h-55 max-w-md rounded-lg border border-border bg-surface">
    <EmptyState title="No notifications" />
  </div>
);

/** With a second line saying what to do. */
export const withHint = () => (
  <div className="h-55 max-w-md rounded-lg border border-border bg-surface">
    <EmptyState title="No tasks yet" hint="Tasks you create or are given appear here." />
  </div>
);

/** With a mark, a hint and one action: the person's own filter emptied the list, so offer the way back. */
export const withAction = () => (
  <div className="h-55 max-w-md rounded-lg border border-border bg-surface">
    <EmptyState
      icon={tray}
      title="No tasks match these filters"
      hint="Three filters are on."
      action={
        <Button variant="secondary" size="sm">
          Clear filters
        </Button>
      }
    />
  </div>
);

/** Compact: one quiet line for a narrow place, such as an empty column. */
export const compact = () => (
  <div className="w-55 rounded-lg border border-border bg-surface p-2">
    <div className="px-2 py-1 text-xs font-medium text-foreground-2">In review</div>
    <EmptyState compact title="Nothing in review" />
  </div>
);
