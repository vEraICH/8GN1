import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card";

/** A card of details that appears when the pointer rests on a link. */
export const details = () => (
  <p className="text-sm text-foreground">
    Blocked by{" "}
    <HoverCard>
      <HoverCardTrigger asChild>
        <a href="#task-18" className="font-medium text-primary underline" data-sample-trigger="hover">
          Redraw the harbour map
        </a>
      </HoverCardTrigger>
      <HoverCardContent>
        <div className="border-b border-border p-3">
          <div className="text-sm font-medium text-foreground">Redraw the harbour map</div>
          <div className="text-xs text-muted">Task 18 in Harbour redesign</div>
        </div>
        <dl className="grid grid-cols-4 gap-y-1.5 p-3">
          <dt className="text-muted">Owner</dt>
          <dd className="col-span-3 text-foreground">Robin</dd>
          <dt className="text-muted">Status</dt>
          <dd className="col-span-3 text-foreground">In progress</dd>
          <dt className="text-muted">Due</dt>
          <dd className="col-span-3 text-foreground">12 March</dd>
        </dl>
      </HoverCardContent>
    </HoverCard>
    .
  </p>
);
