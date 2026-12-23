"use client";

import * as React from "react";
import * as RadixHoverCard from "@radix-ui/react-hover-card";
import { cn } from "../../lib/cn";
import { MENU_MOTION_CLASS, MENU_PANEL_CLASS } from "../dropdown-menu/dropdown-menu";

/* The DS object preview — a structured card previewing the thing you are pointing at.

   Use this for OBJECTS, and {@link Tooltip} for controls.

   A hover card is HOVER-ONLY, by design and not by omission: Radix specifies it for "sighted users
   to preview content available behind a link". That makes it legal only when the same content is
   reachable another way — on the timeline, every bar is a link to the item modal, which is exactly
   the condition. Never put something here that exists nowhere else.

   The panel borrows MENU_PANEL_CLASS, so a floating surface looks like a floating surface wherever
   it appears; only the width and padding differ, because a card holds rows rather than menu items. */

/** Open delay, in ms. Deliberately slower than a tooltip: on a dense grid the pointer crosses many
 *  objects in transit, and anything under ~250ms turns the view into a flicker gallery. shadcn's own
 *  demo ships 10ms, which is right for one link in a paragraph and wrong for a chart. */
export const HOVER_CARD_OPEN_MS = 400;

/** Close delay, in ms. Long enough to travel from the trigger onto the card without it vanishing
 *  under the pointer — the number that decides whether a card feels readable or skittish. */
export const HOVER_CARD_CLOSE_MS = 120;

export function HoverCard({
  openDelay = HOVER_CARD_OPEN_MS,
  closeDelay = HOVER_CARD_CLOSE_MS,
  ...props
}: React.ComponentPropsWithoutRef<typeof RadixHoverCard.Root>) {
  return <RadixHoverCard.Root openDelay={openDelay} closeDelay={closeDelay} {...props} />;
}

export const HoverCardTrigger = RadixHoverCard.Trigger;

export const HoverCardContent = React.forwardRef<
  React.ElementRef<typeof RadixHoverCard.Content>,
  React.ComponentPropsWithoutRef<typeof RadixHoverCard.Content>
>(({ className, sideOffset = 8, side = "bottom", align = "start", ...props }, ref) => (
  // Portalled: it escapes the clipping and the stacking context of whatever it opens over. That is a
  // real reason to use the primitive rather than an absolutely-positioned div — the Gantt is a
  // horizontal scroller with a frozen gutter and four z-index layers, and an in-row panel fights both.
  <RadixHoverCard.Portal>
    <RadixHoverCard.Content
      ref={ref}
      side={side}
      align={align}
      sideOffset={sideOffset}
      // `bottom`/`start` is the default for a reason, and on the timeline it is load-bearing: the
      // track to the RIGHT of a bar is where a forward dependency connector runs, and an earlier change made
      // hover reveal those connectors. A card opening to the right would hide what the same gesture
      // just drew. Collision handling still flips it up near the viewport edge.
      className={cn(
        MENU_PANEL_CLASS,
        MENU_MOTION_CLASS,
        "origin-[var(--radix-hover-card-content-transform-origin)]",
        "w-[298px] overflow-hidden p-0 text-xs text-foreground-2",
        className,
      )}
      {...props}
    />
  </RadixHoverCard.Portal>
));
HoverCardContent.displayName = "HoverCardContent";
