// The trial: a popover on the browser's own parts, with the same parts and props as our Popover of today.
// The browser closes it, and draws it above everything else. Six things are ours, each marked below:
//   A. the tap outside, for iPhones before iOS 18.3
//   B. where the focus goes
//   C. the place beside the trigger, where the browser has no anchor positioning (place.ts)
//   D. closing when the focus leaves, as our Popover does today
//   E. one Escape closes one thing, while our Dialog still stands on Radix
//   F. opening it. Never by `popovertarget`, and never by `showPopover({ source })`: before iOS 18.4 a page freezes for good
//      when a field gets the focus in a popover that knows its button (WebKit bug 285811)
import * as React from "react";
import { flushSync } from "react-dom";
import { cn } from "../../packages/ui/src/lib/cn";
import { Slot } from "../../packages/ui/src/lib/slot";
import { MENU_MOTION_CLASS, MENU_PANEL_CLASS } from "../../packages/ui/src/components/dropdown-menu/dropdown-menu";
import { keepPlaced, origin, type Align, type Side } from "./place";
import { trial } from "./trial";

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex^="-"]), [contenteditable="true"]';
const anchored = () => !trial.noAnchor && CSS.supports("position-area: bottom") && CSS.supports("anchor-name: --a");

interface Parts { id: string; pressed: React.RefObject<boolean | null>; open: boolean; change: (open: boolean) => void; wanted: React.RefObject<boolean>; trigger: React.RefObject<HTMLElement | null>; anchor: React.RefObject<HTMLElement | null> }
const Context = React.createContext<Parts | null>(null);
const useParts = () => React.useContext(Context)!;

export function Popover({ open: given, defaultOpen = false, onOpenChange, children }: { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode }) {
  const [own, setOwn] = React.useState(defaultOpen);
  const open = given ?? own;
  const id = `popover-${React.useId().replace(/\W/g, "")}`;
  const trigger = React.useRef<HTMLElement>(null), anchor = React.useRef<HTMLElement>(null), wanted = React.useRef(open), pressed = React.useRef<boolean | null>(null);
  React.useLayoutEffect(() => { wanted.current = open; });
  const change = (next: boolean) => { if (next !== wanted.current) { setOwn(next); onOpenChange?.(next); } };
  return <Context.Provider value={{ id, pressed, open, change, wanted, trigger, anchor }}>{children}</Context.Provider>;
}

export function PopoverTrigger({ children }: { asChild?: boolean; children: React.ReactNode }) {
  const { id, open, pressed, trigger, anchor } = useParts();
  const ref = React.useCallback((node: HTMLElement | null) => {
    (trigger as { current: HTMLElement | null }).current = node;
    if (!anchor.current) node?.style.setProperty("anchor-name", `--${id}`);
  }, [id, trigger, anchor]);
  // F. The browser closes the panel on a press outside, and to it our button is outside. So what counts is whether the panel
  // was open when the finger came down. Without a finger, from the keyboard, it is what it is now.
  const press = () => {
    const el = document.getElementById(id), now = el?.matches(":popover-open"), was = pressed.current ?? now;
    pressed.current = null;
    if (el && was === now) was ? el.hidePopover() : el.showPopover();
  };
  return <Slot ref={ref} onClick={press} {...{ "aria-haspopup": "dialog", "aria-expanded": open, "aria-controls": id, "data-state": open ? "open" : "closed" }}>{children}</Slot>;
}

export function PopoverAnchor({ children }: { asChild?: boolean; children: React.ReactNode }) {
  const { id, anchor, trigger } = useParts();
  const ref = React.useCallback((node: HTMLElement | null) => {
    (anchor as { current: HTMLElement | null }).current = node;
    node?.style.setProperty("anchor-name", `--${id}`);
    if (node) trigger.current?.style.removeProperty("anchor-name");
  }, [id, anchor, trigger]);
  return <Slot ref={ref}>{children}</Slot>;
}

export function PopoverClose({ children }: { asChild?: boolean; children: React.ReactNode }) {
  const { id } = useParts();
  return <Slot onClick={() => document.getElementById(id)?.hidePopover()}>{children}</Slot>;
}

export function PopoverContent({ side = "bottom", align = "center", sideOffset = 4, className, children, ...props }: { side?: Side; align?: Align; sideOffset?: number } & React.HTMLAttributes<HTMLDivElement>) {
  const { id, pressed, open, change, wanted, trigger, anchor } = useParts();
  const panel = React.useRef<HTMLDivElement>(null);
  // What is inside is there only while the panel is open, and until its closing movement has ended.
  const [filled, setFilled] = React.useState(open);
  const latest = React.useRef(change);
  const busy = React.useRef(false); // The browser is opening or closing it now, and refuses to be told the same again.
  React.useLayoutEffect(() => { latest.current = change; });

  React.useLayoutEffect(() => {
    const el = panel.current!;
    wanted.current = open;
    if (!busy.current && el.matches(":popover-open") !== open) open ? el.showPopover() : el.hidePopover();
  }, [open, wanted]);

  // At once, not when React finds time: the browser opens the panel with or without us.
  React.useLayoutEffect(() => {
    const el = panel.current!;
    const from = () => anchor.current ?? trigger.current!;
    let outside = false, held = false, stop: (() => void) | undefined;
    const shown = () => {
      if (!el.matches(":popover-open")) return;
      stop?.();
      stop = anchored() ? undefined : keepPlaced(el, from(), side, align, sideOffset); // C
      el.style.transformOrigin = origin(el, from(), side);
      // B. The browser leaves the focus on the trigger. Ours goes to the first control in the panel, or to the panel.
      if (!el.contains(document.activeElement)) ([...el.querySelectorAll<HTMLElement>(FOCUSABLE)].find((e) => e.offsetParent) ?? el).focus({ preventScroll: true });
    };
    const before = (e: Event) => {
      const next = (e as ToggleEvent).newState === "open";
      if (next) outside = false;
      else held = el.contains(document.activeElement);
      if (next !== wanted.current) {
        busy.current = true;
        flushSync(() => { if (next) setFilled(true); latest.current(next); });
        busy.current = false;
        if (next && !wanted.current) return e.preventDefault(); // Its owner says it stays closed.
      } else if (next) setFilled(true);
      if (next) requestAnimationFrame(shown);
    };
    const after = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") return;
      if (wanted.current) return el.showPopover(); // Its owner says it stays open. The browser cannot be stopped, only asked again.
      stop?.();
      // B. Safari does not focus a button that is pressed, so the browser has nothing to go back to.
      if (held && !outside) trigger.current?.focus({ preventScroll: true });
      Promise.allSettled(el.getAnimations().map((a) => a.finished)).then(() => { if (!el.matches(":popover-open")) setFilled(false); });
    };
    // A. A tap that starts and ends outside. A finger that scrolls does not count: it ends in `pointercancel`.
    let started: EventTarget | null = null;
    const isOutside = (t: EventTarget | null) => t instanceof Node && !el.contains(t) && !trigger.current?.contains(t);
    const down = (e: PointerEvent) => { started = e.target; pressed.current = trigger.current?.contains(e.target as Node) ? el.matches(":popover-open") : null; /* F */ if (isOutside(e.target)) outside = true; };
    const up = (e: PointerEvent) => { if (started === e.target && isOutside(e.target) && el.matches(":popover-open")) el.hidePopover(); started = null; };
    const left = (e: FocusEvent) => { if (e.relatedTarget && isOutside(e.relatedTarget) && el.matches(":popover-open")) { outside = true; el.hidePopover(); } }; // D
    // E. The browser closes the panel on Escape by itself. Radix hears the same key and would close the dialog around it.
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && el.matches(":popover-open")) e.stopPropagation(); };
    window.addEventListener("keydown", key, true);
    el.addEventListener("beforetoggle", before);
    el.addEventListener("toggle", after);
    el.addEventListener("focusout", left);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    shown();
    return () => {
      stop?.();
      window.removeEventListener("keydown", key, true);
      el.removeEventListener("beforetoggle", before);
      el.removeEventListener("toggle", after);
      el.removeEventListener("focusout", left);
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
    };
  }, [side, align, sideOffset, trigger, anchor, wanted, pressed]);

  return (
    <div
      ref={panel}
      id={id}
      role="dialog"
      tabIndex={-1}
      {...{ popover: trial.manual ? "manual" : "auto" }}
      data-state={open ? "open" : "closed"}
      data-side={side}
      data-align={align}
      data-anchored={anchored() || undefined}
      className={cn(MENU_PANEL_CLASS, MENU_MOTION_CLASS, "native-panel", className)}
      style={{ "--gap": `${sideOffset}px`, positionAnchor: `--${id}` } as React.CSSProperties}
      {...props}
    >
      {filled && children}
    </div>
  );
}
