import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { Dialog, DialogBody, DialogContent, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Input } from "../src/components/input/input";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Shell, ShellBar, ShellMain, ShellNav, ShellNavSection } from "../src/components/shell/shell";
import { TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of keyboard-panel.spec.ts: a popover with a field, whose button is at the bottom of the window.
export interface Case {
  /** What the button is in. */
  around?: "page" | "dialog" | "drawer" | "plain";
  dir?: "rtl";
  /** More in the panel than a window with a keyboard shows, above its field. */
  tall?: boolean;
}

const panelWith = (tall?: boolean) => (
  <Popover>
    <PopoverTrigger asChild>
      <Button>Open</Button>
    </PopoverTrigger>
    <PopoverContent aria-label="Edit" className="w-64 p-2">
      {tall && <div style={{ height: 600 }}>Much above the field.</div>}
      <Input aria-label="Name" autoFocus={tall} />
      <Button onClick={() => (document.body.dataset.saved = "yes")}>Save</Button>
    </PopoverContent>
  </Popover>
);
const bottomWith = (panel: React.ReactNode) => (
  <div style={{ position: "fixed", bottom: 8, insetInlineStart: 16 }}>
    {panel}
    <Combobox>
      <ComboboxInput aria-label="Country" />
      <ComboboxContent>
        <ComboboxItem value="a">France</ComboboxItem>
        <ComboboxItem value="b">Thailand</ComboboxItem>
      </ComboboxContent>
    </Combobox>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>Menu</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Rename</DropdownMenuItem>
        <DropdownMenuItem>Archive</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
);

export function draw({ around = "page", dir, tall }: Case) {
  const panel = panelWith(tall);
  document.documentElement.dir = dir ?? "ltr";
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      {around === "plain" ? (
        <Dialog>
          <DialogTrigger>Start</DialogTrigger>
          <DialogContent>
            <DialogTitle>Edit</DialogTitle>
            {Array.from({ length: 30 }, (_, n) => (
              <p key={n}>Line {n + 1}</p>
            ))}
            <Input aria-label="Last" />
          </DialogContent>
        </Dialog>
      ) : around === "dialog" ? (
        <Dialog>
          <DialogTrigger>Start</DialogTrigger>
          <DialogContent>
            <DialogTitle>Edit</DialogTitle>
            <DialogBody>
              <div style={{ height: 500 }} />
              {panel}
            </DialogBody>
          </DialogContent>
        </Dialog>
      ) : around === "drawer" ? (
        <TooltipProvider>
        <Shell>
          <ShellNav label="Main">
            <ShellNavSection label="More" icon={<svg />} defaultOpen>
              <div style={{ height: 500 }} />
              {panel}
            </ShellNavSection>
          </ShellNav>
          <ShellBar>Harbour</ShellBar>
          <ShellMain>Page</ShellMain>
        </Shell>
        </TooltipProvider>
      ) : (
        bottomWith(panel)
      )}
    </React.StrictMode>,
  );
}
