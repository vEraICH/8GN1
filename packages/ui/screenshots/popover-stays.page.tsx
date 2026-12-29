import * as React from "react";
import { createRoot } from "react-dom/client";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Toast, ToastProvider, ToastTitle, ToastViewport } from "../src/components/toast/toast";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

// The page of popover-stays.spec.ts: a panel that is opened by the focus the browser gives back while it closes another.
export interface Case {
  kind: "tooltip" | "popover" | "menu" | "combobox" | "toast";
  strict?: boolean;
  /** One part of the kind on its own, and every `showPopover` of the browser refused this many times. */
  refused?: number;
}

/** The focus comes back to the button from its panel. */
const comesBack = (event: React.FocusEvent) => Boolean(event.relatedTarget?.closest('[role="dialog"]'));

function Tip() {
  return (
    <TooltipProvider>
      <Popover>
        <Tooltip>
          <PopoverTrigger asChild>
            <TooltipTrigger>Open</TooltipTrigger>
          </PopoverTrigger>
          <TooltipContent>Filters</TooltipContent>
        </Tooltip>
        <PopoverContent aria-label="Panel">
          <input aria-label="Words" />
        </PopoverContent>
      </Popover>
    </TooltipProvider>
  );
}

function Other() {
  const [other, setOther] = React.useState(false);
  return (
    <>
      <Popover>
        <PopoverTrigger onFocus={(event) => comesBack(event) && setOther(true)}>Open</PopoverTrigger>
        <PopoverContent aria-label="Panel">
          <input aria-label="Words" />
        </PopoverContent>
      </Popover>
      <Popover open={other} onOpenChange={setOther}>
        <PopoverTrigger>Other</PopoverTrigger>
        <PopoverContent aria-label="Second">
          <input aria-label="Name" />
        </PopoverContent>
      </Popover>
    </>
  );
}

function Opens({ kind }: { kind: "menu" | "combobox" | "toast" }) {
  const [next, setNext] = React.useState(false);
  return (
    <ToastProvider>
      <Popover>
        <PopoverTrigger onFocus={(event) => comesBack(event) && setNext(true)}>Open</PopoverTrigger>
        <PopoverContent aria-label="Panel">
          <input aria-label="Words" />
        </PopoverContent>
      </Popover>
      {kind === "menu" && (
        <DropdownMenu open={next} onOpenChange={setNext}>
          <DropdownMenuTrigger>Other</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Rename</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {kind === "combobox" && next && (
        <Combobox defaultOpen>
          <ComboboxInput aria-label="Country" autoFocus />
          <ComboboxContent>
            <ComboboxItem value="fr">France</ComboboxItem>
          </ComboboxContent>
        </Combobox>
      )}
      {kind === "toast" && next && (
        <Toast duration={Infinity}>
          <ToastTitle>Saved</ToastTitle>
        </Toast>
      )}
      <ToastViewport />
    </ToastProvider>
  );
}

function Plain({ kind }: { kind: Case["kind"] }) {
  const [saved, setSaved] = React.useState(false);
  if (kind === "tooltip")
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>Open</TooltipTrigger>
          <TooltipContent>Filters</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  if (kind === "popover")
    return (
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label="Panel">
          <input aria-label="Words" />
        </PopoverContent>
      </Popover>
    );
  if (kind === "menu")
    return (
      <DropdownMenu>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  if (kind === "combobox")
    return (
      <Combobox>
        <ComboboxInput aria-label="Country" />
        <ComboboxContent>
          <ComboboxItem value="fr">France</ComboboxItem>
        </ComboboxContent>
      </Combobox>
    );
  return (
    <ToastProvider duration={1500}>
      <button type="button" onClick={() => setSaved(true)}>
        Open
      </button>
      {saved && (
        <Toast>
          <ToastTitle>Saved</ToastTitle>
        </Toast>
      )}
      <ToastViewport />
    </ToastProvider>
  );
}

/** A browser that says it is busy with another popover. */
function refuse(times: number) {
  const show = HTMLElement.prototype.showPopover;
  const asked = new WeakMap<HTMLElement, number>();
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    const before = asked.get(this) ?? 0;
    asked.set(this, before + 1);
    if (before < times) throw new DOMException("Refused", "InvalidStateError");
    show.call(this);
  };
}

export function draw({ kind, strict, refused }: Case) {
  const root = document.body.appendChild(document.createElement("div"));
  if (refused !== undefined) refuse(refused);
  const it = refused !== undefined ? <Plain kind={kind} /> : kind === "tooltip" ? <Tip /> : kind === "popover" ? <Other /> : <Opens kind={kind} />;
  createRoot(root).render(strict ? <React.StrictMode>{it}</React.StrictMode> : it);
}
