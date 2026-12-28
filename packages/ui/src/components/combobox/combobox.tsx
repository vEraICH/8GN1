"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";
import { MENU_MOTION_CLASS, PANEL_CLASS, TOP_LAYER_CLASS } from "../../lib/panel";
import { keepPlaced } from "../../lib/place";
import { layIn, native, newHolder, shown, useBoth } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { finds, plain } from "../../lib/words";
import { Input, type InputProps } from "../input/input";
import { Spinner } from "../spinner/spinner";

/* A field to type in, to find a choice in a list that is too long to scan. The field is `Input`. The focus never leaves
   it: the keys move a mark through the list, and a press in the list does not take the focus away.

   The panel stands on the browser's own popover, as lib/hover-panel.tsx does: `popover="manual"`, opened by our own call
   and never by an attribute (see popover.tsx).

   The items are there from the start, in a holder that is not in the page. So the field knows the words of its chosen
   item, whatever the client has built around it, and a closed list costs the page nothing. */

/** What an item says about itself. The list is read from the page, so it has the order a person sees. */
interface Choice {
  id: string;
  value: string;
  words: string;
  disabled: boolean;
  group: string | null;
}

interface Shared {
  id: string;
  open: boolean;
  value: string | null;
  disabled: boolean;
  required: boolean;
  name?: string;
  /** What the field shows. */
  text: string;
  active: string | null;
  /** Which items to show. Before the list has been read, all. */
  visible: Set<string> | null;
  count: number;
  loading: boolean;
  focused: boolean;
  /** The active item was reached with the pointer, so the list must not scroll. */
  pointed: React.RefObject<boolean>;
  input: React.RefObject<HTMLInputElement | null>;
  /** Under the list: the words when nothing matches, and those while a search runs. */
  notes: HTMLElement | null;
  setNotes: (el: HTMLElement | null) => void;
  setLoading: (is: boolean) => void;
  setFocused: (is: boolean) => void;
  known: WeakMap<Element, Choice>;
  /** An item has changed: the list is read again. */
  touch: () => void;
  read: (items: Element[]) => void;
  type: (text: string) => void;
  show: (at?: "first" | "last") => void;
  move: (to: "next" | "previous" | "first" | "last") => void;
  point: (id: string) => void;
  choose: (id: string) => void;
  cancel: () => void;
  leave: () => void;
  reset: () => void;
}

/** The key belongs to the keyboard and not to us: a word is being put together (Japanese, Chinese). Safari sends the key
 *  that ends the word a moment later, no longer as a part of it, and marks it with 229. */
const composing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;

const ComboboxContext = React.createContext<Shared | null>(null);
function useCombobox(part: string): Shared {
  const context = React.useContext(ComboboxContext);
  if (!context) throw new Error(`<${part}> must be inside <Combobox>.`);
  return context;
}

/** The words in what a client wrote, as far as they can be read without drawing it. */
function wordsOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  return React.isValidElement<{ children?: React.ReactNode }>(node) ? wordsOf(node.props.children) : "";
}
/** The chosen item's words before there is a page to read them from, so that a server draws the field with its words. */
function wordsFor(value: string, node: React.ReactNode): string | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const words = wordsFor(value, child);
      if (words !== undefined) return words;
    }
    return undefined;
  }
  if (!React.isValidElement<Partial<ComboboxItemProps>>(node)) return undefined;
  if (node.type !== ComboboxItem) return wordsFor(value, node.props.children);
  return node.props.value === value ? (node.props.textValue ?? wordsOf(node.props.children)).trim() : undefined;
}

export interface ComboboxProps {
  children?: React.ReactNode;
  /** The chosen item's value, or `null` for none, when you keep the state yourself. Use it with `onValueChange`. */
  value?: string | null;
  /** What is chosen at first, when `Combobox` keeps the state. */
  defaultValue?: string | null;
  /** Called with the new value when a person chooses, or with `null` when they empty the field. */
  onValueChange?: (value: string | null) => void;
  /** Whether the panel is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Whether it is open at first, when `Combobox` keeps the state. */
  defaultOpen?: boolean;
  /** Called when a person opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** The text a person is typing, when you keep it yourself. Empty when nobody is typing. */
  inputValue?: string;
  /** Called with the typed text as it changes, and with an empty text when the typing has ended. For a search on a server. */
  onInputValueChange?: (text: string) => void;
  /** `false` switches the built-in finding off: every item you give is shown. */
  filter?: boolean;
  /** Its name in a form. The form gets the chosen value, or nothing. */
  name?: string;
  disabled?: boolean;
  /** Something must be chosen. A person cannot empty the field, and the form is not sent without a choice. */
  required?: boolean;
}

export function Combobox(props: ComboboxProps) {
  const { children, defaultValue = null, defaultOpen = false, filter = true, name, disabled = false, required = false } = props;
  const id = React.useId();
  const input = React.useRef<HTMLInputElement | null>(null);
  const pointed = React.useRef(false);
  const [known] = React.useState(() => new WeakMap<Element, Choice>());
  const [ownValue, setOwnValue] = React.useState(defaultValue);
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const [ownTyped, setOwnTyped] = React.useState("");
  const [typing, setTyping] = React.useState(false);
  const [choices, setChoices] = React.useState<Choice[] | null>(null);
  const [wanted, setWanted] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<HTMLElement | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [, touch] = React.useReducer((n: number) => n + 1, 0);

  const value = props.value === undefined ? ownValue : props.value;
  const open = !disabled && (props.open ?? ownOpen);
  const typed = props.inputValue ?? ownTyped;

  // The words of every item that was ever in the list, by its value. A search on a server may take the chosen item out of
  // the list, and the client may go back to one from before: its words stay.
  const [kept] = React.useState(() => new Map<string, string>());
  const words = value === null ? "" : (kept.get(value) ?? (choices ? "" : (wordsFor(value, children) ?? "")));

  // What the list is narrowed by. It stays as it is while the panel closes, or the whole list would flash up.
  const [query, setQuery] = React.useState(typed);
  if (open && query !== typed) setQuery(typed);
  const seen = React.useMemo(() => choices?.filter((choice) => !filter || finds(query, choice.words)), [choices, filter, query]);
  const visible = React.useMemo(() => seen && new Set(seen.flatMap(({ id, group }) => (group ? [id, group] : [id]))), [seen]);
  const reachable = (seen ?? []).filter((choice) => !choice.disabled);
  // Whoever types and presses Enter gets the first one that matches. Not while a search runs: the list is the old one.
  const active = open ? (reachable.find((choice) => choice.id === wanted) ?? (query.trim() && !loading ? reachable[0] : undefined)) : undefined;

  const change = (next: boolean) => {
    if (next === open || disabled) return;
    if (props.open === undefined) setOwnOpen(next);
    props.onOpenChange?.(next);
  };
  const pick = (next: string | null) => {
    if (next === value) return;
    if (props.value === undefined) setOwnValue(next);
    props.onValueChange?.(next);
  };
  const setTyped = (next: string) => {
    if (next === typed) return;
    if (props.inputValue === undefined) setOwnTyped(next);
    props.onInputValueChange?.(next);
  };
  /** The item that a whole text names. Two with the same words are told apart only in the list. */
  const named = (text: string) => {
    const all = (choices ?? []).filter((choice) => !choice.disabled && plain(choice.words) === plain(text));
    return all.length === 1 ? all[0] : undefined;
  };
  /** The choice stays when the text is already its own. */
  const take = (text: string) => {
    const choice = plain(text) === plain(words) ? undefined : named(text);
    if (choice) pick(choice.value);
  };
  const cancel = () => {
    setTyping(false);
    setTyped("");
    change(false);
  };
  const point = (to: string | null | undefined, byPointer = false) => {
    pointed.current = byPointer;
    setWanted(to ?? null);
  };

  const shared: Shared = {
    id, open, value, disabled, required, name, count: seen?.length ?? 0, loading, focused, pointed, input, notes, setNotes, setLoading, setFocused, known, touch, cancel,
    text: typing || typed !== "" ? typed : words,
    active: active?.id ?? null,
    visible: visible ?? null,
    read(items) {
      const now = items.flatMap((item) => known.get(item) ?? []);
      const keys = ["id", "value", "words", "disabled", "group"] as const;
      const same = choices?.length === now.length && now.every((choice, i) => keys.every((key) => choice[key] === choices[i]![key]));
      if (same) return;
      for (const choice of now) kept.set(choice.value, choice.words);
      setChoices(now);
    },
    type(text) {
      // Without the focus it is not a person who types: the browser fills the field in, from an address it knows. Words that
      // no item has must not stay there. Asked of the root, because inside a shadow root the page names only its host.
      if ((input.current?.getRootNode() as Document | ShadowRoot).activeElement !== input.current) return take(text);
      setTyping(true);
      setTyped(text);
      point(null);
      change(true);
    },
    show(at) {
      const all = (choices ?? []).filter((choice) => !choice.disabled);
      point((all.find((choice) => choice.value === value) ?? (at && all.at(at === "first" ? 0 : -1)))?.id);
      change(true);
    },
    move(to) {
      const at = reachable.findIndex((choice) => choice === active);
      const end = reachable.length - 1;
      const next = to === "first" ? 0 : to === "last" ? end : to === "next" ? Math.min(at + 1, end) : at < 0 ? end : Math.max(at - 1, 0);
      point(reachable[next]?.id);
    },
    point: (to) => point(to, true),
    choose(which) {
      const choice = reachable.find((one) => one.id === which);
      if (!choice) return;
      pick(choice.value);
      cancel();
    },
    leave() {
      if (typing) {
        if (typed.trim()) take(typed);
        else if (!required) pick(null);
      }
      cancel();
    },
    reset() {
      setTyping(false);
      setTyped("");
      setOwnValue(defaultValue);
    },
  };
  return <ComboboxContext.Provider value={shared}>{children}</ComboboxContext.Provider>;
}

export interface ComboboxInputProps extends Omit<InputProps, "size" | "type" | "value" | "defaultValue" | "name" | "disabled" | "required"> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

export const ComboboxInput = React.forwardRef<HTMLInputElement, ComboboxInputProps>(({ size = "md", onChange, onClick, onFocus, onBlur, onKeyDown, ...props }, ref) => {
  const box = useCombobox("ComboboxInput");
  const latest = React.useRef(box);
  useClientLayoutEffect(() => {
    latest.current = box;
  });
  React.useEffect(() => {
    const form = latest.current.input.current?.form;
    const reset = () => latest.current.reset();
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);

  const keys: Record<string, () => void> = {
    ArrowDown: () => (box.open ? box.move("next") : box.show("first")),
    ArrowUp: () => (box.open ? box.move("previous") : box.show("last")),
    ...(box.open && {
      Home: () => box.move("first"),
      End: () => box.move("last"),
      // With nothing to choose it closes an emptied field, and leaves words that match nothing for the person to change.
      Enter: () => (box.active ? box.choose(box.active) : !box.text.trim() && box.leave()),
    }),
  };
  return (
    <>
      {/* First, because a row spaces everything but its last one. */}
      {box.name && box.value !== null && !box.disabled ? <input type="hidden" name={box.name} value={box.value} form={props.form} /> : null}
      <Input
        ref={useBoth(box.input, ref)}
        type="text"
        size={size}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={box.open}
        aria-controls={box.open ? box.id : undefined}
        aria-activedescendant={box.active ?? undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        data-8gn1-input={undefined}
        data-8gn1-combobox-input=""
        {...props}
        disabled={box.disabled}
        required={box.required}
        value={box.text}
        onChange={(event) => {
          onChange?.(event);
          box.type(event.target.value);
        }}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || box.open || props.readOnly) return;
          box.show();
          // The next letter begins a new search, and does not go on with the chosen words.
          const field = event.currentTarget;
          if (field.selectionStart === field.selectionEnd) field.select();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          box.setFocused(true);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          // The person has gone to another window, and the field still has the focus here.
          if (event.target.ownerDocument.activeElement === event.target) return;
          box.setFocused(false);
          box.leave();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || composing(event.nativeEvent) || props.readOnly) return;
          if (event.ctrlKey || event.metaKey || event.shiftKey) return;
          const act = event.altKey ? { ArrowDown: keys.ArrowDown, ArrowUp: () => box.open && box.leave() }[event.key] : keys[event.key];
          if (!act) return;
          event.preventDefault();
          act();
        }}
      />
    </>
  );
});
ComboboxInput.displayName = "ComboboxInput";

export interface ComboboxContentProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The side of the field it opens on. It takes the other side when this one has too little room. */
  side?: "top" | "right" | "bottom" | "left";
  /** Which edge of the field it lines up with. It slides along it to stay on the screen. */
  align?: "start" | "center" | "end";
  /** What a screen reader says when the number of matches changes. In English when you leave it out: "3 matches". */
  countLabel?: (count: number) => string;
}

export const ComboboxContent = React.forwardRef<HTMLDivElement, ComboboxContentProps>((props, ref) => {
  const box = useCombobox("ComboboxContent");
  const latest = React.useRef(box);
  useClientLayoutEffect(() => {
    latest.current = box;
  });
  // Escape closes only this one. A dialog or a panel around it stays. It listens from the start, and so before a panel
  // around it, which may listen in the same place.
  useClientLayoutEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || composing(event) || !latest.current.open) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      latest.current.cancel();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);
  const [holder, setHolder] = React.useState<HTMLElement | null>(null);
  useClientLayoutEffect(() => {
    const el = newHolder();
    setHolder(el);
    return () => el.remove();
  }, []);
  return holder ? createPortal(<Panel {...props} ref={ref} holder={holder} />, holder) : null;
});
ComboboxContent.displayName = "ComboboxContent";

const matches = (count: number) => (count === 1 ? "1 match" : `${count} matches`);

const Panel = React.forwardRef<HTMLDivElement, ComboboxContentProps & { holder: HTMLElement }>(
  ({ holder, side = "bottom", align = "start", countLabel = matches, className, children, onMouseDown, ...props }, ref) => {
    const box = useCombobox("ComboboxContent");
    const { open, input, active, count, loading, focused, notes, pointed } = box;
    const panel = React.useRef<HTMLDivElement | null>(null);
    const list = React.useRef<HTMLDivElement | null>(null);
    const [there, setThere] = React.useState(open);
    if (open && !there) setThere(true);
    const latest = React.useRef(box);

    useClientLayoutEffect(() => {
      latest.current = box;
      box.read([...list.current!.querySelectorAll('[role="option"]')]);
    });

    // In the page from the moment the field has the focus, so that a screen reader knows the place where the count is
    // said, and until the closing movement has ended.
    const inPage = open || there || focused;
    useClientLayoutEffect(() => {
      if (!inPage) return;
      layIn(holder, input.current, true);
      return () => holder.remove();
    }, [inPage, holder, input]);

    useClientLayoutEffect(() => {
      const el = panel.current!;
      if (!open) {
        if (shown(el)) el.hidePopover();
        const moving = native() ? el.getAnimations().map((movement) => movement.finished) : [];
        if (!moving.length) return setThere(false);
        let still = true;
        void Promise.allSettled(moving).then(() => still && setThere(false));
        return () => {
          still = false;
        };
      }
      const field = input.current;
      const name = field?.getAttribute("aria-label") ?? field?.labels?.[0]?.textContent;
      if (name) list.current!.setAttribute("aria-label", name);
      if (!native()) {
        // The plain way: an ordinary box above the page. It does not move, because its place is measured.
        el.removeAttribute("popover");
        el.style.animation = "none";
      } else if (!shown(el)) el.showPopover();
      delete el.dataset.side;
      return field ? keepPlaced(el, field, { side, align, gap: 4, clear: true }) : undefined;
    }, [open, side, align, input]);

    // The active item is in sight, and with the first one its heading.
    useClientLayoutEffect(() => {
      const el = panel.current!;
      const item = active && el.ownerDocument.getElementById(active);
      if (!item || pointed.current) return;
      // Measured in the layout and not on the screen: the opening movement draws the panel smaller than it is.
      const edge = Number.parseFloat(getComputedStyle(el).paddingTop) || 0;
      const top = item.offsetTop - (item.offsetParent === el ? 0 : el.offsetTop);
      const bottom = top + item.offsetHeight + edge;
      if (el.querySelector('[role="option"]:not([hidden])') === item) el.scrollTop = 0;
      else if (top - edge < el.scrollTop) el.scrollTop = top - edge;
      else if (bottom > el.scrollTop + el.clientHeight) el.scrollTop = bottom - el.clientHeight;
    }, [active, open, pointed]);

    // What closes it, beside the field's own keys and losing the focus.
    useClientLayoutEffect(() => {
      if (!open) return;
      const el = panel.current!;
      const page = el.ownerDocument;
      const isOutside = (target: EventTarget | null) =>
        target instanceof Node && ![el, input.current, ...(input.current?.labels ?? [])].some((ours) => ours?.contains(target));
      // A press that starts and ends on the same thing outside. A finger that scrolls ends in `pointercancel`.
      let pressed: EventTarget | null = null;
      const down = (event: PointerEvent) => void (pressed = event.target);
      const up = (event: PointerEvent) => {
        if (pressed === event.target && isOutside(event.target)) latest.current.leave();
      };
      page.addEventListener("pointerdown", down, true);
      page.addEventListener("pointerup", up, true);
      return () => {
        page.removeEventListener("pointerdown", down, true);
        page.removeEventListener("pointerup", up, true);
      };
    }, [open, input]);

    // Said after a short rest, so that it does not cut off every letter that is typed.
    const [said, setSaid] = React.useState("");
    const say = React.useRef(countLabel);
    useClientLayoutEffect(() => {
      say.current = countLabel;
    });
    React.useEffect(() => {
      const timer = setTimeout(() => setSaid(!open ? "" : loading || !count ? (notes?.textContent ?? "") : say.current(count)), open ? 500 : 0);
      return () => clearTimeout(timer);
    }, [open, count, loading, notes]);

    return (
      <>
        <div
          ref={useBoth(panel, ref)}
          data-8gn1-combobox-content=""
          data-state={open ? "open" : "closed"}
          data-align={align}
          className={cn(
            PANEL_CLASS,
            TOP_LAYER_CLASS,
            MENU_MOTION_CLASS,
            "min-w-[max(--spacing(48),var(--beside,0px))] max-w-[min(--spacing(96),100vw)] max-h-[min(--spacing(72),var(--room,100vh))] overflow-y-auto overscroll-contain",
            className,
          )}
          {...{ popover: "manual" }}
          {...props}
          onMouseDown={(event) => {
            onMouseDown?.(event);
            // The focus stays in the field, and the keyboard of a phone stays up.
            event.preventDefault();
          }}
        >
          <div ref={list} id={box.id} role="listbox" aria-busy={loading || undefined} hidden={!count}>
            {children}
          </div>
          <div ref={box.setNotes} />
        </div>
        <span role="status" className="fixed size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]">
          {said}
        </span>
      </>
    );
  },
);
Panel.displayName = "ComboboxContent";

const GroupContext = React.createContext<string | null>(null);

export interface ComboboxGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The heading over its items. */
  label: React.ReactNode;
}

export const ComboboxGroup = React.forwardRef<HTMLDivElement, ComboboxGroupProps>(({ label, children, ...props }, ref) => {
  const { visible } = useCombobox("ComboboxGroup");
  const id = React.useId();
  return (
    <div ref={ref} role="group" aria-labelledby={`${id}-label`} data-8gn1-combobox-group="" hidden={visible !== null && !visible.has(id)} {...props}>
      <div id={`${id}-label`} role="presentation" className="px-2 pb-1 pt-2 text-label">
        {label}
      </div>
      <GroupContext.Provider value={id}>{children}</GroupContext.Provider>
    </div>
  );
});
ComboboxGroup.displayName = "ComboboxGroup";

export interface ComboboxItemProps extends React.HTMLAttributes<HTMLDivElement> {
  /** What the Combobox's value becomes when this one is chosen. */
  value: string;
  /** It is shown, and cannot be chosen. */
  disabled?: boolean;
  /** The words that are searched and shown in the field, when the item holds more than words. */
  textValue?: string;
}

export const ComboboxItem = React.forwardRef<HTMLDivElement, ComboboxItemProps>(
  ({ value, disabled = false, textValue, className, children, onClick, onPointerMove, ...props }, ref) => {
    const box = useCombobox("ComboboxItem");
    const { known, touch } = box;
    const group = React.useContext(GroupContext);
    const id = React.useId();
    const own = React.useRef<HTMLDivElement | null>(null);
    const last = React.useRef("");
    useClientLayoutEffect(() => {
      known.set(own.current!, { id, value, disabled, group, words: (textValue ?? own.current!.textContent ?? "").trim() });
      touch();
      return touch;
    }, [id, value, disabled, group, textValue, children, known, touch]);
    const chosen = value === box.value;
    return (
      <div
        ref={useBoth(own, ref)}
        id={id}
        role="option"
        aria-selected={chosen}
        aria-disabled={disabled || undefined}
        data-8gn1-combobox-item=""
        data-state={chosen ? "checked" : "unchecked"}
        data-highlighted={id === box.active ? "" : undefined}
        hidden={box.visible !== null && !box.visible.has(id)}
        className={cn(
          "flex cursor-default select-none items-center gap-2 corner-sm px-2 py-1.5 text-small role-default max-sm:min-h-12 max-sm:text-title",
          "data-[highlighted]:bg-hover aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
          className,
        )}
        {...props}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) box.choose(id);
        }}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          // A list that scrolls under a pointer at rest marks nothing.
          const at = `${event.clientX} ${event.clientY}`;
          if (event.pointerType === "touch" || at === last.current || disabled) return;
          last.current = at;
          if (id !== box.active) box.point(id);
        }}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("size-4 shrink-0", !chosen && "invisible")}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
    );
  },
);
ComboboxItem.displayName = "ComboboxItem";

const NOTE = "flex items-center gap-2 px-2 py-1.5 text-small role-subtle max-sm:min-h-12 max-sm:text-title";

export const ComboboxEmpty = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, ...props }, ref) => {
  const { notes, count, loading, visible } = useCombobox("ComboboxEmpty");
  if (!notes || !visible || count || loading) return null;
  return createPortal(<div ref={ref} data-8gn1-combobox-empty="" className={cn(NOTE, className)} {...props} />, notes);
});
ComboboxEmpty.displayName = "ComboboxEmpty";

export const ComboboxLoading = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(({ className, children, ...props }, ref) => {
  const { notes, setLoading } = useCombobox("ComboboxLoading");
  useClientLayoutEffect(() => {
    setLoading(true);
    return () => setLoading(false);
  }, [setLoading]);
  if (!notes) return null;
  return createPortal(
    <div ref={ref} data-8gn1-combobox-loading="" className={cn(NOTE, className)} {...props}>
      {/* The words say it. */}
      <Spinner role={undefined} aria-label={undefined} aria-hidden />
      {children}
    </div>,
    notes,
  );
});
ComboboxLoading.displayName = "ComboboxLoading";
