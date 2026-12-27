import * as React from "react";
import { Button } from "../button/button";
import { Banner } from "./banner";

/** The five tones, each with its own icon. */
export const tones = () => (
  <div className="grid max-w-md gap-2">
    <Banner title="Read only">This record is locked while an import runs.</Banner>
    <Banner tone="success" title="Saved">
      Twelve records were updated.
    </Banner>
    <Banner tone="warning" title="Plan limit close">
      You have used 9 of 10 seats.
    </Banner>
    <Banner tone="danger" title="Import failed">
      Row 14 has no email address.
    </Banner>
    <Banner tone="accent" title="New: saved views">
      Keep a filter and open it again later.
    </Banner>
  </div>
);

/** With one action the person can take. */
export const withAction = () => (
  <div className="max-w-md">
    <Banner
      tone="warning"
      title="Plan limit close"
      action={
        <Button variant="secondary" size="sm">
          Add seats
        </Button>
      }
    >
      You have used 9 of 10 seats.
    </Banner>
  </div>
);

function Closable() {
  const [open, setOpen] = React.useState(true);
  if (!open) {
    return (
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        Show it again
      </Button>
    );
  }
  return (
    <Banner tone="accent" title="New: saved views" onClose={() => setOpen(false)} closeLabel="Close the note about saved views">
      Keep a filter and open it again later.
    </Banner>
  );
}

/** With a close button. The banner holds no state: you take it away. */
export const closable = () => (
  <div className="max-w-md">
    <Closable />
  </div>
);

/** One sentence and no title, for a short note. */
export const withoutTitle = () => (
  <div className="max-w-md">
    <Banner tone="success">Your changes are saved.</Banner>
  </div>
);
