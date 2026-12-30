import * as React from "react";
import { createRoot } from "react-dom/client";
import { Dialog, DialogContent, DialogTitle } from "../src/components/dialog/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Hint, TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of popover-faults.spec.ts.
export interface Case {
  /** `keeps`: an owner that says no. `changes`: the test takes the field away or disables the button. `label`: a label
   *  around the button. `hint`: a tooltip around all of it. */
  kind: "keeps" | "changes" | "label" | "hint";
  dialog?: boolean;
}

declare global {
  interface Window {
    told: boolean[];
    takeField: () => void;
    disable: () => void;
  }
}

function One({ kind }: Case) {
  const [field, setField] = React.useState(true);
  const [disabled, setDisabled] = React.useState(false);
  React.useEffect(() => {
    window.takeField = () => setField(false);
    window.disable = () => setDisabled(true);
  }, []);
  const [opened, setOpened] = React.useState(false);
  const keeps = { open: opened, onOpenChange: (open: boolean) => (open ? setOpened(true) : void window.told.push(open)) };
  const popover = (
    <Popover {...(kind === "keeps" && keeps)}>
      <PopoverTrigger disabled={disabled}>Open</PopoverTrigger>
      <PopoverContent aria-label="Filters" className="w-56 p-3">
        {field && <input aria-label="Words" />}
      </PopoverContent>
    </Popover>
  );
  if (kind === "label") return <label>Label words {popover}</label>;
  if (kind === "hint")
    return (
      <Hint label="Tip">
        <div>{popover}</div>
      </Hint>
    );
  return popover;
}

export function draw(it: Case) {
  window.told = [];
  document.body.replaceChildren();
  const root = document.body.appendChild(document.createElement("div"));
  const inside = (
    <>
      <One {...it} />
      <p style={{ marginTop: 200 }}>Empty place</p>
    </>
  );
  createRoot(root).render(
    <TooltipProvider>
      {it.dialog ? (
        <Dialog defaultOpen>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Around</DialogTitle>
            {inside}
          </DialogContent>
        </Dialog>
      ) : (
        inside
      )}
    </TooltipProvider>,
  );
}
