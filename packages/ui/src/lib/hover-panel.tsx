import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";
import { TOP_LAYER_CLASS } from "./panel";
import { keepPlaced, type Place } from "./place";
import { native, shown, useBoth } from "./top-layer";
import { useClientLayoutEffect } from "./use-client-layout-effect";

/* What the hover card and the tooltip share: a panel that opens when the pointer rests on a control or the keyboard
   reaches it, and closes when they leave. The browser has nothing for this that works everywhere, so opening, waiting
   and closing are ours. It only draws the panel above everything else (`popover="manual"`: it closes no other panel,
   and nothing but us closes it). We call `showPopover()` ourselves, never by an attribute: see popover.tsx. */

interface Options {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How long the pointer must rest, in milliseconds. Asked at the moment it arrives. */
  openDelay: () => number;
  /** The same for the keyboard. */
  focusDelay: () => number;
  /** How long it stays when the pointer has left: the time to travel from the control to the panel. */
  closeDelay: number;
}

export function useHoverPanel({ open: controlled, defaultOpen = false, onOpenChange, openDelay, focusDelay, closeDelay }: Options) {
  const id = React.useId();
  const [own, setOwn] = React.useState(defaultOpen);
  const [waited, setWaited] = React.useState(false);
  const open = controlled ?? own;
  const latest = React.useRef(open);
  const trigger = React.useRef<HTMLElement | null>(null);
  const panel = React.useRef<HTMLDivElement | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The pointer has moved on the control since it came. A control that scrolls under a pointer at rest opens nothing. */
  const over = React.useRef(false);
  /** A finger or a button of the mouse is on the control. The focus that follows is not the keyboard's. */
  const pressed = React.useRef(false);

  const change = (next: boolean) => {
    if (next === latest.current) return;
    if (controlled === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const newest = React.useRef(change);
  useClientLayoutEffect(() => {
    latest.current = open;
    newest.current = change;
  });
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const [act] = React.useState(() => {
    const go = (next: boolean, wait: number) => {
      clearTimeout(timer.current);
      if (next === latest.current) return;
      const now = () => {
        if (next) setWaited(wait > 0);
        newest.current(next);
      };
      if (wait > 0) timer.current = setTimeout(now, wait);
      else now();
    };
    return {
      go,
      close: () => go(false, 0),
      /** The pointer is on the panel: it stays. */
      stay: () => {
        if (latest.current) clearTimeout(timer.current);
      },
    };
  });

  /** For the control. A finger never opens anything: it has no way to rest on a thing without pressing it. A caller that
   *  prevents the event stops what we would open or close by it, and nothing else. */
  const on = {
    onPointerMove: (event: React.PointerEvent) => {
      if (event.pointerType === "touch" || over.current || event.defaultPrevented) return;
      over.current = true;
      act.go(true, openDelay());
    },
    onPointerLeave: (event: React.PointerEvent) => {
      if (event.pointerType === "touch") return;
      over.current = false;
      act.go(false, closeDelay);
    },
    onPointerDown: (event: React.PointerEvent) => {
      pressed.current = true;
      // Heard at the window, and not by a handler on the control: a control that has one of its own could lose it.
      window.addEventListener("click", () => void (pressed.current = false), { capture: true, once: true });
      if (!event.defaultPrevented) act.close();
    },
    onPointerCancel: () => {
      pressed.current = false;
    },
    onFocus: (event: React.FocusEvent) => {
      if (!pressed.current && !event.defaultPrevented && event.target.matches(":focus-visible")) act.go(true, focusDelay());
    },
    onBlur: () => {
      pressed.current = false;
      act.close();
    },
  };
  return { id, open, waited, trigger, panel, latest, act, closeDelay, on };
}
export type Hover = ReturnType<typeof useHoverPanel>;

type Handlers = Hover["on"];
/** Ours after the caller's. */
export function withHover(props: React.HTMLAttributes<never>, on: Handlers): Handlers {
  const both = (name: keyof Handlers) => (event: never) => {
    (props[name] as ((event: never) => void) | undefined)?.(event);
    (on[name] as (event: never) => void)(event);
  };
  return Object.fromEntries((Object.keys(on) as (keyof Handlers)[]).map((name) => [name, both(name)])) as unknown as Handlers;
}

/** Where the panel lies in the page. It must be inside the dialog or the panel that its control is in, or it could not be
 *  reached, and inside the control's region, so that it takes over its density and its theme. Not right beside the
 *  control: that may be in the middle of a sentence, where no box may stand. */
const REGION = '[data-density], [data-theme], dialog, [role="dialog"], [role="alertdialog"], [popover]';

/** A holder of our own, without a box. It goes first in the region, because a row spaces and rules off everything but its
 *  last one, and the control must not move when the panel comes. */
function useHolder(there: boolean, trigger: React.RefObject<HTMLElement | null>) {
  const [holder, setHolder] = React.useState<HTMLElement | null>(null);
  useClientLayoutEffect(() => {
    if (!there) return;
    const page = trigger.current?.ownerDocument ?? document;
    const region = native() ? trigger.current?.closest(REGION) : null;
    const el = page.createElement("div");
    el.style.display = "contents";
    if (region && region !== page.documentElement && region !== page.body) region.prepend(el);
    else page.body.append(el);
    setHolder(el);
    return () => {
      el.remove();
      setHolder(null);
    };
  }, [there, trigger]);
  return holder;
}

export interface HoverPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  hover: Hover;
  place: Place;
  /** Closes when something around the control scrolls. */
  closesOnScroll?: boolean;
  /** The Tab key does not go into it. The keyboard opens such a panel by standing on its control, and loses it by leaving. */
  noTabStops?: boolean;
}

export const HoverPanel = React.forwardRef<HTMLDivElement, HoverPanelProps>((props, ref) => {
  const { open, trigger } = props.hover;
  // It is in the page while it is open, and until its closing movement has ended.
  const [there, setThere] = React.useState(open);
  if (open && !there) setThere(true);
  const holder = useHolder(open || there, trigger);
  return holder ? createPortal(<Panel {...props} ref={ref} onGone={setThere} />, holder) : null;
});
HoverPanel.displayName = "HoverPanel";

const Panel = React.forwardRef<HTMLDivElement, HoverPanelProps & { onGone: (there: false) => void }>(
  ({ hover, place: { side, align, gap }, closesOnScroll = false, noTabStops = false, onGone, className, onPointerEnter, onPointerLeave, ...props }, ref) => {
    const { open, trigger, panel, latest, act, closeDelay } = hover;
    const held = React.useRef(false);
    /** Somebody is marking text in it, or has marked some. */
    const inUse = React.useCallback(() => {
      const marked = panel.current?.ownerDocument.getSelection();
      return held.current || Boolean(marked && !marked.isCollapsed && panel.current!.contains(marked.anchorNode));
    }, [panel]);

    useClientLayoutEffect(() => {
      const el = panel.current!;
      const page = el.ownerDocument;
      const isOutside = (target: EventTarget | null) => target instanceof Node && !el.contains(target) && !trigger.current?.contains(target);
      let pressed: EventTarget | null = null;
      const down = (event: PointerEvent) => {
        pressed = event.target;
        held.current = el.contains(event.target as Node);
      };
      // A press that starts and ends on the same thing outside. A finger that scrolls ends in `pointercancel`.
      const up = (event: PointerEvent) => {
        const was = held.current;
        held.current = false;
        if (!isOutside(event.target)) return;
        if (pressed === event.target) act.close();
        else if (was && !inUse()) act.go(false, closeDelay);
      };
      const key = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !latest.current) return;
        // The one inside it goes first. Each press closes one, and what this one lies on stays.
        if (el.querySelector('[popover]:not([data-state="closed"])')) return;
        event.preventDefault();
        event.stopPropagation();
        act.close();
      };
      const scroll = (event: Event) => {
        if (event.target instanceof Node && event.target.contains(trigger.current)) act.close();
      };
      page.addEventListener("pointerdown", down, true);
      page.addEventListener("pointerup", up, true);
      window.addEventListener("keydown", key, true);
      if (closesOnScroll) window.addEventListener("scroll", scroll, true);
      return () => {
        page.removeEventListener("pointerdown", down, true);
        page.removeEventListener("pointerup", up, true);
        window.removeEventListener("keydown", key, true);
        window.removeEventListener("scroll", scroll, true);
      };
    }, [act, closeDelay, closesOnScroll, inUse, latest, panel, trigger]);

    useClientLayoutEffect(() => {
      const el = panel.current!;
      if (open) {
        if (!native()) {
          // The plain way: an ordinary box above the page. It does not move, because its place is measured.
          el.removeAttribute("popover");
          el.style.animation = "none";
        } else if (!shown(el)) el.showPopover();
        return trigger.current ? keepPlaced(el, trigger.current, { side, align, gap }) : undefined;
      }
      if (shown(el)) el.hidePopover();
      const moving = native() ? el.getAnimations().map((movement) => movement.finished) : [];
      if (!moving.length) return onGone(false);
      let still = true;
      void Promise.allSettled(moving).then(() => still && onGone(false));
      return () => {
        still = false;
      };
    }, [open, side, align, gap, onGone, panel, trigger]);

    useClientLayoutEffect(() => {
      if (noTabStops) for (const el of panel.current!.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [tabindex]")) el.tabIndex = -1;
    });

    return (
      <div
        ref={useBoth(panel, ref)}
        data-align={align}
        className={cn(TOP_LAYER_CLASS, className)}
        {...{ popover: "manual" }}
        {...props}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          act.stay();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          if (event.pointerType !== "touch" && !inUse()) act.go(false, closeDelay);
        }}
      />
    );
  },
);
Panel.displayName = "HoverPanel";
