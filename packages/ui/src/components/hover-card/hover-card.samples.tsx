import { Link } from "../link/link";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card";

/** A card of details that appears when the pointer rests on a link. */
export const details = () => (
  <p className="text-small role-default">
    Blocked by{" "}
    <HoverCard>
      <HoverCardTrigger asChild>
        <Link href="#task-18" data-sample-trigger="hover">
          Redraw the harbour map
        </Link>
      </HoverCardTrigger>
      <HoverCardContent>
        <div className="border-b border-border p-3">
          <div className="text-small role-strong">Redraw the harbour map</div>
          <div className="role-subtle">Task 18 in Harbour redesign</div>
        </div>
        <dl className="grid grid-cols-4 gap-y-1.5 p-3">
          <dt className="role-subtle">Owner</dt>
          <dd className="col-span-3">Robin</dd>
          <dt className="role-subtle">Status</dt>
          <dd className="col-span-3">In progress</dd>
          <dt className="role-subtle">Due</dt>
          <dd className="col-span-3">12 March</dd>
        </dl>
      </HoverCardContent>
    </HoverCard>
    .
  </p>
);
