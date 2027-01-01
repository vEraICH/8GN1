"use client";

import * as React from "react";
import { createPortal, flushSync } from "react-dom";
import { cn } from "../../lib/cn";
import { freeze, Late, takeKey } from "../../lib/late";
import { CONTROLS, focusFirst, SCROLL_STOP } from "../../lib/focus-first";
import { inSight } from "../../lib/in-sight";
import { lookAgain } from "../../lib/keep-focus";
import { hearClose, isShown, show, takeOver } from "../../lib/modal";
import { Slot } from "../../lib/slot";
import { HeldIn, InPopover, newHolder, useBoth } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { Button } from "../button/button";

/* A window over the page, on the browser's own `<dialog>`. The browser draws it above everything else, with its shade, and
   makes the page behind dead. The rest is ours:
   - What closes it: the Escape key, a press on the shade, and the way back of an Android phone. All three only ask the
     owner, who may refuse. The browser would close it without asking.
   - Its name and its description, from the title and the description in it.
   - The page behind stands still, and what closes it is heard (lib/modal.ts).
   - Where the focus goes, and where it goes back to.
   - The closing movement. The window stays until it has ended, and takes no press meanwhile.
   It lies at the end of the page, whatever it is written in, and has the density and the theme of the page. Written in a
   popover, it lies in that popover's panel: see `InPopover`. */

interface DialogContextValue {
  id: string;
  open: boolean;
  change: (open: boolean) => void;
  /** `open`, as it is after the last render. */
  latest: React.RefObject<boolean>;
  trigger: React.RefObject<HTMLElement | null>;
}
const DialogContext = React.createContext<DialogContextValue | null>(null);

function useDialog(part: string): DialogContextValue {
  const context = React.useContext(DialogContext);
  if (!context) throw new Error(`<${part}> must be inside <Dialog>.`);
  return context;
}

type Size = "sm" | "md" | "lg";
interface WindowContextValue {
  size: Size;
  /** The id of the title, which also names a body that scrolls. */
  title?: string;
  /** A title or a description says that it is there, and under which id. */
  named: (part: "title" | "description", id: string | undefined) => void;
  /** A `DialogBody` says that it is there, and whether it has been left too little room. Returns how it takes that back. */
  holds: (low: boolean) => () => void;
}
const WindowContext = React.createContext<WindowContextValue>({ size: "md", named: () => {}, holds: () => () => {} });

export interface DialogProps {
  children?: React.ReactNode;
  /** Whether the dialog is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it is open at first, when `Dialog` keeps the state. */
  defaultOpen?: boolean;
  /** Called when a person opens or closes it. */
  onOpenChange?: (open: boolean) => void;
}

export function Dialog({ children, open: controlled, defaultOpen = false, onOpenChange }: DialogProps) {
  const [own, setOwn] = React.useState(defaultOpen);
  const open = controlled ?? own;
  const latest = React.useRef(open);
  useClientLayoutEffect(() => {
    latest.current = open;
  });
  const change = (next: boolean) => {
    if (next === latest.current) return;
    if (controlled === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const context = { id: React.useId(), open, change, latest, trigger: React.useRef(null) };
  return <DialogContext.Provider value={context}>{children}</DialogContext.Provider>;
}

export interface DialogTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Use the one child element as the trigger, instead of a plain button around it. */
  asChild?: boolean;
}

export const DialogTrigger = React.forwardRef<HTMLButtonElement, DialogTriggerProps>(({ asChild, onClick, ...props }, ref) => {
  const { id, open, change, trigger } = useDialog("DialogTrigger");
  const Part = asChild ? Slot : "button";
  return (
    <Part
      ref={useBoth(trigger as React.RefObject<HTMLButtonElement | null>, ref) as React.Ref<never>}
      type="button"
      data-8gn1-dialog-trigger=""
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      data-state={open ? "open" : "closed"}
      {...props}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) change(true);
      }}
    />
  );
});
DialogTrigger.displayName = "DialogTrigger";

export interface DialogCloseProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Use the one child element as the button that closes, instead of a plain button around it. */
  asChild?: boolean;
}

export const DialogClose = React.forwardRef<HTMLButtonElement, DialogCloseProps>(({ asChild, onClick, ...props }, ref) => {
  const { change } = useDialog("DialogClose");
  const Part = asChild ? Slot : "button";
  return (
    <Part
      ref={ref as React.Ref<never>}
      type="button"
      data-8gn1-dialog-close=""
      {...props}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (!event.defaultPrevented) change(false);
      }}
    />
  );
});
DialogClose.displayName = "DialogClose";

/** Where the focus goes when a window closes: the first of these that is still in the page. */
type Homes = (Element | null | undefined)[];
/** The window that is leaving at this moment, and its homes. One that opens meanwhile gives the focus back to those. */
let leaving: { el: HTMLElement; homes: Homes } | null = null;

/** The homes of each window that is there. What had the focus may lie in a window that has gone meanwhile: then its homes. */
const homesOf = new WeakMap<Element, { current: Homes }>();
function allHomes(homes: Homes, seen = new Set<Element>()): Element[] {
  return homes.flatMap((home) => {
    if (!home || seen.has(home)) return [];
    seen.add(home);
    const around = home.isConnected ? null : home.closest("dialog");
    return [home, ...allHomes((around && homesOf.get(around)?.current) || [], seen)];
  });
}

/** What had the focus, and the control of the panel it is in: a popover or a menu closes when the focus leaves it. The
 *  popover that the dialog is written in (`around`) counts also when what had the focus has gone already. */
function homesNow(page: Document, around: HTMLElement | undefined): Homes {
  if (leaving) return leaving.homes;
  const had = page.activeElement;
  const panel = had?.closest("[popover][id]") ?? around;
  return [had, panel && page.querySelector(`[aria-controls=${JSON.stringify(panel.id)}]`)];
}

/** A form around the holder that sends nothing. In a popover the dialog lies inside the form that the popover is in, and without
 *  this its fields and buttons would belong to that form: Enter in a field, or the button of a `ConfirmDialog`, would send it.
 *  A form presses its first submit button on Enter in a field, and a `Button` is one unless it says otherwise. So the first is
 *  ours, and disabled: then Enter does nothing, as in a dialog that lies in no form. A button that is pressed still sends
 *  this form, and that is stopped at the window, before an `onSubmitCapture` around it hears of it. */
function ownForm(holder: HTMLElement) {
  const form = document.createElement("form");
  form.style.display = "contents";
  form.noValidate = true;
  const none = document.createElement("button");
  none.disabled = true;
  none.hidden = true;
  form.append(none, holder);
  const stop = (event: Event) => {
    if (event.target !== form) return; // A form that is written in the dialog.
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener("submit", stop, true);
  // In a shadow root, or in another window, the window never hears of it: `submit` does not leave a shadow root.
  form.addEventListener("submit", stop);
  return {
    form,
    remove: () => {
      window.removeEventListener("submit", stop, true);
      form.remove();
    },
  };
}

const BODY = "[data-8gn1-dialog-body]";

/** The close button that `lg` draws itself. It is not the first control of the dialog: it is always there. */
const CORNER = "[data-8gn1-dialog-corner]";

/** What each body does to be a stop at once, before it has measured again. */
const stopNow = new WeakMap<Element, () => void>();

/** Whether the control could take the focus. One that is not drawn cannot. Where nothing is drawn at all, as in a test
 *  without layout, every one counts as drawn. */
function isThere(control: HTMLElement, win: HTMLElement) {
  if (control.tabIndex < 0 || control.matches(`:disabled, ${SCROLL_STOP}`) || control.closest("[hidden], [inert], [data-8gn1-toast-viewport]")) return false;
  if (getComputedStyle(control).visibility === "hidden") return false;
  return control.getClientRects().length > 0 || win.getClientRects().length === 0;
}

/** Asks with the window as it will lie. A body says that it is there after the window has been drawn the first time, so
 *  when the dialog opens its classes are not on the window yet. They are taken off again: the next drawing sets them. */
function asItWillLie<T>(win: HTMLElement, classes: string, ask: () => T) {
  const added = classes.split(" ").filter((name) => !win.classList.contains(name));
  win.classList.add(...added);
  const answer = ask();
  win.classList.remove(...added);
  return answer;
}

/** Where the focus goes instead of the first control, when a person could not see that one without scrolling: they start
 *  at the top (#565). That is the body when it scrolls, and else the window itself. Without any control, a body that
 *  scrolls takes it too, so that the keys scroll at once. `null`: the first control is in sight. */
function startInstead(win: HTMLElement): HTMLElement | null {
  const body = win.querySelector<HTMLElement>(BODY);
  const ask = (low = false) => {
    const first = [...win.querySelectorAll<HTMLElement>(CONTROLS)].find((control) => !control.matches(`${BODY}, ${CORNER}`) && isThere(control, win));
    if (first && inSight(first, win)) return null;
    if (body && !low && body.scrollHeight > body.clientHeight + 1) return body;
    return first ? win : null;
  };
  if (!body) return ask();
  return asItWillLie(win, WITH_BODY, () => (isLow(win, body) ? asItWillLie(win, WHOLE, () => ask(true)) : ask()));
}

/** `focusFirst`, without the body itself: it takes the focus to be scrolled with the keys, and is no control. */
function focusInside(el: HTMLElement) {
  const instead = startInstead(el);
  if (instead) {
    stopNow.get(instead)?.();
    instead.focus({ preventScroll: true });
    if (el.ownerDocument.activeElement === instead) return;
  }
  const stops = [...el.querySelectorAll<HTMLElement>(`${BODY}[tabindex]`)].map((body) => [body, body.getAttribute("tabindex")!] as const);
  for (const [body] of stops) body.removeAttribute("tabindex");
  focusFirst(el);
  for (const [body, was] of stops) body.setAttribute("tabindex", was);
}

export interface DialogContentProps extends React.HTMLAttributes<HTMLDialogElement> {
  /** How wide it may be. `sm` for a short question or one field, `md` for one focused task, `lg` for a whole record. `lg` has a close button in its corner. */
  size?: "sm" | "md" | "lg";
  /** What a screen reader calls the close button of `lg`. */
  closeLabel?: string;
  /** Called when the Escape key is about to close it. Prevent the event to keep it open. */
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  /** Called when the focus is about to go to the first control in it. Prevent the event to put the focus elsewhere. */
  onOpenAutoFocus?: (event: Event) => void;
  /** Called when it has closed and the focus is about to go back. Prevent the event to put the focus elsewhere. */
  onCloseAutoFocus?: (event: Event) => void;
}

export const DialogContent = React.forwardRef<HTMLDialogElement, DialogContentProps>((props, ref) => {
  const { open, change, latest, trigger } = useDialog("DialogContent");
  const newest = React.useRef(change);
  useClientLayoutEffect(() => {
    newest.current = change;
  });
  // It is in the page while it is open, and until its closing movement has ended.
  const [there, setThere] = React.useState(open);
  if (open && !there) setThere(true);
  const [holder, setHolder] = React.useState<HTMLElement | null>(null);
  const left = React.useRef<(() => void) | null>(null);
  const back = React.useRef<(() => void) | null>(null);
  const here = open || there;
  // Written in a popover, it lies in that panel; else at the end of the page. A panel that is not there yet is waited for.
  const popover = React.useContext(InPopover);
  useClientLayoutEffect(() => {
    const goBack = () => {
      const now = back.current;
      back.current = null;
      now?.();
    };
    goBack();
    if (!here || popover === null) return;
    const el = newHolder();
    const own = popover?.closest("form") ? ownForm(el) : null;
    // First in it: a panel may space and rule off everything but its last one.
    if (popover) popover.prepend(own?.form ?? el);
    else document.body.append(el);
    setHolder(el);
    return () => {
      // Taken out, and not closed first: closing sends the focus to what had it, also when that is the wrong place now.
      if (own) own.remove();
      else el.remove();
      setHolder(null);
      // The focus goes back when React has ended its work on the page: before that nobody hears it arrive, and a window that goes
      // at the same time still holds everything beside it dead. This effect runs again, or it has gone as a whole.
      back.current = left.current;
      left.current = null;
      queueMicrotask(goBack);
    };
  }, [here, popover]);
  const gone = React.useCallback(() => setThere(false), []);
  // While its content loads there is no window to hear the Escape key. A press outside closes no dialog.
  const escape = (event: KeyboardEvent) => {
    props.onEscapeKeyDown?.(event);
    // The one who wrote the dialog may keep it open.
    const kept = event.defaultPrevented;
    takeKey(event);
    if (kept) return;
    trigger.current?.focus({ preventScroll: true });
    change(false);
  };
  // A window that is there already stays, as it was, while new content of it loads: unseen, the browser would still hold
  // it as a window over the page, and the page behind would be dead with nothing to show for it.
  const keep = () => {
    const el = holder?.querySelector("dialog");
    if (!el) return;
    // The toasts in it are not the window's, and stay alive, as does the cross of `lg`.
    const thaw = freeze(el, `${CORNER}, :has([data-8gn1-toast-viewport])`);
    // Should it be closed now, the focus goes to its button. Safari gives a pressed button no focus, and nothing else
    // remembers it.
    const homes = homesOf.get(el);
    if (homes && trigger.current) homes.current = [trigger.current, ...homes.current];
    const release = takeOver(el);
    // Its own listeners are down meanwhile. The Escape key is heard by `Late`, before these.
    const close = () => newest.current(false);
    const deaf = hearClose(el, { open: () => latest.current, close, closed: close });
    return () => {
      deaf();
      release();
      thaw();
    };
  };
  return holder
    ? createPortal(
        <Late open={open} gone={gone} onEscape={escape} keep={keep}>
          <Window {...props} ref={ref} holder={holder} left={left} onGone={setThere} />
        </Late>,
        holder,
      )
    : null;
});
DialogContent.displayName = "DialogContent";

const WIDTH = { sm: "max-w-96", md: "max-w-112", lg: "max-w-[1100px]" };
/** `lg` is a column, so that what is between its header and its footer can scroll. The others scroll as a whole, until a
 *  `DialogBody` is in them. */
const INSIDE = {
  sm: "overflow-y-auto overflow-x-hidden p-5",
  md: "overflow-y-auto overflow-x-hidden p-5",
  lg: "flex max-h-[min(var(--seen,100dvh)*0.88,900px)] flex-col overflow-hidden",
};
/* With less motion asked for, the theme gives every element a transition of 0.01 ms on all it has. What a class of ours
   changes is then as it was until the next frame, and the sizes are asked at once: a table beside the body still measured
   as squeezed, so the body seemed to have room and the window turned back (#734). So what stands in the column has no
   transition then, unless it asks for one itself, as a `Collapse` does: it waits for the end of its own (`:where` gives way to
   each class). */
/** With a `DialogBody` the window is a column. What stands around the body, such as a form, takes no box of its own, so that
 *  header, body and footer stand in the column as if it were not there. */
const WITH_BODY = cn(
  "flex flex-col [&_[data-8gn1-dialog-through]:not([hidden],.hidden)]:contents",
  // What stands in the column, also through a form or a `div`, takes its size at once: see above.
  "motion-reduce:[:where(&>*)]:transition-none motion-reduce:[:where(&_[data-8gn1-dialog-through]>*)]:transition-none",
);
/** Where the body is left too little room, the window scrolls instead of it. Not before: a window that could scroll has its
 *  corners drawn differently. Everything in it keeps its height then. A table beside the body would else give way to nothing,
 *  the body would seem to have room again, and the two states would follow each other without end. */
const WHOLE = "overflow-x-hidden overflow-y-auto scroll-py-2 [&>*]:shrink-0 [&_[data-8gn1-dialog-through]>*]:shrink-0";

/** The first thing in the window: it marks it open before a field behind it takes the focus. Not in the insertion effect
 *  above: under a boundary (`Late`) React puts the window into the page after that one has run. */
function MarkOpen({ holder, homes }: { holder: HTMLElement; homes: React.RefObject<Homes> }) {
  useClientLayoutEffect(() => {
    const el = holder.querySelector("dialog")!;
    homesOf.set(el, homes);
    el.setAttribute("open", "");
  }, [holder, homes]);
  return null;
}

const Window = React.forwardRef<HTMLDialogElement, DialogContentProps & { holder: HTMLElement; left: React.RefObject<(() => void) | null>; onGone: (there: false) => void }>(
  ({ size = "md", closeLabel = "Close", onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus, holder, left, onGone, className, children, ...props }, ref) => {
    const { id, open, change, latest, trigger } = useDialog("DialogContent");
    const popover = React.useContext(InPopover);
    const win = React.useRef<HTMLDialogElement | null>(null);
    const homes = React.useRef<Homes>([]);
    const calls = React.useRef({ change, onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus });
    useClientLayoutEffect(() => {
      calls.current = { change, onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus };
    });
    const [names, setNames] = React.useState<{ title?: string; description?: string }>({});
    const named = React.useCallback<WindowContextValue["named"]>((part, name) => setNames((all) => (all[part] === name ? all : { ...all, [part]: name })), []);
    const [bodies, setBodies] = React.useState({ all: 0, low: 0 });
    const holds = React.useCallback<WindowContextValue["holds"]>((low) => {
      const count = (by: number) => setBodies((n) => ({ all: n.all + by, low: n.low + (low ? by : 0) }));
      count(1);
      return () => count(-1);
    }, []);

    // Earlier than a field in it that takes the focus by `autoFocus`. That one must be seen to take it.
    React.useInsertionEffect(() => {
      homes.current = homesNow(holder.ownerDocument, holder.closest<HTMLElement>("[data-8gn1-popover-content]") ?? undefined);
    }, [holder]);

    useClientLayoutEffect(() => {
      const el = win.current!;
      const page = el.ownerDocument;
      // StrictMode in React 18 can take the holder out between its two steps. The next one comes at once.
      if (!el.isConnected) return;
      left.current ??= () => {
        if (leaving?.el === el) leaving = null;
        const event = new Event("focus", { cancelable: true });
        calls.current.onCloseAutoFocus?.(event);
        // Only when nothing else took it.
        if (event.defaultPrevented || (page.activeElement && page.activeElement !== page.body)) return;
        for (const home of allHomes(homes.current)) {
          if (!(home instanceof HTMLElement) || !home.isConnected || home === page.body) continue;
          home.focus({ preventScroll: true });
          if (page.activeElement === home) return;
        }
        // None is left, as a row that went when the question about it was answered: the window under this one looks.
        lookAgain();
      };
      if (open) {
        const inside = el.contains(page.activeElement) ? (page.activeElement as HTMLElement) : null;
        el.inert = false;
        if (leaving?.el === el) leaving = null;
        show(el, inside);
        const release = takeOver(el);
        if (!inside) {
          const event = new Event("focus", { cancelable: true });
          calls.current.onOpenAutoFocus?.(event);
          if (!event.defaultPrevented) focusInside(el);
        }
        return release;
      }
      // A toast in it that has the focus gets it again: it cannot keep it, because the page it goes to is dead until the window
      // has gone. Then the window's own trigger, before what had it: Safari does not give the focus to a button that is pressed.
      const had = el.contains(page.activeElement) ? page.activeElement : null;
      const toast = had?.closest("[data-8gn1-toast-viewport]") ? had : null;
      homes.current = [toast, trigger.current, ...homes.current];
      leaving = { el, homes: homes.current };
      const moving = isShown(el) ? (el.getAnimations?.() ?? []).map((movement) => movement.finished) : [];
      // The toasts leave a closed dialog by themselves, a moment later.
      if (!moving.length && !toast) return onGone(false);
      // A second press on its button must not do the work a second time.
      el.inert = true;
      let still = true;
      void Promise.allSettled(moving).then(() => still && onGone(false));
      return () => {
        still = false;
      };
    }, [open, left, onGone, trigger]);

    // What closes it.
    useClientLayoutEffect(() => {
      if (!open) return;
      const el = win.current!;
      return hearClose(el, {
        open: () => latest.current,
        escape: (event) => calls.current.onEscapeKeyDown?.(event),
        close: () => calls.current.change(false),
        closed: () => {
          flushSync(() => calls.current.change(false));
          if (!latest.current || !el.isConnected) return;
          show(el, null);
          focusInside(el);
        },
      });
    }, [open, latest]);

    return (
      <WindowContext.Provider value={React.useMemo(() => ({ size, title: names.title, named, holds }), [size, names.title, named, holds])}>
        <dialog
          ref={useBoth(win, ref)}
          id={id}
          // It has the role by itself. Written out for a selector that looks for it.
          role="dialog"
          tabIndex={-1}
          aria-labelledby={names.title}
          aria-describedby={names.description}
          data-8gn1-dialog-content=""
          data-state={open ? "open" : "closed"}
          className={cn(
            // `h-auto`: the browser says `fit-content` for a dialog, and Safari 17 and 18.2 then give a part with `flex-1` in it no height.
            // `50vw`: a scroll bar that comes back while the window leaves does not move it.
            "fixed inset-auto left-[50vw] top-[var(--middle,50%)] z-50 max-h-[calc(var(--seen,100dvh)-(--spacing(8)))] h-auto w-[calc(100%-(--spacing(8)))] -translate-x-1/2 -translate-y-1/2 " +
              "corner-lg border-dialog bg-surface text-start text-body role-default outline-none overscroll-contain " +
              // The shade is written out: before Safari 17.4 it knows no value of the page.
              "backdrop:bg-[rgb(0_0_0/0.55)] backdrop:backdrop-blur-[2px] " +
              // It stays unseen from the end of the closing movement until it is taken out.
              "data-[state=closed]:opacity-0 data-[state=closed]:backdrop:opacity-0 data-[state=open]:animate-modal-in data-[state=closed]:animate-modal-out data-[state=open]:backdrop:animate-overlay-in data-[state=closed]:backdrop:animate-overlay-out",
            WIDTH[size],
            INSIDE[size],
            bodies.all > 0 && WITH_BODY,
            bodies.low > 0 && WHOLE,
            // How the popover's panel is told to set its text is not the dialog's: the panels reset these too.
            popover && "whitespace-normal normal-case not-italic cursor-auto",
            className,
          )}
          {...props}
        >
          <MarkOpen holder={holder} homes={homes} />
          {/* What opens in a window does not lie over the popover around it: the window does, and the browser knows that. */}
          <HeldIn.Provider value={null}>{children}</HeldIn.Provider>
          {size === "lg" && (
            <DialogClose asChild data-8gn1-dialog-corner="">
              <Button variant="ghost" size="lg" iconOnly aria-label={closeLabel} className="absolute end-3 top-3">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </Button>
            </DialogClose>
          )}
        </dialog>
      </WindowContext.Provider>
    );
  },
);
Window.displayName = "DialogContent";

export const DialogHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => {
  const { size } = React.useContext(WindowContext);
  return <div ref={ref} data-8gn1-dialog-header="" className={cn("flex flex-col gap-1.5", size === "lg" ? "border-b border-border p-5 pe-16" : "mb-3", className)} {...props} />;
});
DialogHeader.displayName = "DialogHeader";

/** What the body of a dialog is left, at least, before the window scrolls instead of it, in the root's text size. */
const LEAST = 6;

/** Whether the body would be left so little room that the window had better scroll as a whole. */
function isLow(win: Element, body: HTMLElement) {
  // What it would get: the window, less everything else in it.
  const left = win.clientHeight - (win.scrollHeight - body.offsetHeight);
  const text = parseFloat(getComputedStyle(body.ownerDocument.documentElement).fontSize) || 16;
  return body.scrollHeight > left + 1 && left < LEAST * text;
}

/** The ring around a field, in pixels. */
const RING = 2;
/** So much of a field may lie outside the body, in pixels, and Firefox still takes it for one that is all there. It is 3, and
 *  a part of one. */
const LEFT = 4;

/** Moves the body so far that the ring of a field in it is whole, where the field is as good as all there.
 *  Firefox leaves such a field where it is, whatever room the box asks for. */
function showRing(body: HTMLElement, field: HTMLElement) {
  if (!field.isConnected || !body.contains(field) || field.closest("[popover]") || !field.matches(":focus-visible")) return;
  const box = body.getBoundingClientRect();
  const it = field.getBoundingClientRect();
  if (it.top < box.top - LEFT || it.bottom > box.bottom + LEFT) return;
  if (it.bottom + RING > box.bottom) body.scrollTop += Math.ceil(it.bottom + RING - box.bottom);
  else if (it.top - RING < box.top) body.scrollTop -= Math.ceil(box.top - it.top + RING);
}

/** Asks, whenever something in the window changes its size or its content, whether the body can scroll, and whether it has
 *  been left so little room that the window had better scroll as a whole. */
function useRoom(ref: React.RefObject<HTMLDivElement | null>) {
  const [room, setRoom] = React.useState({ scrolls: false, low: false });
  const again = React.useRef(() => {});
  const drawn = React.useRef(false);
  useClientLayoutEffect(() => {
    drawn.current = room.low;
  }, [room.low]);
  useClientLayoutEffect(() => {
    const el = ref.current!;
    const win = el.closest("dialog");
    if (!win) return;
    let height = 0;
    // The window's height at the last look.
    let around = 0;
    // How far the person had scrolled when the body and the window change over: the other one takes that on.
    let read: number | null = null;
    // Whether the person sees the field that has the focus: it is only kept in sight for one who does. Asked when they
    // scroll and not when the room changes, so that then it says how it was before. One that they go to, write in or press
    // is theirs, however little of it is seen: the first line of a high one, for example.
    let seen = true;
    // They did so just now. A scroll that follows is the browser's, which shows the line they write in and no more.
    let theirs = 0;
    // And as it was when the body and the window changed over.
    let saw = false;
    const look = () => {
      const page = el.ownerDocument;
      const low = isLow(win, el);
      const over = (!low && el.scrollHeight > el.clientHeight + 1) || el.scrollWidth > el.clientWidth + 1;
      // While it has the focus it stays a stop, or the focus would be lost to the page.
      const focused = page.activeElement;
      setRoom((was) => {
        const scrolls = over || (was.scrolls && focused === el);
        return was.low === low && was.scrolls === scrolls ? was : { scrolls, low };
      });
      const top = () => el.getBoundingClientRect().top - win.getBoundingClientRect().top - win.clientTop;
      if (low !== drawn.current && read === null) {
        read = drawn.current ? Math.max(0, -top()) : el.scrollTop;
        saw = seen;
      }
      else if (read !== null) {
        if (low) win.scrollTop = read && win.scrollTop + top() + read;
        else el.scrollTop = read;
        read = null;
        if (saw && focused !== el && el.contains(focused)) focused!.scrollIntoView({ block: "nearest" });
      }
      // It has become lower, by the keyboard of a phone for one: the field that is written in comes along, if it was in
      // sight. A person who has scrolled away from it is reading. Only the body is moved, and no more than brings its top
      // to the top.
      if (el.clientHeight < height && focused && focused !== el && el.contains(focused) && seen) {
        const box = el.getBoundingClientRect();
        const field = focused.getBoundingClientRect();
        const under = field.bottom + 8 - box.bottom;
        if (under > 0) el.scrollTop += Math.min(under, Math.max(0, field.top - box.top - 8));
      }
      // More room, or less in it, can bring the field back into sight without a scroll.
      if (!seen && read === null && focused instanceof HTMLElement && focused !== el && el.contains(focused)) seen = inSight(focused, win);
      height = el.clientHeight;
      around = win.clientHeight;
    };
    again.current = look;
    look();
    if (typeof ResizeObserver === "undefined") return;
    const sizes = new ResizeObserver(look);
    const watch = () => {
      for (const box of [el, win, ...el.children]) sizes.observe(box);
    };
    watch();
    const changes = new MutationObserver(() => {
      watch();
      look();
    });
    changes.observe(win, { subtree: true, childList: true, characterData: true, attributes: true });
    const view = el.ownerDocument.defaultView!;
    const sight = () => {
      const field = el.ownerDocument.activeElement;
      // Not when the room has changed and has not been looked at: this would say how it is now, not how it was.
      if (!theirs && el.clientHeight === height && win.clientHeight === around) seen = field instanceof HTMLElement && el.contains(field) && inSight(field, win);
    };
    // The field that kept the focus while the browser's window lost it. When the person comes back to the window, the page
    // hears of the focus again: they have not gone to the field.
    let kept: Element | null = null;
    const left = ({ target }: Event) => void (kept = target === el.ownerDocument.activeElement ? (target as Element) : null);
    const used = (event: Event) => {
      const field = el.ownerDocument.activeElement;
      if (field === el || !el.contains(field) || !field!.contains(event.target as Node)) return;
      if (event.type === "focusin" && field === kept) return;
      seen = true;
      view.cancelAnimationFrame(theirs);
      // Two pictures: the browser moves the line into sight in the first, and some tell of it in the second.
      theirs = view.requestAnimationFrame(() => (theirs = view.requestAnimationFrame(() => (theirs = 0))));
    };
    // Caught on the way down: a box that scrolls says so to itself alone.
    win.addEventListener("scroll", sight, true);
    win.addEventListener("focusout", left, true);
    for (const kind of ["focusin", "input", "click"]) win.addEventListener(kind, used, true);
    return () => {
      view.cancelAnimationFrame(theirs);
      win.removeEventListener("scroll", sight, true);
      win.removeEventListener("focusout", left, true);
      for (const kind of ["focusin", "input", "click"]) win.removeEventListener(kind, used, true);
      sizes.disconnect();
      changes.disconnect();
    };
  }, [ref]);
  useClientLayoutEffect(() => {
    const el = ref.current!;
    stopNow.set(el, () => {
      // The attribute now, for the focus, and the state, so that the next drawing keeps it or takes it away. A
      // `tabIndex` of the caller's own stands.
      if (!el.hasAttribute("tabindex")) el.tabIndex = 0;
      setRoom((was) => ({ ...was, scrolls: true }));
    });
    return () => void stopNow.delete(el);
  }, [ref]);
  return { ...room, again };
}

/** Marks what stands between the body and its window, for `WITH_BODY`. Not in a panel: what is there is the panel's. */
function useThrough(ref: React.RefObject<HTMLDivElement | null>) {
  useClientLayoutEffect(() => {
    const el = ref.current!;
    const around: Element[] = [];
    let at = el.parentElement;
    for (; at && !at.matches("dialog, [popover]"); at = at.parentElement) around.push(at);
    if (!at?.matches("dialog")) return;
    for (const box of around) box.setAttribute("data-8gn1-dialog-through", "");
    return () => {
      for (const box of around) if ([...box.querySelectorAll(BODY)].every((body) => body === el)) box.removeAttribute("data-8gn1-dialog-through");
    };
  }, [ref]);
}

export const DialogBody = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, onBlur, onFocus, ...props }, ref) => {
  const { size, holds, title } = React.useContext(WindowContext);
  const own = React.useRef<HTMLDivElement>(null);
  useThrough(own);
  const { scrolls, low, again } = useRoom(own);
  useClientLayoutEffect(() => holds(low), [holds, low]);
  return (
    <div
      ref={useBoth(own, ref)}
      data-8gn1-dialog-body=""
      // While it can scroll it is a stop of the Tab key, and says what it is (docs/conventions/parts-that-scroll.md).
      tabIndex={scrolls ? 0 : undefined}
      role={scrolls ? "group" : undefined}
      aria-labelledby={scrolls && props["aria-label"] === undefined ? title : undefined}
      className={cn(
        // `relative`: what is placed absolutely in it, such as words only for a screen reader, scrolls with it.
        "relative scroll-py-2 overflow-auto focus-ring-inside",
        // A word too long for its line is broken. All in the body inherits it. `break-word` and not `anywhere`: that one
        // counts a word as one letter wide, and the columns of a table would become as narrow as that.
        "wrap-break-word",
        // The room between one thing and the next. Not for the panel of a popover: it is written here and stands elsewhere.
        "[:where(&>*+*:not([popover]))]:mt-3",
        low ? "shrink-0" : "min-h-0 flex-auto",
        // Only while it scrolls: it changes how the window is drawn.
        scrolls && "overscroll-contain",
        // `sm` and `md` have their room around everything. The body reaches the edges, so that no focus ring is cut.
        // The room at the top is a box that scrolls away, not padding: a heading that stays then stays at the very top.
        size === "lg" ? "px-5 pb-5 before:block before:h-5" : "-mx-5 -my-1 px-5 pb-1 before:block before:h-1",
        className,
      )}
      {...props}
      onBlur={(event) => {
        onBlur?.(event);
        if (event.target === event.currentTarget) again.current();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        const body = event.currentTarget;
        const field = event.target;
        if (field === body) return;
        showRing(body, field);
        // Safari brings a text field into sight after it has said that the field has the focus, and by its line of text:
        // under a field with much room below that line, less than the ring is left. So it is asked once more, two pictures on.
        const view = body.ownerDocument.defaultView!;
        view.requestAnimationFrame(() => view.requestAnimationFrame(() => showRing(body, field)));
      }}
    />
  );
});
DialogBody.displayName = "DialogBody";

/** Tells the window under which id its name or its description is. */
function useNaming(part: "title" | "description", own: string | undefined) {
  const { named } = React.useContext(WindowContext);
  const made = React.useId();
  const id = own ?? made;
  useClientLayoutEffect(() => {
    named(part, id);
    return () => named(part, undefined);
  }, [named, part, id]);
  return id;
}

export interface DialogTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** Use the one child element as the title, instead of a heading around it. */
  asChild?: boolean;
}

export const DialogTitle = React.forwardRef<HTMLHeadingElement, DialogTitleProps>(({ asChild, className, ...props }, ref) => {
  const Part = asChild ? Slot : "h2";
  return <Part ref={ref as React.Ref<never>} data-8gn1-dialog-title="" className={cn("wrap-break-word text-title role-strong", className)} {...props} id={useNaming("title", props.id)} />;
});
DialogTitle.displayName = "DialogTitle";

export interface DialogDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  /** Use the one child element as the description, instead of a paragraph around it. A list needs it. */
  asChild?: boolean;
}

export const DialogDescription = React.forwardRef<HTMLParagraphElement, DialogDescriptionProps>(({ asChild, className, ...props }, ref) => {
  const Part = asChild ? Slot : "p";
  return <Part ref={ref as React.Ref<never>} data-8gn1-dialog-description="" className={cn("wrap-break-word text-small role-subtle", className)} {...props} id={useNaming("description", props.id)} />;
});
DialogDescription.displayName = "DialogDescription";

/* The buttons go onto a second row when they do not fit in one, in the order they are written in: never turned round, or Tab
   would go against the eye. A button keeps its own width, and its words one line: only one that is wider than the window by
   itself breaks them, and grows in height. Its height stays its own while its words are one line.
   `:where` counts for nothing, so that a class on the client's own button wins. The two without it must win over the button. */
const FOOTER_BUTTON = cn(
  "[:where(&>[data-8gn1-button])]:max-w-full [:where(&>[data-8gn1-button])]:text-center [&>[data-8gn1-button]]:whitespace-normal [:where(&>[data-8gn1-button])]:wrap-anywhere",
  // The height of each size becomes the least height. The height is `fit-content` and not `auto`: a flex row stretches `auto`,
  // and small buttons would be drawn as high as a large one beside them. As a least height Firefox does not know `fit-content`.
  "[&>.control-xs]:h-fit [:where(&>.control-xs)]:min-h-5 [&>.control-sm]:h-fit [:where(&>.control-sm)]:min-h-6 [&>.control-md]:h-fit [:where(&>.control-md)]:min-h-8 [&>.control-lg]:h-fit [:where(&>.control-lg)]:min-h-10",
  // A little room above and below words on two lines, where one line still fits the height of the size with a border.
  "[:where(&>.control-xs)]:leading-tight [:where(&>.control-sm)]:leading-tight [&>.control-sm]:py-px [&>.control-md]:py-px [&>.control-lg]:py-px",
);

export const DialogFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => {
  const { size } = React.useContext(WindowContext);
  // The line goes from edge to edge, also where the window has room around everything in it.
  return <div ref={ref} data-8gn1-dialog-footer="" className={cn("flex flex-wrap justify-end gap-2 border-t border-border px-5 pt-3.5", FOOTER_BUTTON, size === "lg" ? "pb-3.5" : "-mx-5 -mb-1.5 mt-5", className)} {...props} />;
});
DialogFooter.displayName = "DialogFooter";
