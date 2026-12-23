import * as React from "react";
import { Button } from "../button/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../dialog/dialog";

export interface ConfirmDialogProps {
  open: boolean;
  /** Called with false for Cancel, Escape and a click outside. Not called while `busy`: a request already sent is not taken back. */
  onOpenChange: (open: boolean) => void;
  /** The question, naming what is about to happen: "Remove Ines Ferrer?". */
  title: string;
  /** What it does, and what it cannot undo. */
  description: React.ReactNode;
  /** The verb on the confirming button: "Remove member". */
  confirmLabel: string;
  /** The confirming button while the request is out; defaults to `confirmLabel`. */
  busyLabel?: string;
  /** The confirming button's look: true (the default) for an action that ends something; false for a plain primary. */
  destructive?: boolean;
  busy?: boolean;
  cancelLabel?: string;
  /** Sent only from the confirming button. The caller closes the dialog when its request is done. */
  onConfirm: () => void;
}

/**
 * Asks before a one-way action (UX-Enhance-EP2): a `Dialog` that says what will happen, starts focus on **Cancel** (not on the action that cannot be taken
 * back), cancels on Escape and on a click outside, and sends nothing until the confirming button is pressed. Replaces the browser's `window.confirm`.
 */
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, busyLabel, destructive = true, busy = false, cancelLabel = "Cancel", onConfirm }: ConfirmDialogProps) {
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          cancelRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {/* A sentence is a paragraph; a richer description (a list of what happens) is a block, because a list cannot sit inside a <p>. */}
          {typeof description === "string" ? <DialogDescription>{description}</DialogDescription> : <DialogDescription asChild><div>{description}</div></DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <Button ref={cancelRef} variant="ghost" onClick={() => onOpenChange(false)} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={destructive ? "destructive" : "primary"} onClick={onConfirm} disabled={busy}>
            {busy ? (busyLabel ?? confirmLabel) : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
