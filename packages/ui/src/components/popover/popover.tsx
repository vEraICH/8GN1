"use client";

import * as React from "react";
import * as RadixPopover from "@radix-ui/react-popover";
import { cn } from "../../lib/cn";
import { MENU_MOTION_CLASS, MENU_PANEL_CLASS } from "../dropdown-menu/dropdown-menu";

/* The DS free-form floating panel — same chrome as DropdownMenu, no menu semantics.
   For content that isn't a menu: the state-picker's role=listbox, future filter panels, date
   pickers. Radix gives outside-click + Esc dismiss, focus management and collision-aware
   positioning; the consumer owns everything inside the panel. */

export const Popover = RadixPopover.Root;
export const PopoverTrigger = RadixPopover.Trigger;
export const PopoverAnchor = RadixPopover.Anchor;
export const PopoverClose = RadixPopover.Close;

export const PopoverContent = React.forwardRef<
  React.ElementRef<typeof RadixPopover.Content>,
  React.ComponentPropsWithoutRef<typeof RadixPopover.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <RadixPopover.Portal>
    <RadixPopover.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        MENU_PANEL_CLASS,
        MENU_MOTION_CLASS,
        "origin-[var(--radix-popover-content-transform-origin)]",
        className,
      )}
      {...props}
    />
  </RadixPopover.Portal>
));
PopoverContent.displayName = "PopoverContent";
