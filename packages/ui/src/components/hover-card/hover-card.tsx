"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { type Hover, HoverPanel, useHoverPanel, withHover } from "../../lib/hover-panel";
import { MENU_MOTION_CLASS, PANEL_CLASS } from "../../lib/panel";
import { Slot } from "../../lib/slot";
import { useBoth } from "../../lib/top-layer";

/* The DS object preview: a structured card previewing the thing you are pointing at.

   Use this for OBJECTS, and {@link Tooltip} for controls.

   A hover card is HOVER-ONLY, by design and not by omission: it previews content that is available behind a link. That
   makes it legal only when the same content is reachable another way. Never put something here that exists nowhere else.

   It stands on the browser's own popover. What opens and closes it is ours: lib/hover-panel.tsx. */

/** Open delay, in ms. Deliberately slower than a tooltip: on a dense grid the pointer crosses many
 *  objects in transit, and anything under ~250ms turns the view into a flicker gallery. */
export const HOVER_CARD_OPEN_MS = 400;

/** Close delay, in ms. Long enough to travel from the trigger onto the card without it vanishing
 *  under the pointer: the number that decides whether a card feels readable or skittish. */
export const HOVER_CARD_CLOSE_MS = 120;

const HoverCardContext = React.createContext<Hover | null>(null);
function useHoverCard(part: string): Hover {
  const context = React.useContext(HoverCardContext);
  if (!context) throw new Error(`<${part}> must be inside <HoverCard>.`);
  return context;
}

export interface HoverCardProps {
  children?: React.ReactNode;
  /** Whether the card is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it is open at first, when `HoverCard` keeps the state. */
  defaultOpen?: boolean;
  /** Called when the pointer or the keyboard opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** How long the pointer rests before the card appears, in milliseconds. */
  openDelay?: number;
  /** How long the card stays after the pointer has left, in milliseconds. */
  closeDelay?: number;
}

export function HoverCard({ children, openDelay = HOVER_CARD_OPEN_MS, closeDelay = HOVER_CARD_CLOSE_MS, ...state }: HoverCardProps) {
  const hover = useHoverPanel({ ...state, openDelay: () => openDelay, focusDelay: () => openDelay, closeDelay });
  return <HoverCardContext.Provider value={hover}>{children}</HoverCardContext.Provider>;
}

export interface HoverCardTriggerProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Use the one child element as the trigger, instead of a link around it. */
  asChild?: boolean;
}

export const HoverCardTrigger = React.forwardRef<HTMLAnchorElement, HoverCardTriggerProps>(({ asChild, ...props }, ref) => {
  const { open, trigger, on } = useHoverCard("HoverCardTrigger");
  const Part = asChild ? Slot : "a";
  return (
    <Part
      ref={useBoth(trigger as React.RefObject<HTMLAnchorElement | null>, ref) as React.Ref<never>}
      data-8gn1-hover-card-trigger=""
      data-state={open ? "open" : "closed"}
      {...props}
      {...withHover(props as React.HTMLAttributes<never>, on)}
    />
  );
});
HoverCardTrigger.displayName = "HoverCardTrigger";

export interface HoverCardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The side of the trigger it opens on. It takes the other side when this one has too little room. */
  side?: "top" | "right" | "bottom" | "left";
  /** Which edge of the trigger it lines up with. It slides along it to stay on the screen. */
  align?: "start" | "center" | "end";
  /** The gap between the card and its trigger, in pixels. */
  sideOffset?: number;
}

export const HoverCardContent = React.forwardRef<HTMLDivElement, HoverCardContentProps>(
  // `bottom` and `start` are the default for a reason: on a timeline, the track to the right of a bar is where its
  // connectors run, and a card that opens there hides what the same gesture has just drawn.
  ({ className, side = "bottom", align = "start", sideOffset = 8, ...props }, ref) => {
    const hover = useHoverCard("HoverCardContent");
    return (
      <HoverPanel
        ref={ref}
        hover={hover}
        place={{ side, align, gap: sideOffset }}
        noTabStops
        data-8gn1-hover-card-content=""
        data-state={hover.open ? "open" : "closed"}
        className={cn(PANEL_CLASS, "w-80 overflow-hidden p-0 text-caption", MENU_MOTION_CLASS, className)}
        {...props}
      />
    );
  },
);
HoverCardContent.displayName = "HoverCardContent";
