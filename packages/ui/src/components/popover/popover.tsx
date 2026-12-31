"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { cn } from "../../lib/cn";
import { focusFirst, SCROLL_STOP } from "../../lib/focus-first";
import { MENU_MOTION_CLASS, PANEL_CLASS, TOP_LAYER_CLASS } from "../../lib/panel";
import { keepPlaced, stood } from "../../lib/place";
import { Slot } from "../../lib/slot";
import { hearBack, HeldIn, InPopover, native, openAbove, shown, underneath, useBoth, useHolds, watchCalendar, whenShown } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";

/* A panel for content that is not a menu: filters, a small picker. It stands on the browser's own popover, which draws
   it above everything else and closes it on Escape and on a press outside. One that holds a menu, a list or a popover is
   `popover="manual"` instead, and closes by our own code (lib/top-layer.ts): the browser would close it together with
   what lies over it (#598). What is lost there: the browser does not close it when another popover opens. The rest is ours:
   - Opening, by our own click and `showPopover()`. NEVER by the `popovertarget` attribute and never by
     `showPopover({ source })`: on iOS 18.2 the page freezes for good when a field in such a panel gets the focus
     (WebKit bug 285811, repaired in 18.4). A test forbids both. See docs/decisions/0007-native-and-plug-in.md.
   - The place beside its control (lib/place.ts).
   - Where the focus goes, and closing when it leaves.
   - The press outside before iOS 18.3, where the browser does not hear it.
   - All of it, in a browser without the popover feature. There the panel is an ordinary box above the page. */

interface PopoverContextValue {
  id: string;
  open: boolean;
  change: (open: boolean) => void;
  /** `open`, as it is after the last render. */
  latest: React.RefObject<boolean>;
  /** Whether `onOpenChange` runs right now. What the owner does with the focus then is no second way of closing. */
  telling: React.RefObject<boolean>;
  trigger: React.RefObject<HTMLElement | null>;
  anchor: React.RefObject<HTMLElement | null>;
  panel: React.RefObject<HTMLDivElement | null>;
}
const PopoverContext = React.createContext<PopoverContextValue | null>(null);

function usePopover(part: string): PopoverContextValue {
  const context = React.useContext(PopoverContext);
  if (!context) throw new Error(`<${part}> must be inside <Popover>.`);
  return context;
}

export interface PopoverProps {
  children?: React.ReactNode;
  /** Whether the panel is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it is open at first, when `Popover` keeps the state. */
  defaultOpen?: boolean;
  /** Called when a person opens or closes it. */
  onOpenChange?: (open: boolean) => void;
}

export function Popover({ children, open: controlled, defaultOpen = false, onOpenChange }: PopoverProps) {
  useHolds();
  const [own, setOwn] = React.useState(defaultOpen);
  const open = controlled ?? own;
  const latest = React.useRef(open);
  useClientLayoutEffect(() => {
    latest.current = open;
  });
  const telling = React.useRef(false);
  const change = (next: boolean) => {
    if (next === latest.current) return;
    if (controlled === undefined) setOwn(next);
    telling.current = true;
    try {
      onOpenChange?.(next);
    } finally {
      telling.current = false;
    }
  };
  const context = { id: React.useId(), open, change, latest, telling, trigger: React.useRef(null), anchor: React.useRef(null), panel: React.useRef(null) };
  return <PopoverContext.Provider value={context}>{children}</PopoverContext.Provider>;
}

export interface PopoverTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Use the one child element as the trigger, instead of a plain button around it. */
  asChild?: boolean;
}

export const PopoverTrigger = React.forwardRef<HTMLButtonElement, PopoverTriggerProps>(({ asChild, onClick, onPointerDown, onKeyDown, ...props }, ref) => {
  const { id, open, change, trigger, panel } = usePopover("PopoverTrigger");
  // To the browser our button is outside the panel, so a press on it closes an open panel before the click arrives.
  // What counts is whether it was open when the finger came down. From the keyboard, it is what it is now.
  const wasOpen = React.useRef<boolean | null>(null);
  const isOpen = () => (panel.current && native() ? shown(panel.current) : open);
  const Part = asChild ? Slot : "button";
  return (
    <Part
      ref={useBoth(trigger as React.RefObject<HTMLButtonElement | null>, ref) as React.Ref<never>}
      type="button"
      data-8gn1-popover-trigger=""
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      data-state={open ? "open" : "closed"}
      {...props}
      onPointerDown={(event: React.PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(event);
        wasOpen.current = isOpen();
      }}
      onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        wasOpen.current = null;
      }}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        const now = isOpen();
        const was = wasOpen.current ?? now;
        wasOpen.current = null;
        if (event.defaultPrevented) return;
        // Safari does not give the focus to a button that is pressed.
        if (was) trigger.current?.focus({ preventScroll: true });
        if (was === now) change(!was);
      }}
    />
  );
});
PopoverTrigger.displayName = "PopoverTrigger";

export interface PopoverAnchorProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Use the one child element as the anchor, instead of a box around it. */
  asChild?: boolean;
}

export const PopoverAnchor = React.forwardRef<HTMLDivElement, PopoverAnchorProps>(({ asChild, ...props }, ref) => {
  const { anchor } = usePopover("PopoverAnchor");
  const Part = asChild ? Slot : "div";
  return <Part ref={useBoth(anchor as React.RefObject<HTMLDivElement | null>, ref) as React.Ref<never>} data-8gn1-popover-anchor="" {...props} />;
});
PopoverAnchor.displayName = "PopoverAnchor";

export interface PopoverCloseProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Use the one child element as the button that closes, instead of a plain button around it. */
  asChild?: boolean;
}

export const PopoverClose = React.forwardRef<HTMLButtonElement, PopoverCloseProps>(({ asChild, onClick, ...props }, ref) => {
  const { change } = usePopover("PopoverClose");
  const Part = asChild ? Slot : "button";
  return (
    <Part
      ref={ref as React.Ref<never>}
      type="button"
      data-8gn1-popover-close=""
      {...props}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) change(false);
      }}
    />
  );
});
PopoverClose.displayName = "PopoverClose";

/** What a person can choose with a press. Safari gives most of these no focus. */
const CHOICES = 'button, a[href], input, select, textarea, label, summary, [tabindex], [contenteditable="true"]';

/** A dialog, also a popover's panel: what is around a button, and no place that a person chooses. */
const WINDOWS = 'dialog, [role="dialog"], [role="alertdialog"]';
const windowAround = (it: Element, button: HTMLElement | null) => it.matches(WINDOWS) && it.contains(button);

/** What a press is aimed at, to do something there. The page, a table's frame and the body of a dialog can be stops of the
 *  Tab key only so that the keys scroll them. They are no controls, and a press on the words in them is on nothing. */
const CONTROLS =
  'button, a[href], area[href], input, select, textarea, label, summary, [contenteditable]:not([contenteditable="false"]), ' +
  `[tabindex]:not([tabindex="-1"], ${SCROLL_STOP}, [data-8gn1-dialog-body]), ` +
  ["button", "link", "checkbox", "switch", "radio", "tab", "option", "treeitem", "menuitem", "menuitemcheckbox", "menuitemradio"].map((role) => `[role="${role}"]`).join();

/** On a panel that only we close, because it holds a part that opens over the page. A `popover="manual"` of the caller's own
 *  does not have it, and stays as the caller made it. */
const OURS = "data-8gn1-popover-held";

/** Makes it one that only we close. The attribute closes a panel that is shown, so it is shown again, and the focus stays. */
function stay(panel: HTMLElement) {
  if (panel.getAttribute("popover") !== "auto") return;
  panel.setAttribute(OURS, "");
  if (!shown(panel)) return panel.setAttribute("popover", "manual");
  const at = panel.ownerDocument.activeElement as HTMLElement | null;
  underneath(panel, () => {
    panel.setAttribute("popover", "manual");
    if (!shown(panel)) panel.showPopover();
  });
  // It has opened long ago. Firefox and Safari would play the opening movement again.
  // One of the caller's own that never ends cannot be brought to its end, and the browser would throw.
  for (const movement of panel.getAnimations()) if (movement.effect?.getComputedTiming().endTime !== Infinity) movement.finish();
  if (at && panel.contains(at)) at.focus({ preventScroll: true });
}

/** A press beside the panel, on nothing, while its button is in a dialog. The person has chosen no new place, and the focus
 *  would lie on the dialog: the Tab key would start at its top. On the page itself the focus is left alone. */
function onNothing(target: EventTarget | null, button: HTMLElement | null) {
  if (!(target instanceof Element) || !button?.closest(WINDOWS)) return false;
  // Words that a person has just selected stay selected. Safari lets go of them when a button gets the focus.
  if (target.ownerDocument.getSelection()?.isCollapsed === false) return false;
  const choice = target.closest(`${CHOICES}, ${WINDOWS}`);
  // A row or a tab's panel around the button can take the focus, and a person who presses it has chosen it.
  return !choice || windowAround(choice, button);
}

/** Was the focus in the panel when it closed, did a press or the focus outside close it, and was that a press on nothing? */
interface Closing {
  held: boolean;
  outside: boolean;
  nothing: boolean;
}

/** Gives the focus back to the button. Not after a press outside, unless that was on nothing, and only when the focus has no
 *  new place: it is nowhere, or still in the panel. `given` says that the browser or the press has just put it somewhere.
 *  Then what holds the button is no chosen place either: Safari gives a pressed button no focus, but the dialog, the row or
 *  the section around it, and gives it back there when the panel closes. Ask before the owner is told, and what the owner
 *  does with the focus stays. A button that cannot take it, being disabled or gone, leaves it to the row or the window around
 *  the panel. */
function giveBack(panel: HTMLElement, button: HTMLElement | null, { held, outside, nothing }: Closing, given: boolean) {
  const at = panel.ownerDocument.activeElement;
  const lost = !at || at === panel.ownerDocument.body || panel.contains(at) || (given && at.contains(button));
  if (!lost || !(outside ? nothing : held)) return;
  button?.focus({ preventScroll: true });
  if (panel.ownerDocument.activeElement === button) return;
  panel.parentElement?.closest<HTMLElement>("[tabindex], dialog, [popover]")?.focus({ preventScroll: true });
}

/** Is the focus in the panel? Also when what had it there has been taken away: then it is nowhere, and it was here last. */
function holds(panel: HTMLElement, wasIn: boolean) {
  const at = panel.ownerDocument.activeElement;
  return panel.contains(at) || (wasIn && at === panel.ownerDocument.body);
}

export interface PopoverContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The side of the control it opens on. It takes the other side when this one has too little room. */
  side?: "top" | "right" | "bottom" | "left";
  /** Which edge of the control it lines up with. It slides along it to stay on the screen. */
  align?: "start" | "center" | "end";
  /** The gap between the panel and its control, in pixels. */
  sideOffset?: number;
  /** Called when the focus is about to go to the first control in the panel. Prevent it to put the focus elsewhere. */
  onOpenAutoFocus?: (event: Event) => void;
}

export const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>((props, ref) => {
  const { open } = usePopover("PopoverContent");
  // It is in the page while it is open, and until its closing movement has ended.
  const [there, setThere] = React.useState(open);
  if (open && !there) setThere(true);
  return open || there ? <Panel {...props} ref={ref} onGone={setThere} /> : null;
});
PopoverContent.displayName = "PopoverContent";

const Panel = React.forwardRef<HTMLDivElement, PopoverContentProps & { onGone: (there: false) => void }>(
  ({ side = "bottom", align = "center", sideOffset = 4, onOpenAutoFocus, onGone, className, ...props }, ref) => {
    const { id, open, change, latest, telling, trigger, anchor, panel } = usePopover("PopoverContent");
    const calls = React.useRef({ change, onOpenAutoFocus });
    // As state, for a dialog that is written in it and waits for it.
    const [box, setBox] = React.useState<HTMLDivElement | null>(null);
    const both = useBoth(panel, ref);
    const put = React.useCallback(
      (node: HTMLDivElement | null) => {
        both(node);
        setBox(node);
      },
      [both],
    );
    const closing = React.useRef({ held: false, outside: false, nothing: false });
    // Does it hold a part that opens over the page? The first ones say so before the panel is here.
    const over = React.useRef(false);
    const hold = React.useCallback(() => {
      over.current = true;
      if (panel.current) stay(panel.current);
    }, [panel]);
    /** Was the focus last seen in the panel? */
    const wasIn = React.useRef(false);
    useClientLayoutEffect(() => {
      calls.current = { change, onOpenAutoFocus };
    });

    // What closes it. First of the effects, so that it hears the opening too.
    useClientLayoutEffect(() => {
      const el = panel.current!;
      const page = el.ownerDocument;
      const isOutside = (target: EventTarget | null) => target instanceof Node && !el.contains(target) && !trigger.current?.contains(target);
      const leftBy = (target: EventTarget | null) => {
        closing.current.outside = true;
        closing.current.nothing = onNothing(target, trigger.current);
      };
      // Whether the owner has been told about the press that is going on. The browser closes the panel by that press too,
      // and one that says no is not asked a second time.
      let told = false;
      const closeFromOutside = () => {
        // One that only we close is still shown when a finger's focus arrives, after its press: that press has been told.
        if (!latest.current || telling.current || (told && (pressed || el.hasAttribute(OURS)))) return;
        told = pressed !== null;
        leftBy(pressed);
        giveBack(el, trigger.current, closing.current, true);
        calls.current.change(false);
      };
      // A press that starts and ends on the same thing outside. A finger that scrolls does not count: it ends in
      // `pointercancel`. Most browsers do this themselves. Safari on a phone does from iOS 18.3 on.
      let pressed: EventTarget | null = null;
      // Something was open over this panel when the press came down. A press on nothing is then for that one alone.
      let under = false;
      const calendar = watchCalendar(el);
      const forAbove = (target: EventTarget | null) => under && !(target instanceof Element && target.closest(CONTROLS));
      // The press is where the panel stood a moment ago, before the keyboard of a phone moved it. A finger that was on its
      // way there has not asked to leave. The browser is not to close it either: it stays ours from now on.
      let missed = false;
      const down = (event: PointerEvent) => {
        const was = isOutside(event.target) ? stood(el) : null;
        missed = !!was && event.clientX >= was.left && event.clientX <= was.right && event.clientY >= was.top && event.clientY <= was.bottom;
        if (missed) stay(el);
        pressed = event.target;
        told = false;
        if (el.contains(event.target as Node)) calendar.anew();
        under = openAbove(el) || (isOutside(event.target) && calendar.take());
      };
      const up = (event: PointerEvent) => {
        if (pressed === event.target && isOutside(event.target) && !forAbove(event.target) && !missed) closeFromOutside();
        pressed = null;
      };
      const focused = (event: FocusEvent) => {
        wasIn.current = el.contains(event.target as Node);
        calendar.look();
        // While the browser closes the panel it gives the focus back by itself: nobody chose that place.
        if (!isOutside(event.target) || (native() && !shown(el))) return;
        // A press on nothing sends it to the dialog around both. The end of the press says whether that closes the panel.
        if (pressed && windowAround(event.target as Element, trigger.current)) return;
        // What was for the one above. A finger sends the focus here after its press has ended.
        if (forAbove(event.target) || missed) return;
        closeFromOutside();
      };
      const key = (event: KeyboardEvent) => {
        missed = false;
        pressed = null;
        told = false;
        under = false;
        if (event.key !== "Escape" || !latest.current) return;
        if (!native()) {
          if (openAbove(el)) return; // The one inside it goes first.
          event.stopPropagation();
          event.preventDefault();
          return calls.current.change(false);
        }
      };
      // The browser does not close a panel that only we close. Heard last, so that a field or a list that uses the key has it
      // first. One press closes one thing: what is open in the panel goes before it.
      const escape = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || event.keyCode === 229 || !latest.current) return;
        if (!el.hasAttribute(OURS) || openAbove(el) || calendar.take()) return;
        // A dialog of the caller's own that is open over the page closes by this key, wherever the focus is. One that is only a
        // box in the panel does not.
        if (el.querySelector("dialog:modal")) return;
        event.preventDefault();
        if (!event.repeat) calls.current.change(false);
      };
      const back = hearBack(el, () => latest.current && flushSync(() => calls.current.change(false)));
      if (shown(el) && el.hasAttribute(OURS)) back.start(); // StrictMode runs this twice.
      const before = (event: Event) => {
        if ((event as ToggleEvent).newState === "open") return el.hasAttribute(OURS) ? back.start() : undefined;
        back.stop();
        closing.current.held = holds(el, wasIn.current);
        if (isOutside(pressed)) leftBy(pressed);
      };
      const after = (event: Event) => {
        if ((event as ToggleEvent).newState === "open" || !latest.current) return;
        giveBack(el, trigger.current, closing.current, true);
        // The browser closed it, and React must hear of it at once.
        if (!told) flushSync(() => calls.current.change(false));
        told = false;
        // Its owner says it stays open. The browser cannot be stopped, only asked again.
        if (latest.current && el.isConnected) el.showPopover();
      };
      el.addEventListener("beforetoggle", before);
      el.addEventListener("toggle", after);
      page.addEventListener("pointerdown", down, true);
      page.addEventListener("pointerup", up, true);
      page.addEventListener("focusin", focused);
      window.addEventListener("keydown", key, true);
      window.addEventListener("keydown", escape);
      return () => {
        calendar.stop();
        back.stop();
        el.removeEventListener("beforetoggle", before);
        el.removeEventListener("toggle", after);
        page.removeEventListener("pointerdown", down, true);
        page.removeEventListener("pointerup", up, true);
        page.removeEventListener("focusin", focused);
        window.removeEventListener("keydown", key, true);
        window.removeEventListener("keydown", escape);
      };
    }, [latest, telling, panel, trigger]);

    useClientLayoutEffect(() => {
      const el = panel.current!;
      if (!open) return;
      closing.current = { held: false, outside: false, nothing: false };
      wasIn.current = false;
      if (!native()) {
        // The plain way: an ordinary box above the page. It does not move, because its place is measured.
        el.removeAttribute("popover");
        el.style.animation = "none";
      } else if (over.current) stay(el);
      // What is open in it from the start was shown first, and would lie under it. A popover in it closes, as the browser does
      // it when it shows one that holds nothing (#588).
      const popover = (inner: Element) => inner.hasAttribute("data-8gn1-popover-content");
      const raise = () => (over.current && native() ? underneath(el, () => {}, popover) : undefined);
      return whenShown(el, raise, { button: trigger.current, refused: () => calls.current.change(false) });
    }, [open, panel, trigger]);

    useClientLayoutEffect(() => {
      const beside = anchor.current ?? trigger.current;
      const el = panel.current!;
      if (open && beside) return whenShown(el, () => keepPlaced(el, beside, { side, align, gap: sideOffset }), { button: trigger.current });
    }, [open, side, align, sideOffset, anchor, trigger, panel]);

    useClientLayoutEffect(() => {
      const el = panel.current!;
      const page = el.ownerDocument;
      // Nothing in it takes the focus before it is shown.
      if (open) {
        const enter = () => {
          if (!el.contains(page.activeElement)) {
            const event = new Event("focus", { cancelable: true });
            calls.current.onOpenAutoFocus?.(event);
            if (!event.defaultPrevented) focusFirst(el);
          }
          const got = page.activeElement as HTMLElement;
          if (!el.contains(got)) return;
          // Safari, after a press on the words of a label: it gives the button the focus when the panel already has it. Without
          // a label, the focus on the button is somebody's choice.
          if (!(trigger.current as HTMLButtonElement | null)?.labels?.length) return;
          const later = setTimeout(() => page.activeElement === trigger.current && got.focus({ preventScroll: true }));
          return () => clearTimeout(later);
        };
        return whenShown(el, enter, { button: trigger.current });
      }
      const hides = shown(el);
      if (hides) el.hidePopover();
      else if (!native()) closing.current.held = holds(el, wasIn.current);
      // Closed here, and not by the browser. If the focus was in the panel, the browser has just sent it back by itself.
      giveBack(el, trigger.current, closing.current, hides && closing.current.held);
      const moving = native() ? el.getAnimations().map((movement) => movement.finished) : [];
      if (!moving.length) return onGone(false);
      let still = true;
      void Promise.allSettled(moving).then(() => still && onGone(false));
      return () => {
        still = false;
      };
    }, [open, onGone, panel, trigger]);

    return (
      <InPopover.Provider value={box}>
        <HeldIn.Provider value={hold}>
        <div
          ref={put}
          id={id}
          role="dialog"
          tabIndex={-1}
          data-8gn1-popover-content=""
          data-state={open ? "open" : "closed"}
          data-align={align}
          className={cn(PANEL_CLASS, TOP_LAYER_CLASS, MENU_MOTION_CLASS, className)}
          {...{ popover: "auto" }}
          {...props}
        />
        </HeldIn.Provider>
      </InPopover.Provider>
    );
  },
);
Panel.displayName = "PopoverContent";
