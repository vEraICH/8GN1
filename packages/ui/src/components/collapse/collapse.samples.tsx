import * as React from "react";
import { Button } from "../button/button";
import { Collapse } from "./collapse";

/** Points down while the section is closed and up while it is open. */
const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={open ? "rotate-180 transition-transform motion-reduce:transition-none" : "transition-transform motion-reduce:transition-none"}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

function Section({ startOpen }: { startOpen: boolean }) {
  const [open, setOpen] = React.useState(startOpen);
  const id = React.useId();
  return (
    <div className="max-w-sm">
      {/* The title says what opens. The button beside it is an icon, so it has its name in `aria-label`. */}
      <div className="flex items-center gap-2">
        <h3 className="text-body role-strong">Task details</h3>
        <Button variant="ghost" size="sm" iconOnly aria-label={open ? "Hide details" : "Show details"} aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen((o) => !o)}>
          <Chevron open={open} />
        </Button>
      </div>
      <Collapse open={open}>
        <ul id={id} className="mt-2 grid gap-1.5 rounded-lg border border-border bg-surface p-3 text-small text-foreground">
          <li>Owner: Robin</li>
          <li>Due: 12 March</li>
          <li>Estimate: 6 hours</li>
        </ul>
      </Collapse>
      <p className="mt-3 text-small text-muted">Content below moves down and up with the section.</p>
    </div>
  );
}

/** Open. Press the button to close it; the line below moves up as it closes. */
export const open = () => <Section startOpen />;

/** Closed. The content is not in the page at all until it is opened. */
export const closed = () => <Section startOpen={false} />;
