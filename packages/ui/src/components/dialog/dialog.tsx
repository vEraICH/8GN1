"use client";

import * as React from "react";
import { createPortal, flushSync } from "react-dom";
import { cn } from "../../lib/cn";
import { focusFirst } from "../../lib/focus-first";
import { isShown, isTop, show, stood, takeOver } from "../../lib/modal";
import { Slot } from "../../lib/slot";
import { newHolder, shown, useBoth } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { Button } from "../button/button";

/* A window over the page, on the browser's own `<dialog>`. The browser draws it above everything else, with its shade, and
   makes the page behind dead. The rest is ours:
   - What closes it: the Escape key, a press on the shade, and the way back of an Android phone. All three only ask the
     owner, who may refuse. The browser would close it without asking.
   - Its name and its description, from the title and the description in it.
   - The page behind stands still (lib/modal.ts).
   - Where the focus goes, and where it goes back to.
   - The closing movement. The window stays until it has ended, and takes no press meanwhile.
   It lies at the end of the page, whatever it is written in, and has the density and the theme of the page. */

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
  /** A title or a description says that it is there, and under which id. */
  named: (part: "title" | "description", id: string | undefined) => void;
}
const WindowContext = React.createContext<WindowContextValue>({ size: "md", named: () => {} });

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

/** What had the focus, and the control of the panel it is in: a popover or a menu closes when the focus leaves it. */
function homesNow(page: Document): Homes {
  if (leaving) return leaving.homes;
  const had = page.activeElement;
  const panel = had?.closest("[popover][id]");
  return [had, panel && page.querySelector(`[aria-controls=${JSON.stringify(panel.id)}]`)];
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
  const { open } = useDialog("DialogContent");
  // It is in the page while it is open, and until its closing movement has ended.
  const [there, setThere] = React.useState(open);
  if (open && !there) setThere(true);
  const [holder, setHolder] = React.useState<HTMLElement | null>(null);
  const left = React.useRef<(() => void) | null>(null);
  const back = React.useRef<(() => void) | null>(null);
  const here = open || there;
  useClientLayoutEffect(() => {
    const goBack = () => {
      const now = back.current;
      back.current = null;
      now?.();
    };
    goBack();
    if (!here) return;
    const el = newHolder();
    document.body.append(el);
    setHolder(el);
    return () => {
      // Taken out, and not closed first: closing sends the focus to what had it, also when that is the wrong place now.
      el.remove();
      setHolder(null);
      // The focus goes back when React has ended its work on the page: before that nobody hears it arrive, and a window that goes
      // at the same time still holds everything beside it dead. This effect runs again, or it has gone as a whole.
      back.current = left.current;
      left.current = null;
      queueMicrotask(goBack);
    };
  }, [here]);
  return holder ? createPortal(<Window {...props} ref={ref} holder={holder} left={left} onGone={setThere} />, holder) : null;
});
DialogContent.displayName = "DialogContent";

const WIDTH = { sm: "max-w-96", md: "max-w-112", lg: "max-w-[1100px]" };
/** `lg` is a column, so that what is between its header and its footer can scroll. The others scroll as a whole. */
const INSIDE = {
  sm: "overflow-y-auto overflow-x-hidden p-5",
  md: "overflow-y-auto overflow-x-hidden p-5",
  lg: "flex max-h-[min(var(--seen,100dvh)*0.88,900px)] flex-col overflow-hidden",
};

/** Something the person has opened in the window, and closes with a press beside it. Not what only shows itself. */
const PANELS = '[popover]:not([role="tooltip"], [data-8gn1-hover-card-content], [data-8gn1-toast-viewport])';

/** The key ends a word that is being put together (Japanese, Chinese). Safari sends it a moment later and marks it with 229. */
const composing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;

const Window = React.forwardRef<HTMLDialogElement, DialogContentProps & { holder: HTMLElement; left: React.RefObject<(() => void) | null>; onGone: (there: false) => void }>(
  ({ size = "md", closeLabel = "Close", onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus, holder, left, onGone, className, children, ...props }, ref) => {
    const { id, open, change, latest, trigger } = useDialog("DialogContent");
    const win = React.useRef<HTMLDialogElement | null>(null);
    const homes = React.useRef<Homes>([]);
    const calls = React.useRef({ change, onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus });
    useClientLayoutEffect(() => {
      calls.current = { change, onEscapeKeyDown, onOpenAutoFocus, onCloseAutoFocus };
    });
    const [names, setNames] = React.useState<{ title?: string; description?: string }>({});
    const named = React.useCallback<WindowContextValue["named"]>((part, name) => setNames((all) => (all[part] === name ? all : { ...all, [part]: name })), []);

    // Earlier than a field in it that takes the focus by `autoFocus`. That one must be seen to take it.
    React.useInsertionEffect(() => {
      homes.current = homesNow(holder.ownerDocument);
      homesOf.set(holder.querySelector("dialog")!, homes);
      holder.querySelector("dialog")!.setAttribute("open", "");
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
          if (!event.defaultPrevented) focusFirst(el);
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
      const page = el.ownerDocument;
      const mine = () => latest.current && isTop(el);
      // Heard before a field in the window that uses the same key, and after the panels that lie over the window.
      const key = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || composing(event) || !mine()) return;
        // A window that is not ours lies above this one, or a panel that the browser closes by itself.
        const around = event.target instanceof Element ? event.target.closest("dialog") : null;
        if (around && around !== el) return;
        if ([...el.querySelectorAll<HTMLElement>('[popover]:not([popover="manual"])')].some(shown)) return;
        calls.current.onEscapeKeyDown?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (!event.repeat) calls.current.change(false);
      };
      // Safari up to 18 sends `cancel` after an Escape that was for something else: a panel that it has closed, or a word that is
      // being written. While the key is down it is never the way back of a phone. Heard at the window, because a panel lets
      // the key go no further.
      const view = page.defaultView!;
      let escapes = false;
      const pressed = (event: KeyboardEvent) => {
        escapes = event.key === "Escape";
      };
      const released = () => {
        escapes = false;
      };
      // The way back of an Android phone. A file field in the window tells of its own `cancel` too.
      const cancel = (event: Event) => {
        if (event.target !== el) return;
        event.preventDefault();
        if (!escapes && mine()) calls.current.change(false);
      };
      // The browser closed it all the same, or a form with `method="dialog"` did.
      const closed = (event: Event) => {
        if (event.target !== el || isShown(el) || !latest.current) return;
        flushSync(() => calls.current.change(false));
        if (!latest.current || !el.isConnected) return;
        show(el, null);
        focusFirst(el);
      };
      // A press that starts and ends on the shade. It is a part of the window for the browser, so its place decides.
      // `click`, because a press that is not over yet would go on to the page.
      const beside = (event: MouseEvent) => {
        if (event.target !== el) return event.target === page.body;
        const out = (box: DOMRect) => event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        const before = stood(el);
        return out(el.getBoundingClientRect()) && (!before || out(before));
      };
      let began = false;
      const down = (event: PointerEvent) => {
        // One press closes one thing: first what is open in the window.
        began = beside(event) && ![...el.querySelectorAll<HTMLElement>(PANELS)].some(shown);
      };
      // Asked of the finger and not of the click: a phone may move the place of its click to what it takes the press for.
      const up = (event: PointerEvent) => {
        began &&= beside(event);
      };
      const click = (event: MouseEvent) => {
        if (event.target !== event.currentTarget || !began || !mine()) return;
        began = false;
        calls.current.change(false);
      };
      view.addEventListener("keydown", pressed, true);
      view.addEventListener("keyup", released, true);
      view.addEventListener("blur", released);
      page.addEventListener("keydown", key, true);
      page.addEventListener("pointerdown", down, true);
      page.addEventListener("pointerup", up, true);
      el.addEventListener("click", click);
      page.body.addEventListener("click", click);
      el.addEventListener("cancel", cancel);
      el.addEventListener("close", closed);
      return () => {
        view.removeEventListener("keydown", pressed, true);
        view.removeEventListener("keyup", released, true);
        view.removeEventListener("blur", released);
        page.removeEventListener("keydown", key, true);
        page.removeEventListener("pointerdown", down, true);
        page.removeEventListener("pointerup", up, true);
        el.removeEventListener("click", click);
        page.body.removeEventListener("click", click);
        el.removeEventListener("cancel", cancel);
        el.removeEventListener("close", closed);
      };
    }, [open, latest]);

    return (
      <WindowContext.Provider value={React.useMemo(() => ({ size, named }), [size, named])}>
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
            className,
          )}
          {...props}
        >
          {children}
          {size === "lg" && (
            <DialogClose asChild>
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
  return <Part ref={ref as React.Ref<never>} data-8gn1-dialog-title="" className={cn("text-title role-strong", className)} {...props} id={useNaming("title", props.id)} />;
});
DialogTitle.displayName = "DialogTitle";

export interface DialogDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  /** Use the one child element as the description, instead of a paragraph around it. A list needs it. */
  asChild?: boolean;
}

export const DialogDescription = React.forwardRef<HTMLParagraphElement, DialogDescriptionProps>(({ asChild, className, ...props }, ref) => {
  const Part = asChild ? Slot : "p";
  return <Part ref={ref as React.Ref<never>} data-8gn1-dialog-description="" className={cn("text-small role-subtle", className)} {...props} id={useNaming("description", props.id)} />;
});
DialogDescription.displayName = "DialogDescription";

export const DialogFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => {
  const { size } = React.useContext(WindowContext);
  // The line goes from edge to edge, also where the window has room around everything in it.
  return <div ref={ref} data-8gn1-dialog-footer="" className={cn("flex justify-end gap-2 border-t border-border px-5 pt-3.5", size === "lg" ? "pb-3.5" : "-mx-5 -mb-1.5 mt-5", className)} {...props} />;
});
DialogFooter.displayName = "DialogFooter";
