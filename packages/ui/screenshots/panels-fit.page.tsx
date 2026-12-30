import { createRoot } from "react-dom/client";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { Density } from "../src/components/density/density";
import { Dialog, DialogContent, DialogTitle } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../src/components/hover-card/hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

// The page of panels-fit.spec.ts: one of each panel, open or opened by its control, in any corner of the window.
// Only a class that our own code uses has any effect here, such as `w-80`.
export interface Case {
  kind: "popover" | "menu" | "combobox" | "tooltip" | "hovercard";
  corner?: "top-left" | "top-right" | "bottom-left" | "bottom-right" | "middle";
  side?: "top" | "right" | "bottom" | "left";
  rtl?: boolean;
  dense?: "compact" | "comfortable";
  dialog?: boolean;
  /** A word with nowhere to break. */
  long?: boolean;
  /** A second popover in the popover. */
  nested?: boolean;
  /** Many fields, taller than a low window. */
  tall?: boolean;
  /** A table that is wider than the panel, in a popover that scrolls sideways or not. */
  table?: "scrolls" | "hangs";
  /** A list in the panel that scrolls by itself. */
  list?: boolean;
}

const WORD = "Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterungsbeschlag";

function Drawn({ kind, side, long, tall, nested, table, list }: Case) {
  const words = long ? WORD : "Move to another project";
  const many = Array.from({ length: tall ? 12 : 1 }, (_, i) => i);
  if (table)
    return (
      <Popover>
        <PopoverTrigger>Go</PopoverTrigger>
        <PopoverContent aria-label="Panel" className="w-80 p-3" style={table === "scrolls" ? { overflow: "auto" } : undefined}>
          <table>
            <tbody>
              <tr>
                {["Vessel", "Destination", "Container", "Departure", "Responsible", "Terminal", "Captain"].map((name) => (
                  <td key={name} className="p-2">
                    {name}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </PopoverContent>
      </Popover>
    );
  if (list)
    return (
      <Popover>
        <PopoverTrigger>Go</PopoverTrigger>
        <PopoverContent aria-label="Panel" className="flex w-80 flex-col p-3">
          <div data-list="" className="min-h-0 flex-1 overflow-auto">
            {Array.from({ length: 60 }, (_, i) => (
              <p key={i}>Line {i}</p>
            ))}
          </div>
          <button type="button">Apply</button>
        </PopoverContent>
      </Popover>
    );
  switch (kind) {
    case "popover":
      return (
        <Popover>
          <PopoverTrigger>Go</PopoverTrigger>
          <PopoverContent aria-label="Panel" side={side} className="w-80 p-3">
            <p>{words}</p>
            {nested && (
              <Popover>
                <PopoverTrigger>More</PopoverTrigger>
                <PopoverContent aria-label="Second" className="w-80 p-3">
                  <p>{words}</p>
                </PopoverContent>
              </Popover>
            )}
            {many.map((i) => (
              <input key={i} aria-label={`Field ${i}`} className="w-full" />
            ))}
          </PopoverContent>
        </Popover>
      );
    case "menu":
      return (
        <DropdownMenu>
          <DropdownMenuTrigger>Go</DropdownMenuTrigger>
          <DropdownMenuContent side={side}>
            {many.map((i) => (
              <DropdownMenuItem key={i}>{words}</DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    case "combobox":
      return (
        <Combobox>
          <ComboboxInput aria-label="Go" style={{ width: 40 }} />
          <ComboboxContent>
            {many.map((i) => (
              <ComboboxItem key={i} value={String(i)}>
                {words}
              </ComboboxItem>
            ))}
          </ComboboxContent>
        </Combobox>
      );
    case "tooltip":
      return (
        <Tooltip defaultOpen>
          <TooltipTrigger>Go</TooltipTrigger>
          <TooltipContent side={side}>{words}</TooltipContent>
        </Tooltip>
      );
    case "hovercard":
      return (
        <HoverCard defaultOpen>
          <HoverCardTrigger href="#go">Go</HoverCardTrigger>
          <HoverCardContent side={side}>
            <p className="p-3">{words}</p>
          </HoverCardContent>
        </HoverCard>
      );
  }
}

export function draw(it: Case) {
  if (it.rtl) document.documentElement.dir = "rtl";
  const corner = it.corner ?? "middle";
  const at: React.CSSProperties = {
    position: "fixed",
    top: corner.startsWith("top") ? 0 : corner === "middle" ? "45%" : undefined,
    bottom: corner.startsWith("bottom") ? 0 : undefined,
    left: corner.endsWith("left") ? 0 : corner === "middle" ? "40%" : undefined,
    right: corner.endsWith("right") ? 0 : undefined,
  };
  const one = (
    <Density value={it.dense ?? "compact"}>
      <div style={it.dialog ? undefined : at}>
        <Drawn {...it} />
      </div>
    </Density>
  );
  document.body.replaceChildren();
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(
    <TooltipProvider>
      {it.dialog ? (
        <Dialog defaultOpen>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Around</DialogTitle>
            {one}
          </DialogContent>
        </Dialog>
      ) : (
        one
      )}
    </TooltipProvider>,
  );
}
