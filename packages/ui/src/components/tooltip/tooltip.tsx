"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { type Hover, HoverPanel, useHoverPanel, withHover } from "../../lib/hover-panel";
import { Slot } from "../../lib/slot";
import { useBoth } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";

/* The DS label tooltip: a few words naming what a control does.

   Use this for CONTROLS, and {@link HoverCard} for objects. The difference is not stylistic: a
   tooltip opens on hover AND at once on keyboard focus, and a screen reader hears it, so it may carry
   the only description a control has. A HoverCard may only ever preview something reachable another way.

   It replaces the browser's `title`, which the system draws: no theme, no timing, no wrapping, and
   silent on touch. Everything a tooltip may hold must therefore be short: no interactive content
   (nothing inside is reachable), no structure worth building. If you are reaching for a second line,
   you want a HoverCard.

   It stands on the browser's own popover. What opens and closes it is ours: lib/hover-panel.tsx. */

/** Delay before a tooltip opens, in ms. Quicker than a hover card because a tooltip is cheap to
 *  dismiss and carries less, but not instant, or scanning a toolbar flickers. */
export const TOOLTIP_DELAY_MS = 250;

/** Once one tooltip has opened, others open immediately for this long, so moving along a row of
 *  toolbar buttons doesn't re-wait at every one. HoverCard has nothing like it, which is part of why
 *  the two feel different in use. */
export const TOOLTIP_SKIP_DELAY_MS = 400;

/** How long a tooltip stays when the pointer has left, in ms: the time to travel onto it, so that it can be read under a
 *  magnifying glass. The next tooltip closes it sooner. */
const CLOSE_MS = 120;

interface Delays {
  delay: number;
  skip: number;
  /** Until when the next tooltip opens at once. */
  warm: { until: number };
}
const DelaysContext = React.createContext<Delays | null>(null);
/** The one that is open. There is never a second. */
let closeOpenOne: (() => void) | null = null;

export interface TooltipProviderProps {
  children: React.ReactNode;
  /** How long the pointer rests before a tooltip appears, in milliseconds. */
  delayDuration?: number;
  /** How long after one tooltip has closed the next one appears at once, in milliseconds. */
  skipDelayDuration?: number;
}

/** Wrap the app once, near the root. Delays live here so every tooltip in the product agrees. */
export function TooltipProvider({ children, delayDuration = TOOLTIP_DELAY_MS, skipDelayDuration = TOOLTIP_SKIP_DELAY_MS }: TooltipProviderProps) {
  const [warm] = React.useState(() => ({ until: 0 }));
  const delays = React.useMemo(() => ({ delay: delayDuration, skip: skipDelayDuration, warm }), [delayDuration, skipDelayDuration, warm]);
  return <DelaysContext.Provider value={delays}>{children}</DelaysContext.Provider>;
}

const TooltipContext = React.createContext<Hover | null>(null);
function useTooltip(part: string): Hover {
  const context = React.useContext(TooltipContext);
  if (!context) throw new Error(`<${part}> must be inside <Tooltip>.`);
  return context;
}

export interface TooltipProps {
  children?: React.ReactNode;
  /** Whether the tooltip is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it is open at first, when `Tooltip` keeps the state. */
  defaultOpen?: boolean;
  /** Called when the pointer or the keyboard opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** How long the pointer rests before this one appears, in milliseconds. `TooltipProvider` says it for all. */
  delayDuration?: number;
}

export function Tooltip({ children, delayDuration, ...state }: TooltipProps) {
  const delays = React.useContext(DelaysContext);
  if (!delays) throw new Error("<Tooltip> must be inside <TooltipProvider>. Mount one near the top of the app.");
  const { delay, skip, warm } = delays;
  const hover = useHoverPanel({
    ...state,
    openDelay: () => (Date.now() < warm.until ? 0 : (delayDuration ?? delay)),
    focusDelay: () => 0,
    closeDelay: CLOSE_MS,
  });
  const { open, act } = hover;
  useClientLayoutEffect(() => {
    if (!open) return;
    closeOpenOne?.();
    closeOpenOne = act.close;
    warm.until = Infinity;
    return () => {
      if (closeOpenOne !== act.close) return; // The next one is open already.
      closeOpenOne = null;
      warm.until = Date.now() + skip;
    };
  }, [open, act, skip, warm]);
  return <TooltipContext.Provider value={hover}>{children}</TooltipContext.Provider>;
}

/** `delayed-open` is the tooltip that waited. `instant-open` is one that did not: from the keyboard, or while the pointer
 *  sweeps along a toolbar. Only the first one moves: a row of buttons would flicker. */
const stateOf = ({ open, waited }: Hover) => (!open ? "closed" : waited ? "delayed-open" : "instant-open");

export interface TooltipTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Use the one child element as the trigger, instead of a plain button around it. */
  asChild?: boolean;
}

export const TooltipTrigger = React.forwardRef<HTMLButtonElement, TooltipTriggerProps>(({ asChild, onClick, ...props }, ref) => {
  const hover = useTooltip("TooltipTrigger");
  const Part = asChild ? Slot : "button";
  return (
    <Part
      ref={useBoth(hover.trigger as React.RefObject<HTMLButtonElement | null>, ref) as React.Ref<never>}
      {...(asChild ? {} : { type: "button" as const })}
      data-8gn1-tooltip-trigger=""
      aria-describedby={hover.open ? hover.id : undefined}
      data-state={stateOf(hover)}
      {...props}
      {...withHover(props as React.HTMLAttributes<never>, hover.on)}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) hover.act.close();
      }}
    />
  );
});
TooltipTrigger.displayName = "TooltipTrigger";

export interface TooltipContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The side of the control it opens on. It takes the other side when this one has too little room. */
  side?: "top" | "right" | "bottom" | "left";
  /** Which edge of the control it lines up with. It slides along it to stay on the screen. */
  align?: "start" | "center" | "end";
  /** The gap between the tooltip and its control, in pixels. */
  sideOffset?: number;
}

export const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(({ className, side = "top", align = "center", sideOffset = 6, ...props }, ref) => {
  const hover = useTooltip("TooltipContent");
  return (
    <HoverPanel
      ref={ref}
      hover={hover}
      place={{ side, align, gap: sideOffset }}
      closesOnScroll
      id={hover.id}
      role="tooltip"
      data-8gn1-tooltip-content=""
      data-state={stateOf(hover)}
      className={cn(
        // Inverted rather than a surface panel: a tooltip is a transient label, not a piece of the
        // page, and the contrast flip is what keeps it from reading as another card.
        // Forced colours take away its fill and its shadow, and it would lie on the page with no edge: there a line is its edge.
        // It is drawn just inside the box: a tooltip can stand against the side of the window, which cuts off what is outside.
        "z-50 w-max max-w-64 corner-sm bg-foreground px-2 py-1 text-caption font-medium text-surface shadow-overlay forced-colors:outline forced-colors:-outline-offset-1",
        "data-[state=delayed-open]:animate-panel-in data-[state=closed]:animate-panel-out",
        className,
      )}
      {...props}
    />
  );
});
TooltipContent.displayName = "TooltipContent";

export interface HintProps extends TooltipContentProps {
  /** The few words. Without them there is no tooltip, only the control. */
  label: React.ReactNode;
  /** The one control it belongs to. */
  children: React.ReactNode;
}

/**
 * The whole thing in one line, for the common case: `<Hint label="…"><button/></Hint>`.
 *
 * `asChild` on the trigger, so the control keeps its own element and its own semantics: a tooltip
 * must never replace a control's accessible name, only add to it.
 *
 * **An absent label renders no tooltip at all**. This is not defensive tidying: the
 * `title` attributes this replaced were routinely conditional, `title={collapsed ? name :
 * undefined}` on the sidebar's triggers, `title={locked ? reason : "Remove"}` on a member row, and
 * without this guard each of those became a tooltip that opened onto an empty black box in the
 * state where the old attribute simply did nothing. Returning the child untouched keeps the
 * conditional expression at the call site, where it is readable, instead of pushing every caller
 * into a ternary around the whole element.
 */
export function Hint({ label, children, ...content }: HintProps) {
  if (label === null || label === undefined || label === "") return <>{children}</>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent {...content}>{label}</TooltipContent>
    </Tooltip>
  );
}
