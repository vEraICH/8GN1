import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { ConfirmDialog } from "../src/components/confirm-dialog/confirm-dialog";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../src/components/dialog/dialog";

// The page of dialog-footer.spec.ts: a dialog that is open, with these buttons.
export interface Case {
  /** The words of the buttons of a `Dialog`, as they are written. Without them it is a `ConfirmDialog`. */
  buttons?: string[];
  cancel?: string;
  confirm?: string;
  busy?: boolean;
  /** One button of each size, in place of `buttons`. */
  sizes?: boolean;
  /** A client's own classes, on the footer and on each button in it. */
  className?: string;
  buttonClass?: string;
  rtl?: boolean;
}

function Drawn({ buttons, cancel, confirm = "Delete project", busy, sizes, className, buttonClass }: Case) {
  if (!buttons && !sizes)
    return <ConfirmDialog open onOpenChange={() => {}} onConfirm={() => {}} title="Delete this project?" description="It cannot be undone." cancelLabel={cancel} confirmLabel={confirm} busyLabel={confirm} busy={busy} />;
  return (
    <Dialog open>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Berth plan</DialogTitle>
        </DialogHeader>
        <DialogFooter className={className}>
          {sizes &&
            (["xs", "sm", "md", "lg"] as const).map((size) => (
              <Button key={size} size={size} variant="secondary">
                {size}
              </Button>
            ))}
          {buttons?.map((words, i) => (
            <Button key={words} className={buttonClass} variant={i === buttons.length - 1 ? "primary" : "ghost"}>
              {words}
            </Button>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function draw(it: Case) {
  if (it.rtl) document.documentElement.dir = "rtl";
  createRoot(document.body.appendChild(document.createElement("div"))).render(<Drawn {...it} />);
}
