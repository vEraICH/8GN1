import * as React from "react";
import { Button } from "../button/button";
import { ConfirmDialog } from "./confirm-dialog";

/** A confirm dialog is controlled, so each sample holds whether it is open. */
function Ask({ trigger, ...props }: { trigger: string } & Omit<React.ComponentProps<typeof ConfirmDialog>, "open" | "onOpenChange" | "onConfirm">) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="secondary" data-sample-trigger="click" onClick={() => setOpen(true)}>
        {trigger}
      </Button>
      <ConfirmDialog open={open} onOpenChange={setOpen} onConfirm={() => setOpen(false)} {...props} />
    </>
  );
}

/** The default: a destructive action. Cancel has the focus when it opens. */
export const destructive = () => (
  <Ask trigger="Delete project" title="Delete this project?" description="Its 14 tasks are deleted with it. This cannot be undone." confirmLabel="Delete project" />
);

/** An action that is not destructive uses the primary button. */
export const notDestructive = () => (
  <Ask trigger="Send for review" destructive={false} title="Send for review?" description="Three reviewers are notified by email." confirmLabel="Send" />
);

/** A description that is more than a sentence: a list of what will happen. */
export const withList = () => (
  <Ask
    trigger="Close account"
    title="Close this account?"
    confirmLabel="Close account"
    description={
      <ul style={{ margin: 0, paddingLeft: 18, listStyle: "disc" }}>
        <li>All projects are deleted.</li>
        <li>Members lose access at once.</li>
        <li>Invoices stay available for seven years.</li>
      </ul>
    }
  />
);

/** Busy: while the action runs, both buttons are disabled and the dialog cannot be dismissed. */
export const busy = () => (
  <Ask trigger="Delete project (busy)" busy busyLabel="Deleting…" title="Delete this project?" description="Its 14 tasks are deleted with it. This cannot be undone." confirmLabel="Delete project" />
);
