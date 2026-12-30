import * as React from "react";
import { createRoot } from "react-dom/client";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { DateField } from "../src/components/date-field/date-field";
import { Dialog, DialogBody, DialogContent, DialogTitle } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuItemIndicator, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Shell, ShellBar, ShellMain, ShellNav, ShellNavFooter } from "../src/components/shell/shell";
import { Table, TableBody, TableCell, TableRow } from "../src/components/table/table";
import { TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of one-press.spec.ts: something open over a popover, and one press beside both.
export interface Case {
  /** What stands in the popover "Filters". */
  inside: "menu" | "popover" | "list" | "deep" | "late menu" | "ticks" | "date" | "own popover" | "own dialog" | "own box";
  /** Where "Filters" stands. `page`, `table` and `body` scroll: the page of a shell, a wide table beside it, a dialog's body. */
  around?: "dialog" | "drawer" | "page" | "table" | "body";
  /** The menu or the inner popover is open from the start, and so is "Filters". */
  start?: boolean;
  strict?: boolean;
  /** "Filters" has a movement of the client's own that never ends. */
  endless?: boolean;
}

type Told = (what: string) => void;

const Menu = ({ told, start }: { told: Told; start?: boolean }) => (
  <DropdownMenu defaultOpen={start} onOpenChange={(open) => told(`menu ${open}`)}>
    <DropdownMenuTrigger>Sort</DropdownMenuTrigger>
    <DropdownMenuContent aria-label="Orders">
      <DropdownMenuItem>Name</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

const Inner = ({ told, start, children }: { told: Told; start?: boolean; children?: React.ReactNode }) => (
  <Popover defaultOpen={start} onOpenChange={(open) => told(`inner ${open}`)}>
    <PopoverTrigger>Shade</PopoverTrigger>
    <PopoverContent aria-label="Shades" align="start" className="w-48 p-2">
      <p>Pick one</p>
      {children ?? <input aria-label="Number" className="w-full" />}
    </PopoverContent>
  </Popover>
);

/** A menu, and beside it something of the client's own on the bare browser: it tells when it closes. */
function Own({ told, dialog }: { told: Told; dialog?: boolean }) {
  const own = React.useRef<HTMLDialogElement & HTMLDivElement>(null);
  React.useEffect(() => {
    const el = own.current!;
    const closed = (event: Event) => (event as ToggleEvent).newState !== "open" && told("own false");
    el.addEventListener(dialog ? "close" : "toggle", closed);
    return () => el.removeEventListener(dialog ? "close" : "toggle", closed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <Menu told={told} />
      <button type="button" onClick={() => (dialog ? own.current!.showModal() : own.current!.showPopover())}>
        Own
      </button>
      {dialog ? (
        <dialog ref={own} aria-label="Own one">
          <button type="button" onClick={(event) => event.currentTarget.remove()}>
            In it
          </button>
        </dialog>
      ) : (
        <div ref={own} role="group" aria-label="Own one" {...{ popover: "auto" }}>
          Words
        </div>
      )}
    </>
  );
}

function Inside({ inside, start, told }: Case & { told: Told }) {
  const [day, setDay] = React.useState("2026-12-30");
  const [late, setLate] = React.useState(false);
  if (inside === "menu") return <Menu told={told} start={start} />;
  if (inside === "own popover" || inside === "own dialog") return <Own told={told} dialog={inside === "own dialog"} />;
  // A dialog that is no window: only a box among the words.
  if (inside === "own box")
    return (
      <>
        <Menu told={told} />
        <dialog open aria-label="Own one" className="static">
          <button type="button">In it</button>
        </dialog>
      </>
    );
  if (inside === "popover") return <Inner told={told} start={start} />;
  if (inside === "deep")
    return (
      <Inner told={told}>
        <Menu told={told} />
      </Inner>
    );
  if (inside === "list")
    return (
      <Combobox onOpenChange={(open) => told(`list ${open}`)}>
        <ComboboxInput aria-label="Country" />
        <ComboboxContent>
          <ComboboxItem value="fr">France</ComboboxItem>
          <ComboboxItem value="pt">Portugal</ComboboxItem>
        </ComboboxContent>
      </Combobox>
    );
  // It comes after the popover is open, as what is loaded does.
  if (inside === "late menu")
    return (
      <>
        <input aria-label="Search" onFocus={() => setTimeout(() => setLate(true), 50)} />
        {late && <Menu told={told} />}
      </>
    );
  if (inside === "ticks")
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>Sort</DropdownMenuTrigger>
        <DropdownMenuContent aria-label="Orders">
          <DropdownMenuRadioGroup value="bare">
            <DropdownMenuRadioItem value="bare">
              <DropdownMenuItemIndicator>
                <svg data-testid="bare" viewBox="0 0 24 24">
                  <path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" />
                </svg>
              </DropdownMenuItemIndicator>
              Bare
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuRadioGroup value="own">
            <DropdownMenuRadioItem value="own">
              <DropdownMenuItemIndicator>
                <svg data-testid="class" viewBox="0 0 24 24" className="size-3" />
                <svg data-testid="sides" viewBox="0 0 24 24" className="h-4 w-7" />
                <svg data-testid="attributes" viewBox="0 0 24 24" width="10" height="10" />
              </DropdownMenuItemIndicator>
              Own
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="own" className="[&_svg]:size-3">
              <DropdownMenuItemIndicator>
                <svg data-testid="around" viewBox="0 0 24 24" />
              </DropdownMenuItemIndicator>
              From around it
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="own">
              <DropdownMenuItemIndicator>
                <span className="block size-3">
                  <svg data-testid="box" viewBox="0 0 24 24" />
                </span>
              </DropdownMenuItemIndicator>
              In a box
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  return <DateField label="Due" value={day} onValueChange={setDay} format={(value) => value} />;
}

function Page(it: Case) {
  const [log, setLog] = React.useState<string[]>([]);
  const told: Told = (what) => setLog((all) => [...all, what]);
  const filters = (
    <Popover defaultOpen={it.start} onOpenChange={(open) => told(`filters ${open}`)}>
      <PopoverTrigger>Filters</PopoverTrigger>
      <PopoverContent aria-label="Filters" align="start" className="w-64 p-3" style={it.endless ? { animation: "endless 1s infinite" } : undefined}>
        <p>Narrow the list</p>
        <Inside {...it} told={told} />
      </PopoverContent>
    </Popover>
  );
  const beside = (
    <div className="flex flex-col items-end gap-2 p-4">
      <button type="button" onClick={() => told("elsewhere")}>
        Elsewhere
      </button>
      <div data-testid="text" ref={(el) => el?.setAttribute("contenteditable", "")}>
        Text
      </div>
      <Popover onOpenChange={(open) => told(`other ${open}`)}>
        <PopoverTrigger>Other</PopoverTrigger>
        <PopoverContent aria-label="Others">More</PopoverContent>
      </Popover>
      <output className="fixed bottom-0 end-0">{log.join(", ")}</output>
    </div>
  );
  if (it.around === "drawer")
    return (
      <TooltipProvider>
        <Shell>
          <ShellNav label="Places">
            <ShellNavFooter>{filters}</ShellNavFooter>
          </ShellNav>
          <ShellBar />
          <ShellMain>{beside}</ShellMain>
        </Shell>
      </TooltipProvider>
    );
  const lines = Array.from({ length: 80 }, (_, i) => <p key={i}>Line {i + 1} of many.</p>);
  if (it.around === "page")
    return (
      <TooltipProvider>
        <Shell>
          <ShellBar />
          <ShellMain>
            {filters}
            {beside}
            {lines}
          </ShellMain>
        </Shell>
      </TooltipProvider>
    );
  if (it.around === "table")
    return (
      <div className="min-h-screen p-4">
        {filters}
        <div className="h-64" />
        <Table aria-label="Boats">
          <TableBody>
            <TableRow>
              {Array.from({ length: 40 }, (_, i) => (
                <TableCell key={i} className="whitespace-nowrap">
                  Boat number {i + 1}
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
        {beside}
      </div>
    );
  if (it.around === "body")
    return (
      <>
        <output className="fixed bottom-0 end-0">{log.join(", ")}</output>
        <Dialog defaultOpen onOpenChange={(open) => told(`dialog ${open}`)}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Rename it</DialogTitle>
            <DialogBody>
              {filters}
              {lines}
            </DialogBody>
          </DialogContent>
        </Dialog>
      </>
    );
  if (it.around === "dialog")
    return (
      <>
        <output className="fixed bottom-0 end-0">{log.join(", ")}</output>
        <Dialog defaultOpen onOpenChange={(open) => told(`dialog ${open}`)}>
          <DialogContent aria-describedby={undefined} className="min-h-96">
            <DialogTitle>Rename it</DialogTitle>
            {filters}
          </DialogContent>
        </Dialog>
      </>
    );
  return (
    <div className="min-h-screen p-4">
      {filters}
      {beside}
    </div>
  );
}

export function draw(it: Case) {
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  createRoot(root).render(it.strict === false ? <Page {...it} /> : <React.StrictMode><Page {...it} /></React.StrictMode>);
}
