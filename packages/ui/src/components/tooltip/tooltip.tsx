"use client";

import * as React from "react";
import * as RadixTooltip from "@radix-ui/react-tooltip";
import { cn } from "../../lib/cn";

/* The DS label tooltip — a few words naming what a control does.

   Use this for CONTROLS, and {@link HoverCard} for objects. The difference is not stylistic: a
   tooltip opens on hover AND on keyboard focus, so it may carry the only description a control has.
   A HoverCard is hover-only by design, so it may only ever preview something reachable another way.

   It replaces the browser's `title`, which the OS draws — unthemeable, untimed, unwrappable, and
   silent on touch. Everything a tooltip may hold must therefore be short: no interactive content
   (nothing inside is reachable), no structure worth building. If you are reaching for a second line,
   you want a HoverCard. */

/** Delay before a tooltip opens, in ms. Quicker than a hover card because a tooltip is cheap to
 *  dismiss and carries less — but not instant, or scanning a toolbar flickers. */
export const TOOLTIP_DELAY_MS = 250;

/** Once one tooltip has opened, others open immediately for this long — so moving along a row of
 *  toolbar buttons doesn't re-wait at every one. Radix's own affordance; there is no equivalent on
 *  HoverCard, which is part of why the two feel different in use. */
export const TOOLTIP_SKIP_DELAY_MS = 400;

/** Wrap the app once, near the root. Delays live here so every tooltip in the product agrees. */
export function TooltipProvider({
  delayDuration = TOOLTIP_DELAY_MS,
  skipDelayDuration = TOOLTIP_SKIP_DELAY_MS,
  ...props
}: React.ComponentPropsWithoutRef<typeof RadixTooltip.Provider>) {
  return <RadixTooltip.Provider delayDuration={delayDuration} skipDelayDuration={skipDelayDuration} {...props} />;
}

export const Tooltip = RadixTooltip.Root;
export const TooltipTrigger = RadixTooltip.Trigger;

export const TooltipContent = React.forwardRef<
  React.ElementRef<typeof RadixTooltip.Content>,
  React.ComponentPropsWithoutRef<typeof RadixTooltip.Content>
>(({ className, sideOffset = 6, ...props }, ref) => (
  <RadixTooltip.Portal>
    <RadixTooltip.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        // Inverted rather than a surface panel: a tooltip is a transient label, not a piece of the
        // page, and the contrast flip is what keeps it from reading as another card.
        "z-50 max-w-[248px] rounded-[6px] bg-foreground px-2 py-1 text-[11px] font-medium leading-snug text-surface shadow-overlay",
        // This line previously used the two bare enter/exit utilities from the
        // tailwindcss-animate plugin, which is not installed here. The compiled stylesheet
        // contained zero occurrences of either, so the tooltip never actually animated: the source
        // said one thing and the product did another. (Named in prose rather than spelled out —
        // panel-motion.test.tsx greps this directory for those class names, and a comment is not an
        // exception worth carving out.)
        //
        // The INTENT was right and is kept. `delayed-open` is the tooltip that opened after the
        // 250ms wait; `instant-open` is one that opened inside the skip window while you sweep a
        // toolbar. Only the first animates — animating every instant-open would make scanning a row
        // of buttons flicker, which is the exact failure the skip window exists to prevent.
        "origin-[var(--radix-tooltip-content-transform-origin)]",
        "data-[state=delayed-open]:animate-panel-in data-[state=closed]:animate-panel-out",
        className,
      )}
      {...props}
    />
  </RadixTooltip.Portal>
));
TooltipContent.displayName = "TooltipContent";

/**
 * The whole thing in one line, for the common case: `<Hint label="…"><button/></Hint>`.
 *
 * `asChild` on the trigger, so the control keeps its own element and its own semantics — a tooltip
 * must never replace a control's accessible name, only add to it.
 *
 * **An absent label renders no tooltip at all**. This is not defensive tidying: the
 * `title` attributes this replaced were routinely conditional — `title={collapsed ? name :
 * undefined}` on the sidebar's triggers, `title={locked ? reason : "Remove"}` on a member row — and
 * without this guard each of those became a tooltip that opened onto an empty black box in the
 * state where the old attribute simply did nothing. Returning the child untouched keeps the
 * conditional expression at the call site, where it is readable, instead of pushing every caller
 * into a ternary around the whole element.
 */
export function Hint({
  label,
  children,
  side = "top",
  align = "center",
  ...content
}: {
  label: React.ReactNode;
  children: React.ReactNode;
} & Omit<React.ComponentPropsWithoutRef<typeof RadixTooltip.Content>, "content">) {
  if (label === null || label === undefined || label === "") return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} align={align} {...content}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
