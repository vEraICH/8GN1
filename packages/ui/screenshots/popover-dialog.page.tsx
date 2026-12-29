import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Shell, ShellMain, ShellNav, ShellNavSection } from "../src/components/shell/shell";
import { TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of popover-dialog.spec.ts: a Dialog written inside a Popover.
export interface Case {
  /** What the popover itself is in. */
  around?: "dialog" | "form" | "shell";
  strict?: boolean;
  /** The button of the dialog goes when the dialog opens, and does not come back: in the same moment, or after. */
  takenAway?: "at once" | "later";
  /** The dialog is open from the start, and so is the popover. */
  atOnce?: boolean;
}

function Rename({ takenAway, atOnce }: Case) {
  const [open, setOpen] = React.useState(atOnce ?? false);
  const [gone, setGone] = React.useState(false);
  if (takenAway === "at once" && open && !gone) setGone(true);
  React.useEffect(() => void (takenAway === "later" && open && setGone(true)), [takenAway, open]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!gone && (
        <DialogTrigger asChild>
          <Button>Rename</Button>
        </DialogTrigger>
      )}
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Rename it</DialogTitle>
        <input aria-label="Name" />
        <Popover>
          <PopoverTrigger>Colour</PopoverTrigger>
          <PopoverContent aria-label="Colours">
            <input aria-label="Hex" />
          </PopoverContent>
        </Popover>
        <DropdownMenu>
          <DropdownMenuTrigger>Kind</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Folder</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Dialog>
          <DialogTrigger>Delete</DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Delete it?</DialogTitle>
            <DialogClose>Keep</DialogClose>
          </DialogContent>
        </Dialog>
        <DialogFooter>
          <PopoverClose>Done with both</PopoverClose>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Drawn(it: Case) {
  const [sent, setSent] = React.useState(0);
  const more = (
    <Popover defaultOpen={it.atOnce}>
      <PopoverTrigger asChild>
        <Button>More</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="More">
        <Rename {...it} />
      </PopoverContent>
    </Popover>
  );
  const page = (
    <>
      {it.around === "form" ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSent((n) => n + 1);
          }}
        >
          {more}
        </form>
      ) : (
        more
      )}
      <output>{sent}</output>
      <p style={{ marginTop: 300 }}>Empty place</p>
    </>
  );
  if (it.around === "shell")
    return (
      <TooltipProvider>
        <Shell nav="side" defaultNavFolded>
          <ShellNav label="Main">
            <ShellNavSection label="More" icon={<svg />}>
              <Rename {...it} />
            </ShellNavSection>
          </ShellNav>
          <ShellMain>
            <p>Words</p>
          </ShellMain>
        </Shell>
      </TooltipProvider>
    );
  if (it.around !== "dialog") return page;
  return (
    <Dialog defaultOpen>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Around</DialogTitle>
        {page}
      </DialogContent>
    </Dialog>
  );
}

export function draw(it: Case) {
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(it.strict ? <React.StrictMode><Drawn {...it} /></React.StrictMode> : <Drawn {...it} />);
}
