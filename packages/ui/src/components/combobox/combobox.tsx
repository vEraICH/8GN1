"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";
import { Late } from "../../lib/late";
import { MENU_MOTION_CLASS, PANEL_CLASS, TOP_LAYER_CLASS } from "../../lib/panel";
import { keepPlaced } from "../../lib/place";
import { layIn, native, newHolder, shown, useBoth, useHolds, whenShown } from "../../lib/top-layer";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { finds, plain } from "../../lib/words";
import { Badge } from "../badge/badge";
import { useDescribedBy } from "../input/described-by";
import { Input, type InputProps } from "../input/input";
import { Spinner } from "../spinner/spinner";

/* A field to type in, to find a choice in a list that is too long to scan. The field is `Input`. The focus never leaves
   it: the keys move a mark through the list, and a press in the list does not take the focus away.

   The panel stands on the browser's own popover, as lib/hover-panel.tsx does: `popover="manual"`, opened by our own call
   and never by an attribute (see popover.tsx).

   The items are there from the start, in a holder that is not in the page. So the field knows the words of its chosen
   item, whatever the client has built around it, and a closed list costs the page nothing.

   With `multiple` the field is a frame around the chosen ones and the place to type. */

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
  multiple: boolean;
  /** The chosen ones, in the order they were chosen. Without `multiple` at most one. */
  values: string[];
  /** Their words, for those that are known. */
  wordsBy: (value: string) => string | undefined;
  /** The list has been read. What is not known now is not in it. */
  ready: boolean;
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
  /** The keys were used last to place the active item, and no pointer since. */
  keyed: boolean;
  unkey: () => void;
  input: React.RefObject<HTMLInputElement | null>;
  /** What the panel stands beside: the field, or with `multiple` the frame. */
  anchor: React.RefObject<HTMLElement | null>;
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
  remove: (value: string) => void;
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

export interface ComboboxProps<Multiple extends boolean = false> {
  children?: React.ReactNode;
  /** Several may be chosen. The value is then a list of strings. */
  multiple?: boolean & Multiple;
  /** The chosen item's value, or `null` for none, when you keep the state yourself. With `multiple`, a list. Use it with `onValueChange`. */
  value?: Multiple extends true ? string[] : string | null;
  /** What is chosen at first, when `Combobox` keeps the state. */
  defaultValue?: Multiple extends true ? string[] : string | null;
  /** Called with the new value when a person chooses, or with `null` when they empty the field. With `multiple`, with the new list. */
  onValueChange?: (value: Multiple extends true ? string[] : string | null) => void;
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
  /** Its name in a form. The form gets the chosen value, or nothing. With `multiple`, each chosen value under this name. */
  name?: string;
  disabled?: boolean;
  /** Something must be chosen: the form is not sent without a choice. Without `multiple`, a person cannot empty the field. */
  required?: boolean;
}

const listOf = (value: string | string[] | null | undefined) => (Array.isArray(value) ? value : value == null ? [] : [value]);

export function Combobox<Multiple extends boolean = false>(props: ComboboxProps<Multiple>) {
  useHolds();
  const { children, multiple = false, defaultValue, defaultOpen = false, filter = true, name, disabled = false, required = false } = props;
  const id = React.useId();
  const input = React.useRef<HTMLInputElement | null>(null);
  const anchor = React.useRef<HTMLElement | null>(null);
  const pointed = React.useRef(false);
  const [known] = React.useState(() => new WeakMap<Element, Choice>());
  const [ownValues, setOwnValues] = React.useState(() => listOf(defaultValue));
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const [ownTyped, setOwnTyped] = React.useState("");
  const [typing, setTyping] = React.useState(false);
  const [choices, setChoices] = React.useState<Choice[] | null>(null);
  const [wanted, setWanted] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<HTMLElement | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  // The keys put the active item where it is: then it wears the ring (`keyed-ring`).
  const [keyed, setKeyed] = React.useState(false);
  const [, touch] = React.useReducer((n: number) => n + 1, 0);

  const values = props.value === undefined ? ownValues : listOf(props.value);
  const open = !disabled && (props.open ?? ownOpen);
  const typed = props.inputValue ?? ownTyped;

  // The words of every item that was ever in the list, by its value. A search on a server may take a chosen item out of
  // the list, and the client may go back to one from before: its words stay.
  const [kept] = React.useState(() => new Map<string, string>());
  const wordsBy = (value: string) => kept.get(value) ?? (choices ? undefined : wordsFor(value, children));

  // What the list is narrowed by. It stays as it is while the panel closes, or the whole list would flash up.
  const [query, setQuery] = React.useState(typed);
  if (open && query !== typed) setQuery(typed);
  const seen = React.useMemo(() => choices?.filter((choice) => !filter || finds(query, choice.words)), [choices, filter, query]);
  const visible = React.useMemo(() => seen && new Set(seen.flatMap(({ id, group }) => (group ? [id, group] : [id]))), [seen]);
  const reachable = (seen ?? []).filter((choice) => !choice.disabled);
  // Whoever types and presses Enter gets the first one that matches, or the chosen one when it has the same words: of two
  // with one name it stays the same one. Only then: with "Romania" chosen, "oman" is Oman. Not while a search runs: the
  // list is the old one. With several, Enter on a chosen one takes it away, so there it is the first.
  const namesake = (choice: Choice) => values.includes(choice.value) && plain(choice.words) === plain(reachable[0]!.words);
  const first = (multiple ? undefined : reachable.find(namesake)) ?? reachable[0];
  const active = open ? (reachable.find((choice) => choice.id === wanted) ?? (query.trim() && !loading ? first : undefined)) : undefined;

  // Switched off while it is open it closes, or it would open by itself when it is switched on again.
  const wasOff = React.useRef(disabled);
  useClientLayoutEffect(() => {
    const was = wasOff.current;
    wasOff.current = disabled;
    if (!disabled || was || !(props.open ?? ownOpen)) return;
    if (props.open === undefined) setOwnOpen(false);
    props.onOpenChange?.(false);
  });

  // Asked when something is pressed: a `<fieldset disabled>` around it switches the field off and tells nobody.
  const off = () => disabled || !!input.current?.matches(":disabled");
  const change = (next: boolean) => {
    if (next === open || (next && off())) return;
    if (props.open === undefined) setOwnOpen(next);
    props.onOpenChange?.(next);
  };
  const pick = (next: string[]) => {
    if (next.length === values.length && next.every((value, i) => value === values[i])) return;
    if (props.value === undefined) setOwnValues(next);
    props.onValueChange?.((multiple ? next : (next[0] ?? null)) as Multiple extends true ? string[] : string | null);
  };
  const take = (value: string) => pick(!multiple ? [value] : values.includes(value) ? values : [...values, value]);
  /** Takes the item that a whole text names. A choice stays when the text is already its own, and two items with the same
   *  words are told apart only in the list. */
  const takeNamed = (text: string) => {
    if (values.some((value) => plain(wordsBy(value) ?? "") === plain(text))) return;
    const all = (choices ?? []).filter((choice) => !choice.disabled && plain(choice.words) === plain(text));
    if (all.length === 1) take(all[0]!.value);
  };
  const setTyped = (next: string) => {
    if (next === typed) return;
    if (props.inputValue === undefined) setOwnTyped(next);
    props.onInputValueChange?.(next);
  };
  const cancel = () => {
    setTyping(false);
    setTyped("");
    setKeyed(false);
    change(false);
  };
  const point = (to: string | null | undefined, byPointer = false) => {
    pointed.current = byPointer;
    setKeyed(!byPointer);
    setWanted(to ?? null);
  };

  const shared: Shared = {
    id, open, multiple, values, wordsBy, ready: choices !== null, disabled, required, name, count: seen?.length ?? 0, loading, focused, pointed, keyed, unkey: () => setKeyed(false), input, anchor, notes, setNotes, setLoading, setFocused, known, touch, cancel,
    text: typing || typed !== "" || multiple || !values.length ? typed : (wordsBy(values[0]!) ?? ""),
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
      if ((input.current?.getRootNode() as Document | ShadowRoot).activeElement !== input.current) return takeNamed(text);
      setTyping(true);
      setTyped(text);
      point(null);
      change(true);
    },
    show(at) {
      const all = (choices ?? []).filter((choice) => !choice.disabled);
      point(((multiple ? undefined : all.find((choice) => values.includes(choice.value))) ?? (at && all.at(at === "first" ? 0 : -1)))?.id);
      // Without an edge it was opened by a press.
      if (!at) setKeyed(false);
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
      if (!multiple) {
        take(choice.value);
        return cancel();
      }
      if (values.includes(choice.value)) pick(values.filter((one) => one !== choice.value));
      else take(choice.value);
      // It stays open, with the whole list again and the same item active, for the next one.
      setTyping(false);
      setTyped("");
      setWanted(which);
    },
    remove: (value) => !off() && pick(values.filter((one) => one !== value)),
    leave() {
      if (typing) {
        if (typed.trim()) takeNamed(typed);
        else if (!required && !multiple) pick([]);
      }
      cancel();
    },
    reset() {
      setTyping(false);
      setTyped("");
      setOwnValues(listOf(defaultValue));
    },
  };
  return <ComboboxContext.Provider value={shared}>{children}</ComboboxContext.Provider>;
}

export interface ComboboxInputProps extends Omit<InputProps, "size" | "type" | "value" | "defaultValue" | "name" | "disabled" | "required"> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
  /** With `multiple`, the name of the button that removes a chosen item. In English when you leave it out: "Remove Germany". */
  removeLabel?: (words: string) => string;
  /** With `multiple`, what a screen reader says about the chosen ones. In English when you leave it out: "2 chosen", and after a removal "Germany removed, 1 chosen". */
  chosenLabel?: (count: number, removed?: string) => string;
}

/** The browser's own words for a required field left empty, in its own language. */
function missing(field: HTMLInputElement) {
  const empty = field.ownerDocument.createElement("input");
  empty.required = true;
  return empty.validationMessage || "Please fill out this field.";
}
const removes = (words: string) => `Remove ${words}`;
const chosen = (count: number, removed?: string) => `${removed ? `${removed} removed, ` : ""}${count} chosen`;

/* The frame is what `Input` is made of. The focus is on the place to type inside it, so the frame draws the ring.
   Each line of it is a control's height, less the two borders: so one line measures as every other field, and every line
   more adds the same. */
const FRAME =
  "group/field flex w-full cursor-text flex-wrap gap-x-1 border border-border-strong bg-surface px-2 corner-sm role-default has-[[aria-invalid=true]]:border-danger has-[[aria-invalid=true]]:forced-edge-2 forced-colors:has-[[aria-invalid=true]]:gap-y-[2px] has-[input:disabled]:forced-off " +
  "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[[aria-invalid=true]:focus-visible]:outline-danger-text has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50";
const REMOVE = "[role=button]";
const LINE = { xs: "control-xs -my-px", sm: "control-sm -my-px", md: "control-md -my-px", lg: "control-lg -my-px" };
/* A chip's line is at least that high: a word too long for the field breaks, and the line grows. The padding is what a
   chip of one line has above and below, so that one of two keeps the same way from the frame. */
const TALL = { xs: "min-h-5 py-0.5 -my-px", sm: "min-h-6 py-0.5 -my-px", md: "min-h-8 py-1.5 -my-px", lg: "min-h-10 py-2.5 -my-px" };
/* With forced colours an invalid frame has an edge of 2 pixels, so each line reaches a pixel further over it. Between
   two lines the frame puts that room back (`gap-y`), or it would be 2 pixels lower for each line more. */
const THICK = "forced-colors:group-has-[[aria-invalid=true]]/field:-my-[2px]";

export const ComboboxInput = React.forwardRef<HTMLInputElement, ComboboxInputProps>(({ size = "md", removeLabel = removes, chosenLabel = chosen, className, onChange, onClick, onFocus, onBlur, onKeyDown, ...props }, ref) => {
  const box = useCombobox("ComboboxInput");
  const latest = React.useRef(box);
  useClientLayoutEffect(() => {
    latest.current = box;
  });
  const frame = React.useRef<HTMLDivElement | null>(null);
  useClientLayoutEffect(() => {
    box.anchor.current = box.multiple ? frame.current : box.input.current;
  });
  // Half a word with nothing chosen is no choice. `required` alone would let the form go when the app sends it with the
  // focus still in the field, and without a value.
  const unfinished = box.required && !box.values.length && !!box.text;
  const held = React.useRef(""); // the message we put on the field
  useClientLayoutEffect(() => {
    const el = box.input.current!;
    if (!unfinished && !held.current) return;
    // The app's own message stays, also one that came after ours. A field that is switched off tells no message.
    const theirs = el.validity.customError && (!held.current || (el.willValidate && el.validationMessage !== held.current));
    held.current = unfinished && !theirs ? missing(el) : "";
    if (!theirs) el.setCustomValidity(held.current);
  });
  const entered = React.useRef(false); // the list has taken the press of Enter that may still be held down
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
  // Along the chosen ones: back from the start of the text, and Backspace takes the last one away.
  const back = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    if (!box.multiple || !box.values.length || event.altKey || field.selectionStart !== 0 || field.selectionEnd !== 0) return false;
    if (event.key === (getComputedStyle(field).direction === "rtl" ? "ArrowRight" : "ArrowLeft")) [...frame.current!.querySelectorAll<HTMLElement>(`[data-chip] ${REMOVE}`)].at(-1)?.focus();
    // A key that is held down to empty the text does not go on with the chosen ones.
    else if (event.key === "Backspace" && !box.text && !event.repeat) box.remove(box.values.at(-1)!);
    else return false;
    return true;
  };
  const shut = box.disabled || props.readOnly;
  const field = {
    type: "text",
    role: "combobox",
    "aria-autocomplete": "list",
    "aria-expanded": box.open,
    "aria-controls": box.open ? box.id : undefined,
    "aria-activedescendant": box.active ?? undefined,
    autoComplete: "off",
    autoCorrect: "off",
    spellCheck: false,
    "data-8gn1-combobox-input": "",
    ...props,
    // Nobody is told "invalid" at the first letter of a name. The message on the field would make a screen reader say it.
    "aria-invalid": props["aria-invalid"] ?? (unfinished ? false : undefined),
    disabled: box.disabled,
    required: box.required,
    value: box.text,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(event);
      box.type(event.target.value);
    },
    onClick: (event: React.MouseEvent<HTMLInputElement>) => {
      onClick?.(event);
      if (event.defaultPrevented || box.open || shut) return;
      box.show();
      // The next letter begins a new search, and does not go on with the chosen words.
      const field = event.currentTarget;
      if (!box.multiple && field.selectionStart === field.selectionEnd) field.select();
    },
    onFocus: (event: React.FocusEvent<HTMLInputElement>) => {
      onFocus?.(event);
      box.setFocused(true);
    },
    onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
      onBlur?.(event);
      // The person has gone to another window, and the field still has the focus here.
      if (event.target.ownerDocument.activeElement === event.target) return;
      box.setFocused(false);
      box.leave();
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(event);
      // While a letter is being put together (Japanese, Chinese), these keys belong to the keyboard.
      if (event.defaultPrevented || composing(event.nativeEvent) || shut) return;
      // Its repeats are not the form's: they would send it right after the choice.
      if (event.key === "Enter") {
        if (!event.repeat) entered.current = false;
        else if (entered.current) return event.preventDefault();
      }
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (back(event)) return event.preventDefault();
      // Held down it would add the same one and remove it, over and over.
      if (box.multiple && box.open && event.key === "Enter" && event.repeat) return event.preventDefault();
      const act = event.altKey ? { ArrowDown: keys.ArrowDown, ArrowUp: () => box.open && box.leave() }[event.key] : keys[event.key];
      if (!act) return;
      event.preventDefault();
      if (event.key === "Enter") entered.current = true;
      act();
    },
  } as const;
  const inputRef = useBoth(box.input, ref);
  const count = box.values.length;
  // The frame's own input: what the app gave it, how many are chosen, then the message of its `Field`. With one choice
  // the `Input` does this.
  const described = useDescribedBy(props.id, [props["aria-describedby"], box.multiple && count ? `${box.id}-chosen` : undefined].filter(Boolean).join(" ") || undefined);
  const hidden = box.name && !box.disabled ? box.values.map((value) => <input key={value} type="hidden" name={box.name} value={value} form={props.form} />) : null;

  if (!box.multiple) {
    return (
      <>
        {/* First, because a row spaces everything but its last one. */}
        {hidden}
        <Input ref={inputRef} size={size} data-8gn1-input={undefined} className={className} {...field} />
      </>
    );
  }
  return (
    <div
      ref={frame}
      className={cn(FRAME, className)}
      onMouseDown={(event) => {
        // Anywhere in the frame is the field. A button in it does not take the focus, so a phone's keyboard stays as it is.
        if (event.target === box.input.current) return;
        event.preventDefault();
        if (!(event.target as Element).closest(REMOVE)) box.input.current?.focus();
      }}
      onClick={(event) => {
        if (event.target !== box.input.current && !(event.target as Element).closest(REMOVE) && !shut && !box.open) box.show();
      }}
    >
      {hidden}
      {box.values.map((value) => (
        <Chip key={value} value={value} size={size} label={removeLabel} shut={shut} />
      ))}
      <input
        ref={inputRef}
        {...field}
        // Small while it is empty, or it would often stand alone on a line. With words in it, it takes the room they need.
        className={cn(LINE[size], THICK, box.text ? "min-w-24" : "min-w-8", "w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder disabled:cursor-not-allowed max-sm:text-title")}
        placeholder={count ? undefined : props.placeholder}
        // The chosen ones are not in the text, so the browser must not ask for more of it.
        required={box.required && !count}
        aria-required={box.required || undefined}
        aria-describedby={described}
      />
      {count ? (
        <span id={`${box.id}-chosen`} hidden>
          {chosenLabel(count)}
        </span>
      ) : null}
      <Told label={chosenLabel} />
    </div>
  );
});
ComboboxInput.displayName = "ComboboxInput";

/** One chosen item in the field, with the button that removes it. Not a `<button>`: a `<label>` around the field belongs to
 *  the first one inside it, and a press on the label would remove the first choice. */
function Chip({ value, size, label, shut }: { value: string; size: keyof typeof LINE; label: (words: string) => string; shut?: boolean }) {
  const box = useCombobox("ComboboxInput");
  const words = box.wordsBy(value) ?? value;
  // A server that cannot see into the client's own component does not know the words yet.
  if (!box.ready && box.wordsBy(value) === undefined) return null;
  const beside = (button: HTMLElement, way: "next" | "previous") => {
    const other = button.closest("[data-chip]")![way === "next" ? "nextElementSibling" : "previousElementSibling"];
    return other?.matches("[data-chip]") ? other.querySelector<HTMLElement>(REMOVE) : null;
  };
  /** The button goes with its item, and the focus must not go with it. */
  const remove = (button: HTMLElement, focused: boolean) => {
    const to = beside(button, "next") ?? beside(button, "previous") ?? box.input.current;
    box.remove(value);
    if (focused) to?.focus();
  };
  return (
    <span data-chip="" className={cn(TALL[size], THICK, "group/chip relative flex min-w-0 max-w-full cursor-default items-center")}>
      <Badge className={cn("h-auto whitespace-normal [&>span]:whitespace-normal [&>span]:wrap-anywhere", size === "xs" ? "min-h-4 forced-colors:leading-3.5" : "min-h-5 py-px", "group-has-[:focus-visible]/chip:outline-2 group-has-[:focus-visible]/chip:outline-offset-2 group-has-[:focus-visible]/chip:outline-ring", !shut && "pr-5 max-sm:pr-7")}>{words}</Badge>
      {shut ? null : (
        <span
          role="button"
          // Reached with the arrow keys from the place to type. The Tab key goes past them, as past one field.
          tabIndex={-1}
          aria-label={label(words)}
          className="absolute inset-y-0 right-0 flex w-5 items-center justify-center text-neutral-text opacity-70 outline-none hover:opacity-100 focus-visible:opacity-100 group-has-[input:disabled]/field:hidden max-sm:w-7"
          onClick={(event) => {
            // For a label around it this is a press on the label, which would open the list.
            event.preventDefault();
            // Only from a button that had the focus, or the keyboard of a phone would come up.
            remove(event.currentTarget, event.currentTarget.matches(":focus"));
          }}
          onKeyDown={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const button = event.currentTarget;
            const right = getComputedStyle(button).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
            const removing = event.key === "Delete" || event.key === "Backspace" || event.key === "Enter" || event.key === " ";
            if (!removing && event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            if (event.key === right) (beside(button, "next") ?? box.input.current)?.focus();
            else if (!removing) beside(button, "previous")?.focus();
            else if (!event.repeat) remove(button, true);
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </span>
      )}
    </span>
  );
}

/** Says how many are chosen when that changes, and what was removed. It is always in the page: a removal needs no focus. */
function Told({ label }: { label: (count: number, removed?: string) => string }) {
  const { values, wordsBy } = useCombobox("ComboboxInput");
  const [said, setSaid] = React.useState("");
  const before = React.useRef<{ value: string; words: string }[] | null>(null);
  React.useEffect(() => {
    const now = values.map((value) => ({ value, words: wordsBy(value) ?? value }));
    const was = before.current;
    before.current = now;
    if (!was || (was.length === now.length && was.every((one, i) => one.value === now[i]!.value))) return;
    setSaid(label(now.length, was.find((one) => !values.includes(one.value))?.words));
  });
  return (
    <span role="status" className="fixed size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]">
      {said}
    </span>
  );
}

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
  // The field closes its list by itself, also while an item of it is still loading.
  return holder
    ? createPortal(
        <Late open={box.open}>
          <Panel {...props} ref={ref} holder={holder} />
        </Late>,
        holder,
      )
    : null;
});
ComboboxContent.displayName = "ComboboxContent";

const matches = (count: number) => (count === 1 ? "1 match" : `${count} matches`);

const Panel = React.forwardRef<HTMLDivElement, ComboboxContentProps & { holder: HTMLElement }>(
  ({ holder, side = "bottom", align = "start", countLabel = matches, className, children, onMouseDown, ...props }, ref) => {
    const box = useCombobox("ComboboxContent");
    const { open, input, anchor, multiple, active, count, loading, focused, notes, pointed, keyed, unkey } = box;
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
      layIn(holder, anchor.current, true);
      return () => holder.remove();
    }, [inPage, holder, anchor]);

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
      // Named as the field is: first by what it points to, then by its own words, then by its label. A label around the
      // field holds the chosen ones too, and they are no part of its name.
      const by = field?.getAttribute("aria-labelledby");
      if (by) list.current!.setAttribute("aria-labelledby", by);
      else list.current!.removeAttribute("aria-labelledby");
      const name = field?.getAttribute("aria-label") ?? field?.labels?.[0]?.textContent?.replace(anchor.current?.textContent || "", "");
      if (name) list.current!.setAttribute("aria-label", name);
      if (!native()) {
        // The plain way: an ordinary box above the page. It does not move, because its place is measured.
        el.removeAttribute("popover");
        el.style.animation = "none";
      }
      const beside = anchor.current;
      const stand = () => {
        delete el.dataset.side;
        return beside ? keepPlaced(el, beside, { side, align, gap: 4, clear: true }) : undefined;
      };
      return whenShown(el, stand, { button: field, refused: () => latest.current.leave() });
    }, [open, side, align, input, anchor]);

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
        target instanceof Node && ![el, anchor.current, ...(input.current?.labels ?? [])].some((ours) => ours?.contains(target));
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
    }, [open, input, anchor]);

    // Said after a short rest, so that it does not cut off every letter that is typed.
    const [said, setSaid] = React.useState("");
    const say = React.useRef(countLabel);
    useClientLayoutEffect(() => {
      say.current = countLabel;
    });
    // The words under the list may change while the count stays, as when they hold what was typed. They are read after
    // every drawing, when they are in the page. Not kept as state: a drawing more for each letter, and React stops the
    // page when many letters come fast, as from a key that is held down.
    const next = React.useRef<{ words: string; timer?: ReturnType<typeof setTimeout> }>({ words: "" });
    React.useEffect(() => {
      const words = !open ? "" : loading || !count ? (notes?.textContent ?? "") : say.current(count);
      if (words === next.current.words) return;
      clearTimeout(next.current.timer);
      next.current = { words, timer: setTimeout(() => setSaid(words), open ? 500 : 0) };
    });
    React.useEffect(
      () => () => {
        clearTimeout(next.current.timer);
        next.current = { words: "" };
      },
      [],
    );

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
            unkey();
          }}
        >
          <div ref={list} id={box.id} role="listbox" aria-multiselectable={multiple || undefined} aria-busy={loading || undefined} data-keys={keyed ? "" : undefined} hidden={!count}>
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
      <div id={`${id}-label`} role="presentation" className="px-2 pb-1 pt-2 text-label wrap-anywhere">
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
    const chosen = box.values.includes(value);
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
          "data-[highlighted]:bg-hover keyed-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
          // With forced colours the keyboard's place is the system's pair. What is chosen has its tick; chosen and
          // disabled has the theme's look for that, which the same class gives.
          (id === box.active || (disabled && chosen)) && "forced-chosen",
          disabled && !chosen && "forced-off",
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
        {/* No class that breaks words here: the panel breaks them when one is too long for it (`fitPanel`). Said of every row,
            a long text beside "Germany" would squeeze it into two lines. */}
        <span className="flex min-w-0 flex-1 items-center gap-2">{children}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("size-4 shrink-0", !chosen && "invisible")}>
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
    );
  },
);
ComboboxItem.displayName = "ComboboxItem";

const NOTE = "flex items-center gap-2 px-2 py-1.5 text-small wrap-anywhere role-subtle max-sm:min-h-12 max-sm:text-title";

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
