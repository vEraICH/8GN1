"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";
import { Late, takeKey } from "../../lib/late";
import { onNothing, windowAround } from "../../lib/keep-focus";
import { MENU_MOTION_CLASS, MENU_PANEL_CLASS, TOP_LAYER_CLASS } from "../../lib/panel";
import { keepPlaced } from "../../lib/place";
import { Slot } from "../../lib/slot";
import { native, shown, useBoth, useHolder, useHolds, whenShown } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { variants } from "../../lib/variants";
import { plain } from "../../lib/words";

/* A list of actions or choices that a button opens. The focus really goes to the items: the keys and the pointer both move
   it, so there is never more than one item lit, and a screen reader follows by itself.

   The panel stands on the browser's own popover, as the Combobox does: `popover="manual"`, opened by our own call and never
   by an attribute (see popover.tsx). What opens it, what closes it, the keys and the way back for the focus are ours. */
export { MENU_MOTION_CLASS, MENU_PANEL_CLASS };

type Edge = "first" | "last";

interface MenuContextValue {
  id: string;
  open: boolean;
  change: (open: boolean) => void;
  trigger: React.RefObject<HTMLElement | null>;
  /** A key opened it, and this item gets the focus. Without one the panel gets it. */
  start: React.RefObject<Edge | null>;
  /** The client's `onSelect` is running, and may move the focus. */
  choosing: React.RefObject<boolean>;
  /** A press or the focus outside closed it, or the Tab key: the focus is not pulled back. */
  left: React.RefObject<boolean>;
  /** It was a press on nothing, in a dialog: then it is pulled back all the same (see `onNothing`). */
  nothing: React.RefObject<boolean>;
}
const MenuContext = React.createContext<MenuContextValue | null>(null);

function useMenu(part: string): MenuContextValue {
  const context = React.useContext(MenuContext);
  if (!context) throw new Error(`<${part}> must be inside <DropdownMenu>.`);
  return context;
}

const ITEM = '[role^="menuitem"]:not([aria-disabled])';
const itemsOf = (panel: Element) => [...panel.querySelectorAll<HTMLElement>(ITEM)];
const DETAIL = "data-8gn1-dropdown-menu-detail";
/** What an item says, without its detail: typing goes by this. */
const said = (node: Node): string =>
  node.nodeType === Node.TEXT_NODE ? node.textContent! : node instanceof Element && !node.hasAttribute(DETAIL) ? [...node.childNodes].map(said).join("") : "";
const wordsOf = (item: HTMLElement) => plain(item.dataset.text ?? said(item));
/** The keys were used last, or the pointer: only by key does the lit item wear the ring (`keyed-ring`). */
const byKeys = (panel: Element, keys: boolean) => panel.toggleAttribute("data-keys", keys);
const goTo = (panel: HTMLElement, item: HTMLElement | undefined) => {
  if (item) byKeys(panel, true);
  item?.focus();
  // With the first item its heading is in sight too.
  if (item && item === itemsOf(panel)[0]) panel.scrollTop = 0;
};

/** This key has done its work. Held down, the browser sends it again and again, to whatever has the focus by then: the
 *  trigger, which would open the menu again, or the button of a dialog that an item has opened. */
function once(key: string) {
  const again = (event: KeyboardEvent) => {
    if (event.type === "keydown" && event.key === key && event.repeat) {
      event.preventDefault();
      event.stopImmediatePropagation();
    } else {
      window.removeEventListener("keydown", again, true);
      window.removeEventListener("keyup", again, true);
    }
  };
  window.addEventListener("keydown", again, true);
  window.addEventListener("keyup", again, true);
}

export interface DropdownMenuProps {
  children?: React.ReactNode;
  /** Whether the menu is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it is open at first, when `DropdownMenu` keeps the state. */
  defaultOpen?: boolean;
  /** Called when a person opens or closes it. */
  onOpenChange?: (open: boolean) => void;
}

export function DropdownMenu({ children, open: controlled, defaultOpen = false, onOpenChange }: DropdownMenuProps) {
  useHolds();
  const [own, setOwn] = React.useState(defaultOpen);
  const open = controlled ?? own;
  // One key can ask twice before React has drawn: Tab closes the menu, and a Dialog around it moves the focus away. The
  // client is told once. An owner who refuses is asked again the next time.
  const told = React.useRef<boolean | null>(null);
  const change = (next: boolean) => {
    if (next === open || next === told.current) return;
    told.current = next;
    queueMicrotask(() => {
      told.current = null;
    });
    if (controlled === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const context = { id: React.useId(), open, change, trigger: React.useRef(null), start: React.useRef(null), choosing: React.useRef(false), left: React.useRef(false), nothing: React.useRef(false) };
  return <MenuContext.Provider value={context}>{children}</MenuContext.Provider>;
}

export interface DropdownMenuTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Use the one child element as the trigger, instead of a plain button around it. */
  asChild?: boolean;
}

export const DropdownMenuTrigger = React.forwardRef<HTMLButtonElement, DropdownMenuTriggerProps>(({ asChild, onClick, onKeyDown, ...props }, ref) => {
  const { id, open, change, trigger, start, left } = useMenu("DropdownMenuTrigger");
  const Part = asChild ? Slot : "button";
  return (
    <Part
      ref={useBoth(trigger as React.RefObject<HTMLButtonElement | null>, ref) as React.Ref<never>}
      type="button"
      id={`${id}-trigger`}
      data-8gn1-dropdown-menu-trigger=""
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      data-state={open ? "open" : "closed"}
      {...props}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        start.current = null;
        left.current = false;
        change(!open);
      }}
      onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        const edge = ({ Enter: "first", " ": "first", ArrowDown: "first", ArrowUp: "last" } as const)[event.key];
        if (event.defaultPrevented || !edge || event.ctrlKey || event.metaKey || event.altKey) return;
        // Ours, or the browser would press the button too.
        event.preventDefault();
        if (event.repeat) return;
        once(event.key);
        start.current = edge;
        if (!open || !event.key.startsWith("Arrow")) return change(!open);
        // The arrows go into the open menu. One whose content is still loading takes them when it comes.
        const panel = event.currentTarget.ownerDocument.getElementById(id);
        if (panel) goTo(panel, itemsOf(panel).at(edge === "first" ? 0 : -1));
      }}
    />
  );
});
DropdownMenuTrigger.displayName = "DropdownMenuTrigger";

export interface DropdownMenuContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The side of the trigger it opens on. It takes the other side when this one has too little room. */
  side?: "top" | "right" | "bottom" | "left";
  /** Which edge of the trigger it lines up with. It slides along it to stay on the screen. */
  align?: "start" | "center" | "end";
  /** The gap between the menu and its trigger, in pixels. */
  sideOffset?: number;
}

export const DropdownMenuContent = React.forwardRef<HTMLDivElement, DropdownMenuContentProps>((props, ref) => {
  const { open, change, trigger, left } = useMenu("DropdownMenuContent");
  // It is in the page while it is open, and until its closing movement has ended.
  const [there, setThere] = React.useState(open);
  if (open && !there) setThere(true);
  const holder = useHolder(open || there, trigger, true);
  const gone = React.useCallback(() => setThere(false), []);
  // While its content loads there is no menu to hear what closes it.
  const escape = (event: KeyboardEvent) => {
    takeKey(event);
    trigger.current?.focus({ preventScroll: true });
    change(false);
  };
  // The content may come in the same moment, and then the menu closes as one that was there: the focus stays away.
  const leave = () => {
    left.current = true;
    change(false);
  };
  return holder
    ? createPortal(
        <Late open={open} gone={gone} onEscape={escape} beside={trigger} onLeave={leave}>
          <Panel {...props} ref={ref} onGone={setThere} />
        </Late>,
        holder,
      )
    : null;
});
DropdownMenuContent.displayName = "DropdownMenuContent";

const Panel = React.forwardRef<HTMLDivElement, DropdownMenuContentProps & { onGone: (there: false) => void }>(
  ({ side = "bottom", align = "center", sideOffset = 4, onGone, className, onKeyDown, onPointerMove, onPointerLeave, onPointerDown, ...props }, ref) => {
    const { id, open, change, trigger, start, choosing, left, nothing } = useMenu("DropdownMenuContent");
    const panel = React.useRef<HTMLDivElement | null>(null);
    const latest = React.useRef(change);
    const typed = React.useRef({ text: "", at: 0 });
    const pointer = React.useRef("");
    const [name, setName] = React.useState<string>();
    useClientLayoutEffect(() => {
      latest.current = change;
    });

    useClientLayoutEffect(() => {
      const el = panel.current!;
      const page = el.ownerDocument;
      if (open) {
        left.current = false;
        nothing.current = false;
        typed.current.text = "";
        setName(trigger.current?.id);
        if (!native()) {
          // The plain way: an ordinary box above the page. It does not move, because its place is measured.
          el.removeAttribute("popover");
          el.style.animation = "none";
        }
        return whenShown(el, undefined, { button: trigger.current, refused: () => latest.current(false) });
      }
      start.current = null;
      if (shown(el)) el.hidePopover();
      // Back to the trigger, unless the focus already has a new place. The dialog around the trigger, which a press on
      // nothing gives the focus, is no new place.
      const at = page.activeElement;
      const lost = !at || at === page.body || el.contains(at) || (nothing.current && at.contains(trigger.current));
      if (lost && (!left.current || nothing.current)) trigger.current?.focus({ preventScroll: true });
      const moving = native() ? el.getAnimations().map((movement) => movement.finished) : [];
      if (!moving.length) return onGone(false);
      let still = true;
      void Promise.allSettled(moving).then(() => still && onGone(false));
      return () => {
        still = false;
      };
    }, [open, onGone, start, left, nothing, trigger]);

    useClientLayoutEffect(() => {
      const el = panel.current!;
      const button = trigger.current;
      if (!open || !button) return;
      return whenShown(
        el,
        () => {
          delete el.dataset.side;
          return keepPlaced(el, button, { side, align, gap: sideOffset, clear: true });
        },
        { button },
      );
    }, [open, side, align, sideOffset, trigger]);

    // Once it stands in its place, so that nothing scrolls to reach it.
    useClientLayoutEffect(() => {
      if (!open) return;
      const el = panel.current!;
      const enter = () => {
        byKeys(el, false);
        el.focus({ preventScroll: true });
        if (start.current) goTo(el, itemsOf(el).at(start.current === "first" ? 0 : -1));
      };
      return whenShown(el, enter, { button: trigger.current });
    }, [open, start, trigger]);

    // An item that goes away takes the focus with it, and with the focus the keys.
    useClientLayoutEffect(() => {
      if (!open) return;
      const el = panel.current!;
      const watch = new MutationObserver(() => {
        if (el.ownerDocument.activeElement === el.ownerDocument.body) el.focus({ preventScroll: true });
      });
      watch.observe(el, { childList: true, subtree: true });
      return () => watch.disconnect();
    }, [open]);

    // What closes it, beside its own keys and a choice.
    useClientLayoutEffect(() => {
      if (!open) return;
      const el = panel.current!;
      const page = el.ownerDocument;
      const isOutside = (target: EventTarget | null) => target instanceof Node && !el.contains(target) && !trigger.current?.contains(target);
      const leave = (target: EventTarget | null) => {
        left.current = true;
        // In a dialog, or on nothing in the popover around the trigger. A press on the page, beside that popover too, leaves
        // the focus to the page.
        const button = trigger.current;
        nothing.current = onNothing(target, button) && !!(button!.closest("dialog") ?? button!.closest('[role="dialog"], [role="alertdialog"]')?.contains(target as Node));
        latest.current(false);
      };
      // A press that starts and ends on the same thing outside. A finger that scrolls ends in `pointercancel`.
      let pressed: EventTarget | null = null;
      const down = (event: PointerEvent) => void (pressed = event.target);
      const up = (event: PointerEvent) => {
        if (pressed === event.target && isOutside(event.target)) leave(event.target);
        pressed = null;
      };
      const focused = (event: FocusEvent) => {
        if (choosing.current || !isOutside(event.target)) return;
        // A press on nothing sends it to the dialog around both. The end of the press says whether that closes the menu.
        if (pressed && windowAround(event.target as Element, trigger.current)) return;
        leave(pressed);
      };
      // Heard before everything else, so that a Dialog or a Popover around it does not close as well.
      const key = (event: KeyboardEvent) => {
        pressed = null;
        if (event.key !== "Escape" || event.isComposing) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        left.current = false;
        // A press that was dragged away has left the menu open and the focus on the dialog around it: that is no new place.
        nothing.current = !!page.activeElement && windowAround(page.activeElement, trigger.current);
        once(event.key);
        latest.current(false);
      };
      page.addEventListener("pointerdown", down, true);
      page.addEventListener("pointerup", up, true);
      page.addEventListener("focusin", focused);
      window.addEventListener("keydown", key, true);
      return () => {
        page.removeEventListener("pointerdown", down, true);
        page.removeEventListener("pointerup", up, true);
        page.removeEventListener("focusin", focused);
        window.removeEventListener("keydown", key, true);
      };
    }, [open, trigger, choosing, left, nothing]);

    const keys = (event: React.KeyboardEvent<HTMLDivElement>) => {
      const el = event.currentTarget;
      onKeyDown?.(event);
      // Not from a dialog that an item holds: for React it is inside, and in the page it is not.
      if (event.defaultPrevented || !el.contains(event.target as Node)) return;
      if (event.key === "Tab") {
        // The browser goes on from the trigger, forward or back.
        left.current = true;
        trigger.current?.focus({ preventScroll: true });
        return change(false);
      }
      if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing) return;
      const all = itemsOf(el);
      const here = el.ownerDocument.activeElement ?? el;
      const at = all.indexOf(here as HTMLElement);
      // By their place in the page, because the item that has the focus may have become disabled.
      const next = all.findIndex((item) => here.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING);
      const before = all.filter((item) => here.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_PRECEDING).length;
      const search = typed.current;
      if (event.timeStamp - search.at > 1000) search.text = "";
      // The space key chooses, unless it is the space in the name that is being typed.
      const chooses = event.key === "Enter" || (event.key === " " && !(search.text && all.some((item) => wordsOf(item).startsWith(`${plain(search.text)} `))));
      const to = {
        ArrowDown: () => (next < 0 ? all.length - 1 : next),
        ArrowUp: () => (here === el ? all.length - 1 : Math.max(before - 1, 0)),
        Home: () => 0,
        PageUp: () => 0,
        End: () => all.length - 1,
        PageDown: () => all.length - 1,
      }[event.key];
      if (to) goTo(el, all[to()]);
      else if (chooses) {
        if (!event.repeat) {
          once(event.key);
          all[at]?.click();
        }
      } else if (event.key.length === 1) {
        if (event.repeat) return;
        search.at = event.timeStamp;
        search.text += event.key;
        // The same letter again goes on to the next item with it. More letters may still mean the item we are on.
        const same = [...search.text].every((letter) => letter === search.text[0]);
        const words = plain(same ? search.text[0]! : search.text);
        const from = Math.max(0, same ? at + 1 : at);
        goTo(el, [...all.slice(from), ...all.slice(0, from)].find((item) => wordsOf(item).startsWith(words)));
      } else return;
      event.preventDefault();
    };

    /** Has the pointer moved? The menu may come to lie under one that is at rest, or scroll there, and that lights nothing. */
    const moved = (event: React.PointerEvent) => {
      const now = `${event.clientX} ${event.clientY}`;
      const still = now === pointer.current || (!pointer.current && start.current && !event.movementX && !event.movementY);
      pointer.current = now;
      return !still && event.pointerType !== "touch";
    };

    return (
      <div
        ref={useBoth(panel, ref)}
        id={id}
        role="menu"
        tabIndex={-1}
        aria-labelledby={props["aria-label"] ? undefined : name}
        data-8gn1-dropdown-menu-content=""
        data-state={open ? "open" : "closed"}
        data-align={align}
        className={cn(MENU_PANEL_CLASS, TOP_LAYER_CLASS, MENU_MOTION_CLASS, "max-w-[min(--spacing(96),100vw)] max-h-[var(--room,100vh)] overflow-y-auto overscroll-contain", className)}
        {...{ popover: "manual" }}
        {...props}
        onKeyDown={keys}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          if (event.defaultPrevented || !moved(event)) return;
          byKeys(event.currentTarget, false);
          const item = (event.target as Element).closest<HTMLElement>(ITEM);
          (item ?? event.currentTarget).focus({ preventScroll: true });
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          if (!event.defaultPrevented && open && moved(event)) event.currentTarget.focus({ preventScroll: true });
        }}
        // A finger lights an item without a move.
        onPointerDown={(event) => {
          onPointerDown?.(event);
          byKeys(event.currentTarget, false);
        }}
      />
    );
  },
);
Panel.displayName = "DropdownMenuContent";

// `outline-hidden` and the transparent outlines below are seen only with forced colours, which take every background away:
// there a frame shows which item is lit, and how the switch stands.
const itemVariants = variants(
  "flex w-full cursor-default select-none items-center gap-2 corner-sm px-2 py-1.5 text-start text-small outline-none focus:outline-hidden keyed-ring max-sm:min-h-12 max-sm:text-title " +
    "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
  {
    variant: {
      default: "role-default data-[highlighted]:bg-hover",
      destructive: "text-danger data-[highlighted]:bg-danger-bg [--keyed-ring:var(--danger-text)]",
    },
  },
  { variant: "default" },
);

interface ItemOptions extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** It is shown, and cannot be chosen. */
  disabled?: boolean;
  /** The words that typing finds it by, when the item holds more than words. */
  textValue?: string;
  /** One short line under the words that says what the item does. A screen reader hears it after the name. */
  detail?: string;
}

/** As tall as one line of the item's words: what stands beside them stays beside them when a detail follows. */
const LINE = "flex h-lh shrink-0 items-center";

const isWords = (part: React.ReactNode) => typeof part === "string" || typeof part === "number";
/** An icon before the words: an element that holds no words of its own, with the words after it. */
const isIcon = (first: React.ReactNode, next: React.ReactNode) =>
  React.isValidElement<{ children?: React.ReactNode }>(first) &&
  next !== undefined &&
  (first.type === "svg" || first.type === "img" || (isWords(next) && !React.Children.toArray(first.props.children).some(isWords)));

/** An item with a detail: an icon if it has one, then the words with the detail under them, then what the item itself
 *  draws at its end. Without a detail the item is drawn as it always was, with nothing around what it holds. */
function useDetail(detail: string | undefined, describedBy: string | undefined) {
  const id = React.useId();
  const has = Boolean(detail);
  return {
    describedBy: has ? (describedBy ? `${describedBy} ${id}` : id) : describedBy,
    className: has ? "items-start" : undefined,
    draw(children: React.ReactNode): React.ReactNode {
      if (!has) return children;
      const parts = React.Children.toArray(children);
      const icon = isIcon(parts[0], parts[1]) ? parts[0] : null;
      return (
        <>
          {/* A tick that is not drawn now takes no room, and no gap. */}
          {icon ? <span className={cn(LINE, "empty:hidden")}>{icon}</span> : null}
          <span className="flex min-w-0 flex-1 flex-col wrap-anywhere [justify-content:inherit]">
            <span className="flex items-center gap-2 [justify-content:inherit] [&>.ms-auto]:shrink-0">{icon ? parts.slice(1) : children}</span>
            {/* Hidden from the name, and read as the description, which may point at what is hidden. */}
            <span id={id} aria-hidden {...{ [DETAIL]: "" }} className="text-caption role-subtle max-sm:text-body">
              {detail}
            </span>
          </span>
        </>
      );
    },
  };
}

/** What every kind of item is. `press` runs once for each press, by key, pointer or touch. */
function useItem({ disabled, textValue, onClick, onAuxClick, onFocus, onBlur, ...props }: ItemOptions, press: (item: HTMLElement) => void) {
  // Lit is what has the focus. As an attribute, so that a client can style by it.
  const [lit, setLit] = React.useState(false);
  return {
    // Without a tab index a press on it leaves the focus on the panel. One that becomes disabled while it has the focus
    // keeps its tab index, or the browser would take the focus away, and the keys with it.
    tabIndex: disabled && !lit ? undefined : -1,
    "aria-disabled": disabled || undefined,
    "data-disabled": disabled ? "" : undefined,
    "data-highlighted": lit && !disabled ? "" : undefined,
    "data-text": textValue,
    ...props,
    onFocus: (event: React.FocusEvent<HTMLDivElement>) => {
      onFocus?.(event);
      setLit(true);
    },
    onBlur: (event: React.FocusEvent<HTMLDivElement>) => {
      onBlur?.(event);
      setLit(false);
    },
    onClick: (event: React.MouseEvent<HTMLDivElement>) => {
      if (disabled) return event.preventDefault();
      onClick?.(event);
      if (!event.defaultPrevented) press(event.currentTarget);
    },
    // The middle button follows a link too.
    onAuxClick: (event: React.MouseEvent<HTMLDivElement>) => {
      if (disabled) return event.preventDefault();
      onAuxClick?.(event);
    },
  };
}

/** Tells the client, and closes the menu unless the client prevents it. */
function useChoose(part: string, onSelect?: (event: Event) => void) {
  const { change, choosing, left } = useMenu(part);
  return (item: HTMLElement) => {
    const event = new CustomEvent("menu.select", { cancelable: true });
    item.addEventListener(event.type, (heard) => onSelect?.(heard), { once: true });
    choosing.current = true;
    item.dispatchEvent(event);
    choosing.current = false;
    if (event.defaultPrevented) return;
    // The owner may have refused to close after a press outside. That press no longer counts.
    left.current = false;
    change(false);
  };
}

export interface DropdownMenuItemProps extends ItemOptions {
  /** The look. */
  variant?: "default" | "destructive";
  /** Called when it is chosen, by key, pointer or touch. Then the menu closes. Prevent the event to keep it open. */
  onSelect?: (event: Event) => void;
  /** Use the one child element as the item, such as a link. */
  asChild?: boolean;
}

export const DropdownMenuItem = React.forwardRef<HTMLDivElement, DropdownMenuItemProps>(({ variant = "default", onSelect, asChild, className, detail, children, ...props }, ref) => {
  const item = useItem(props, useChoose("DropdownMenuItem", onSelect));
  const Part = asChild ? Slot : "div";
  // With `asChild` the item is the child, so the detail goes into it.
  const own = asChild && React.isValidElement<React.HTMLAttributes<HTMLElement>>(children) ? children : null;
  const extra = useDetail(detail, own?.props["aria-describedby"] ?? props["aria-describedby"]);
  return (
    <Part ref={ref as React.Ref<never>} role="menuitem" data-8gn1-dropdown-menu-item="" className={cn(itemVariants({ variant }), extra.className, className)} {...item} aria-describedby={extra.describedBy}>
      {own && detail ? React.cloneElement(own, { "aria-describedby": extra.describedBy }, extra.draw(own.props.children)) : extra.draw(children)}
    </Part>
  );
});
DropdownMenuItem.displayName = "DropdownMenuItem";

/** The label a group is named by: one inside it, or the one right before it. */
const LABEL = "[data-8gn1-dropdown-menu-label]";
function useNamed(ref: React.ForwardedRef<HTMLDivElement>) {
  const own = React.useRef<HTMLDivElement | null>(null);
  const [name, setName] = React.useState<string>();
  useClientLayoutEffect(() => {
    const before = own.current!.previousElementSibling;
    setName((own.current!.querySelector(LABEL) ?? (before?.matches(LABEL) ? before : null))?.id || undefined);
  });
  return { ref: useBoth(own, ref), "aria-labelledby": name };
}

export const DropdownMenuGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>((props, ref) => (
  <div role="group" data-8gn1-dropdown-menu-group="" {...useNamed(ref)} {...props} />
));
DropdownMenuGroup.displayName = "DropdownMenuGroup";

const RadioContext = React.createContext<{ value?: string; onValueChange?: (value: string) => void }>({});
const CheckedContext = React.createContext(false);

export interface DropdownMenuRadioGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The value of the item that is chosen now. */
  value?: string;
  /** Called with the value of the item a person chooses. */
  onValueChange?: (value: string) => void;
}

export const DropdownMenuRadioGroup = React.forwardRef<HTMLDivElement, DropdownMenuRadioGroupProps>(({ value, onValueChange, ...props }, ref) => (
  <RadioContext.Provider value={{ value, onValueChange }}>
    <div role="group" data-8gn1-dropdown-menu-radio-group="" {...useNamed(ref)} {...props} />
  </RadioContext.Provider>
));
DropdownMenuRadioGroup.displayName = "DropdownMenuRadioGroup";

export interface DropdownMenuRadioItemProps extends ItemOptions {
  /** What the group's value becomes when this one is chosen. */
  value: string;
  /** Called when it is chosen, before the group's `onValueChange`. Prevent the event to keep the menu open. */
  onSelect?: (event: Event) => void;
}

/** One of several, in a DropdownMenuRadioGroup. Put a DropdownMenuItemIndicator in it for the tick. */
export const DropdownMenuRadioItem = React.forwardRef<HTMLDivElement, DropdownMenuRadioItemProps>(({ value, onSelect, className, detail, children, ...props }, ref) => {
  const extra = useDetail(detail, props["aria-describedby"]);
  const group = React.useContext(RadioContext);
  const checked = group.value === value;
  const choose = useChoose("DropdownMenuRadioItem", (event) => {
    onSelect?.(event);
    group.onValueChange?.(value);
  });
  return (
    <CheckedContext.Provider value={checked}>
      <div
        ref={ref}
        role="menuitemradio"
        aria-checked={checked}
        data-8gn1-dropdown-menu-radio-item=""
        data-state={checked ? "checked" : "unchecked"}
        className={cn(itemVariants(), extra.className, className)}
        {...useItem(props, choose)}
        aria-describedby={extra.describedBy}
      >
        {extra.draw(children)}
      </div>
    </CheckedContext.Provider>
  );
});
DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";

/** A drawing in the tick has the size a `Button` gives one, unless it has a size already: without any it is 0 by 0. The
 *  weakest rule there is (`:where`), so a size that the caller gives from around it, `[&_svg]:size-3`, still wins. One in a
 *  box of the caller's fills that box. */
const DRAWING = "[&_svg]:shrink-0 [&>:where(svg:not([width],[height],[class*=size-],[class*=w-],[class*=h-]))]:size-4";

/** Shows what is in it only in the radio item that is chosen. */
export const DropdownMenuItemIndicator = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>((props, ref) =>
  React.useContext(CheckedContext) ? <span ref={ref} data-8gn1-dropdown-menu-item-indicator="" data-state="checked" {...props} className={cn(DRAWING, props.className)} /> : null,
);
DropdownMenuItemIndicator.displayName = "DropdownMenuItemIndicator";

export interface DropdownMenuSwitchItemProps extends ItemOptions {
  /** Whether the switch is on. Controlled: there is no internal state. */
  checked: boolean;
  /** Called with the NEXT value. The menu stays open. */
  onCheckedChange: (next: boolean) => void;
}

/** A setting that is on or off, with a switch at its far end. Its role is a checkbox's: in a menu a screen reader does not
 *  expect a switch. The two spans are the look of `Switch`, which is a button and cannot stand inside an item. */
export const DropdownMenuSwitchItem = React.forwardRef<HTMLDivElement, DropdownMenuSwitchItemProps>(({ checked, onCheckedChange, className, children, detail, ...props }, ref) => {
  useMenu("DropdownMenuSwitchItem");
  const extra = useDetail(detail, props["aria-describedby"]);
  const lever = (
    <span aria-hidden className={cn("relative ms-2 h-4 w-7 shrink-0 rounded-full outline outline-transparent transition-colors duration-[var(--duration-move)]", checked ? "bg-primary" : "bg-control-off")}>
      <span className={cn("absolute left-0.5 top-0.5 size-3 rounded-full bg-white outline outline-transparent transition-transform duration-[var(--duration-move)]", checked ? "translate-x-3" : "translate-x-0")} />
    </span>
  );
  return (
    <div
      ref={ref}
      role="menuitemcheckbox"
      aria-checked={checked}
      data-8gn1-dropdown-menu-switch-item=""
      data-state={checked ? "checked" : "unchecked"}
      className={cn(itemVariants(), extra.className, className)}
      {...useItem(props, () => onCheckedChange(!checked))}
      aria-describedby={extra.describedBy}
    >
      {detail ? extra.draw(children) : <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>}
      {detail ? <span className={LINE}>{lever}</span> : lever}
    </div>
  );
});
DropdownMenuSwitchItem.displayName = "DropdownMenuSwitchItem";

/** A small heading. A group is named by the one inside it, or right before it. */
export const DropdownMenuLabel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} id={React.useId()} data-8gn1-dropdown-menu-label="" className={cn("px-2 pb-1 pt-2 text-label", className)} {...props} />
));
DropdownMenuLabel.displayName = "DropdownMenuLabel";

export const DropdownMenuSeparator = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => (
  <div ref={ref} role="separator" data-8gn1-dropdown-menu-separator="" className={cn("my-1 h-px bg-border", className)} {...props} />
));
DropdownMenuSeparator.displayName = "DropdownMenuSeparator";
