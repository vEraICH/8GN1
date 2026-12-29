import * as React from "react";
import { createRoot } from "react-dom/client";
import { Dialog, DialogContent, DialogTitle } from "../src/components/dialog/dialog";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";

// The page of popover-focus.spec.ts: a popover's button on its own, or in a place that can take the focus itself,
// on the page or in a Dialog.
export interface Case {
  /** What is around the button: nothing, a row (`tabIndex` 0), or a section (-1) whose owner takes the focus on closing. */
  place?: "row" | "section";
  dialog?: boolean;
}

function Filters({ onClose }: { onClose?: () => void }) {
  return (
    <Popover onOpenChange={(open) => void (!open && onClose?.())}>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent aria-label="Filters" className="w-56 p-3">
        <input aria-label="Words" />
        <PopoverClose>Apply</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

function Drawn({ place, dialog }: Case) {
  const around = React.useRef<HTMLDivElement>(null);
  const inside = place ? (
    <div ref={around} role="group" aria-label="Place" tabIndex={place === "row" ? 0 : -1} style={{ padding: 8 }}>
      <span>Place words</span> <Filters onClose={place === "section" ? () => around.current!.focus() : undefined} />
    </div>
  ) : (
    <Filters />
  );
  const page = (
    <>
      <input aria-label="Berth" />
      {inside}
      <p style={{ marginTop: 200 }}>Empty place</p>
    </>
  );
  if (!dialog) return page;
  return (
    <Dialog defaultOpen>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Around</DialogTitle>
        {page}
      </DialogContent>
    </Dialog>
  );
}

/** `safari`: Safari on a Mac and an iPhone gives a pressed button no focus, but what can take it around the button. The
 *  browsers that run this test give it, so it is taken from them. */
export function draw(it: Case, safari: boolean) {
  if (safari)
    window.addEventListener("mousedown", (event) => {
      const button = (event.target as Element).closest("button");
      if (!button || event.defaultPrevented) return;
      event.preventDefault();
      const around = button.parentElement!.closest<HTMLElement>("[tabindex]");
      if (around) around.focus({ preventScroll: true });
      else (document.activeElement as HTMLElement | null)?.blur();
    });
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(<Drawn {...it} />);
}
