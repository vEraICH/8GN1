import * as React from "react";
import { createRoot } from "react-dom/client";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

// The page of popover-unseen.spec.ts: a popover that a `showModal()` would close without Safari saying so.
export interface Case {
  /** The dialog and the popover in it are open from the start. */
  start?: "alone" | "owner keeps it" | "in a popover" | "with a menu" | "with a list" | "with a tooltip" | "by its button";
  /** A dialog beside the popover, opened from a field's `onBlur`. */
  blur?: "alone" | "owner keeps it";
  /** A popover in a popover, both open, and a key in the inner one that opens a dialog beside them. */
  pair?: boolean;
  strict?: boolean;
  /** As a browser without the popover feature. */
  old?: boolean;
}

type Told = (what: string) => void;

function Start({ start, told }: Case & { told: Told }) {
  const inner = (
    <Popover defaultOpen onOpenChange={(open) => told(`inner ${open}`)}>
      <PopoverTrigger>Shade</PopoverTrigger>
      <PopoverContent aria-label="Shades">
        <input aria-label="Number" />
      </PopoverContent>
    </Popover>
  );
  return (
    <Dialog defaultOpen={start !== "by its button"}>
      <DialogTrigger>Rename</DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Rename it</DialogTitle>
        <input aria-label="Name" />
        <Popover {...(start === "owner keeps it" ? { open: true } : { defaultOpen: true })} onOpenChange={(open) => told(`popover ${open}`)}>
          <PopoverTrigger>Colour</PopoverTrigger>
          <PopoverContent aria-label="Colours">
            <input aria-label="Hex" />
            {start === "in a popover" && inner}
          </PopoverContent>
        </Popover>
        {start === "with a menu" && (
          <DropdownMenu defaultOpen>
            <DropdownMenuTrigger>Kind</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Folder</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {start === "with a list" && (
          <Combobox defaultOpen>
            <ComboboxInput aria-label="Country" />
            <ComboboxContent>
              <ComboboxItem value="fr">France</ComboboxItem>
            </ComboboxContent>
          </Combobox>
        )}
        {start === "with a tooltip" && (
          <TooltipProvider>
            <Tooltip defaultOpen>
              <TooltipTrigger>Help</TooltipTrigger>
              <TooltipContent>Words</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Blur({ blur, told }: Case & { told: Told }) {
  const [asked, setAsked] = React.useState(false);
  const [kept, setKept] = React.useState(false);
  const change = (open: boolean) => {
    told(`popover ${open}`);
    if (open) setKept(true);
  };
  return (
    <>
      <Popover {...(blur === "owner keeps it" ? { open: kept, onOpenChange: change } : { onOpenChange: (open: boolean) => told(`popover ${open}`) })}>
        <PopoverTrigger>More</PopoverTrigger>
        <PopoverContent aria-label="More">
          <input aria-label="Field" onBlur={() => setAsked(true)} />
        </PopoverContent>
      </Popover>
      <Dialog open={asked} onOpenChange={setAsked}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Keep it?</DialogTitle>
          <input aria-label="Answer" />
        </DialogContent>
      </Dialog>
      <p style={{ marginTop: 300 }}>Empty place</p>
    </>
  );
}

function Pair({ told }: { told: Told }) {
  const [asked, setAsked] = React.useState(false);
  return (
    <>
      <Popover onOpenChange={(open) => told(`outer ${open}`)}>
        <PopoverTrigger>More</PopoverTrigger>
        <PopoverContent aria-label="More">
          <Popover onOpenChange={(open) => told(`inner ${open}`)}>
            <PopoverTrigger>Shade</PopoverTrigger>
            <PopoverContent aria-label="Shades">
              <input aria-label="Number" onKeyDown={(event) => event.key === "F2" && setAsked(true)} />
            </PopoverContent>
          </Popover>
        </PopoverContent>
      </Popover>
      <Dialog open={asked} onOpenChange={setAsked}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Keep it?</DialogTitle>
          <input aria-label="Answer" />
        </DialogContent>
      </Dialog>
    </>
  );
}

function Drawn(it: Case) {
  const [log, setLog] = React.useState<string[]>([]);
  const told = React.useCallback<Told>((what) => setLog((all) => [...all, what]), []);
  return (
    <>
      {it.pair ? <Pair told={told} /> : it.blur ? <Blur {...it} told={told} /> : <Start {...it} told={told} />}
      <output>{log.join(", ")}</output>
    </>
  );
}

export function draw(it: Case) {
  if (it.old) delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(it.strict ? <React.StrictMode><Drawn {...it} /></React.StrictMode> : <Drawn {...it} />);
}
