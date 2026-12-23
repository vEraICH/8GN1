"use client";

import * as React from "react";
import * as RadixDropdownMenu from "@radix-ui/react-dropdown-menu";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* The DS floating-menu primitive, extracted from four hand-rolled popovers
   (account-menu, workspace-switcher, work-item overflow, state-picker's idiom). Radix underneath:
   outside-click + Esc dismiss, focus return, arrow-key nav and typeahead for free — nobody
   hand-rolls a click-catcher backdrop again. ONE panel chrome for every floating panel in the
   product (shared with Popover): 10px radius, strong hairline, surface plane, overlay shadow,
   4px inset so item hover-pills float clear of the panel edge. */
export const MENU_PANEL_CLASS =
  "z-50 min-w-[176px] rounded-[10px] border border-border-strong bg-surface p-1 shadow-overlay focus:outline-none";

/* Panel motion. Separate from MENU_PANEL_CLASS — that constant is chrome, and a panel
   that opens has to say WHERE it came from, which is a different concern and needs a per-primitive
   transform-origin the shared chrome cannot supply.
   Until now dropdowns, popovers and hover cards had no motion at all while the modal animated, so
   floating surfaces disagreed with each other about whether they were part of the product's motion
   language. Pair this with `origin-[var(--radix-<primitive>-content-transform-origin)]`; without
   that the panel scales from its own centre and reads as unrelated to the control that opened it. */
export const MENU_MOTION_CLASS =
  "data-[state=open]:animate-panel-in data-[state=closed]:animate-panel-out";

export const DropdownMenu = RadixDropdownMenu.Root;
export const DropdownMenuTrigger = RadixDropdownMenu.Trigger;
export const DropdownMenuGroup = RadixDropdownMenu.Group;
export const DropdownMenuRadioGroup = RadixDropdownMenu.RadioGroup;

export const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof RadixDropdownMenu.Content>,
  React.ComponentPropsWithoutRef<typeof RadixDropdownMenu.Content>
>(({ className, sideOffset = 4, ...props }, ref) => (
  <RadixDropdownMenu.Portal>
    <RadixDropdownMenu.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        MENU_PANEL_CLASS,
        MENU_MOTION_CLASS,
        "origin-[var(--radix-dropdown-menu-content-transform-origin)]",
        className,
      )}
      {...props}
    />
  </RadixDropdownMenu.Portal>
));
DropdownMenuContent.displayName = "DropdownMenuContent";

/* Items highlight via Radix's data-highlighted (keyboard AND pointer), not :hover — so arrow-key
   navigation lights rows exactly like the mouse does. `destructive` rides the danger pair. */
const itemVariants = cva(
  "flex w-full cursor-default select-none items-center gap-2.5 rounded-[6px] px-2 py-1.5 text-sm outline-none " +
    "data-[disabled]:pointer-events-none data-[disabled]:opacity-40",
  {
    variants: {
      variant: {
        default: "text-foreground data-[highlighted]:bg-hover",
        destructive: "text-danger data-[highlighted]:bg-danger-bg",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface DropdownMenuItemProps
  extends React.ComponentPropsWithoutRef<typeof RadixDropdownMenu.Item>,
    VariantProps<typeof itemVariants> {}

export const DropdownMenuItem = React.forwardRef<React.ElementRef<typeof RadixDropdownMenu.Item>, DropdownMenuItemProps>(
  ({ className, variant, ...props }, ref) => (
    <RadixDropdownMenu.Item ref={ref} className={cn(itemVariants({ variant }), className)} {...props} />
  ),
);
DropdownMenuItem.displayName = "DropdownMenuItem";

/** Radio row (e.g. the theme choice): aria-checked for free; render the check via DropdownMenuItemIndicator. */
export const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof RadixDropdownMenu.RadioItem>,
  React.ComponentPropsWithoutRef<typeof RadixDropdownMenu.RadioItem>
>(({ className, ...props }, ref) => (
  <RadixDropdownMenu.RadioItem ref={ref} className={cn(itemVariants({ variant: "default" }), className)} {...props} />
));
DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";

export const DropdownMenuItemIndicator = RadixDropdownMenu.ItemIndicator;

/** The small uppercase section header inside a menu. */
export const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof RadixDropdownMenu.Label>,
  React.ComponentPropsWithoutRef<typeof RadixDropdownMenu.Label>
>(({ className, ...props }, ref) => (
  <RadixDropdownMenu.Label
    ref={ref}
    className={cn("px-2 py-1 text-[11px] font-medium uppercase tracking-wide text-muted", className)}
    {...props}
  />
));
DropdownMenuLabel.displayName = "DropdownMenuLabel";

export const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof RadixDropdownMenu.Separator>,
  React.ComponentPropsWithoutRef<typeof RadixDropdownMenu.Separator>
>(({ className, ...props }, ref) => (
  <RadixDropdownMenu.Separator ref={ref} className={cn("my-1 h-px bg-border", className)} {...props} />
));
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";
