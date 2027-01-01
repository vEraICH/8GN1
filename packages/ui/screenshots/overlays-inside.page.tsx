import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { ConfirmDialog } from "../src/components/confirm-dialog/confirm-dialog";
import { DateField } from "../src/components/date-field/date-field";
import { Density } from "../src/components/density/density";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../src/components/hover-card/hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Hint, TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of overlays-inside.spec.ts: each part that opens over the page, inside a Popover and inside a Dialog (#309).
export type Inner = "menu" | "dialog" | "confirm" | "tooltip" | "card" | "list" | "date" | "popover" | "menu with a question";
export interface Case {
  outer: "popover" | "dialog" | "popover in dialog";
  inner: Inner;
  rtl?: boolean;
  compact?: boolean;
  /** A browser without the popover feature. */
  old?: boolean;
}

function Question({ menu }: { menu?: boolean }) {
  const [asked, setAsked] = React.useState(false);
  return (
    <>
      {menu ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button>Row</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onSelect={() => setAsked(true)}>Remove the row</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button onClick={() => setAsked(true)}>Remove</Button>
      )}
      <ConfirmDialog open={asked} onOpenChange={setAsked} title="Remove it?" description="It goes." confirmLabel="Yes, remove" onConfirm={() => setAsked(false)} />
    </>
  );
}

function Date_() {
  const [day, setDay] = React.useState("2027-03-12");
  return <DateField label="Due" value={day} onValueChange={setDay} format={(it) => it} />;
}

const INNER: Record<Inner, () => React.ReactNode> = {
  menu: () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>Kind</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Folder</DropdownMenuItem>
        <DropdownMenuItem>A kind with a name that is much longer than the panel around it is wide</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  dialog: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Details</Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>All details</DialogTitle>
        <input aria-label="Reason" />
      </DialogContent>
    </Dialog>
  ),
  confirm: () => <Question />,
  "menu with a question": () => <Question menu />,
  tooltip: () => (
    <Hint label="A hint that is a good deal wider than the panel that holds its button" side="bottom">
      <Button>Help</Button>
    </Hint>
  ),
  card: () => (
    <HoverCard openDelay={0}>
      <HoverCardTrigger href="#ines">Ines</HoverCardTrigger>
      <HoverCardContent className="w-80 p-3">
        <a href="#profile">Her profile, at the far end of a card that is wider than the panel</a>
      </HoverCardContent>
    </HoverCard>
  ),
  list: () => (
    <Combobox>
      <ComboboxInput aria-label="Country" />
      <ComboboxContent>
        <ComboboxItem value="fr">France</ComboboxItem>
        <ComboboxItem value="jp">Japan</ComboboxItem>
      </ComboboxContent>
    </Combobox>
  ),
  date: () => <Date_ />,
  popover: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button>Shade</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Shades" className="w-96 p-3">
        <input aria-label="Hex" />
      </PopoverContent>
    </Popover>
  ),
};

function Outer({ outer, inner, shut }: Case & { shut: React.RefObject<() => void> }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    shut.current = () => setOpen(false);
  });
  const body = (
    <div className="flex flex-col items-start gap-2">
      <input aria-label="Note" className="w-40 border" />
      {INNER[inner]()}
      <p data-testid="words" className="h-64">Plain words</p>
    </div>
  );
  if (outer === "dialog")
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button>Open</Button>
        </DialogTrigger>
        <DialogContent size="sm" aria-describedby={undefined}>
          <DialogTitle>Outer</DialogTitle>
          {body}
        </DialogContent>
      </Dialog>
    );
  const popover = (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button>Open</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Outer" className="w-56 p-3">
        {body}
      </PopoverContent>
    </Popover>
  );
  if (outer === "popover") return popover;
  return (
    <Dialog defaultOpen>
      <DialogContent aria-describedby={undefined} className="min-h-96">
        <DialogTitle>Around</DialogTitle>
        {popover}
      </DialogContent>
    </Dialog>
  );
}

export function draw(it: Case) {
  if (it.old) delete (HTMLElement.prototype as Partial<HTMLElement>).showPopover;
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  document.documentElement.dir = it.rtl ? "rtl" : "ltr";
  const shut = { current: () => {} };
  (window as unknown as { shut: () => void }).shut = () => shut.current();
  createRoot(root).render(
    <React.StrictMode>
      <Density value={it.compact ? "compact" : "comfortable"}>
        <TooltipProvider delayDuration={0}>
          <div className="min-h-screen p-4">
            <Outer {...it} shut={shut} />
          </div>
        </TooltipProvider>
      </Density>
    </React.StrictMode>,
  );
}
