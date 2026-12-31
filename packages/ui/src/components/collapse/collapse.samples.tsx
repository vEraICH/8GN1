import * as React from "react";
import { Button } from "../button/button";
import { Collapse } from "./collapse";

function Section({ startOpen }: { startOpen: boolean }) {
  const [open, setOpen] = React.useState(startOpen);
  const id = React.useId();
  return (
    <div className="max-w-sm">
      <Button variant="ghost" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {open ? "Hide details" : "Show details"}
      </Button>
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
