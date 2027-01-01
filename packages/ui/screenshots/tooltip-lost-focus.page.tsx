import { createRoot } from "react-dom/client";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

// The page of tooltip-lost-focus.spec.ts: a button with a tooltip and a text box, on the page or in a dialog. F2 in the box
// gives the button the focus and takes it back in one go, as when a menu gives it back and the app takes it further.
const Both = () => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger id="tool">Tool</TooltipTrigger>
      <TooltipContent>About the tool</TooltipContent>
    </Tooltip>
    <textarea
      aria-label="Words"
      onKeyDown={(event) => {
        if (event.key !== "F2") return;
        document.getElementById("tool")!.focus();
        event.currentTarget.focus();
      }}
    />
  </TooltipProvider>
);

export function draw(inDialog: boolean) {
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    inDialog ? (
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Edit</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Both />
          </DialogBody>
        </DialogContent>
      </Dialog>
    ) : (
      <Both />
    ),
  );
}
