"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { cn } from "../../lib/cn";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";
import { Avatar } from "../avatar/avatar";
import { initials } from "../avatar-stack/avatar-stack";
import { Button } from "../button/button";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, type ComboboxInputProps, ComboboxItem } from "../combobox/combobox";
import { useDescribedBy } from "../input/described-by";

/* A Combobox whose items are people. It adds what every app with people needs: the look of a person, the person using
   the app first, and an entry that means nobody. The rest is the Combobox. */

export interface Person {
  id: string;
  name: string;
  /** Small words after the name, such as a role. They are not searched. */
  detail?: string;
  /** The address of their picture. Without it their initials are shown. */
  avatar?: string;
  /** Shown, and cannot be chosen. */
  disabled?: boolean;
}

export interface PeoplePickerLabels {
  /** When nobody matches the typed words. */
  empty: string;
  /** After the name of the person using the app. */
  you: string;
  /** Shown by `inline` when nobody is chosen and there is no `nobodyLabel` and no `placeholder`. */
  nobody: string;
  /** Said by a screen reader when the number of matches changes. */
  matches: (count: number) => string;
  /** With `multiple`: the name of the button that removes a person. */
  remove: (name: string) => string;
  /** With `multiple`: said by a screen reader, with the name after a removal. */
  chosen: (count: number, removed?: string) => string;
}

export const DEFAULT_PEOPLE_PICKER_LABELS: PeoplePickerLabels = {
  empty: "Nobody matches.",
  you: "you",
  nobody: "Nobody",
  matches: (count) => (count === 1 ? "1 match" : `${count} matches`),
  remove: (name) => `Remove ${name}`,
  chosen: (count, removed) => `${removed ? `${removed} removed, ` : ""}${count} chosen`,
};

const NOBODY = "";
const ROW = "flex min-w-0 flex-1 items-center gap-2";

const personOf = (person: Person, detail = person.detail) => (
  <ComboboxItem key={person.id} value={person.id} textValue={person.name} disabled={person.disabled}>
    <span className={ROW}>
      <Avatar size="md" src={person.avatar} fallback={initials(person.name)} aria-hidden className="shrink-0" />
      {/* Without room for both the small words are cut, and the name only when it is too long by itself. */}
      <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
        <span className="max-w-full shrink-0 truncate">{person.name}</span>
        {detail ? <span className="min-w-0 truncate text-caption role-subtle max-sm:text-small">{detail}</span> : null}
      </span>
    </span>
  </ComboboxItem>
);

export interface PeopleGroupProps {
  /** The heading over these people. */
  label: string;
  people: readonly Person[];
}

/** `first`: the person using the app while they stand first, and so not a second time in a group. `names`: everyone seen. */
const PickerContext = React.createContext<{ first?: string; names?: Map<string, string> }>({});
const groupOf = ({ label, people }: PeopleGroupProps, first?: string) => {
  const others = people.filter((person) => person.id !== first);
  return others.length ? (
    <ComboboxGroup label={label} data-8gn1-combobox-group={undefined} data-8gn1-people-group="">
      {others.map((person) => personOf(person))}
    </ComboboxGroup>
  ) : null;
};

/** People under a heading. */
export function PeopleGroup(props: PeopleGroupProps) {
  const { first, names } = React.useContext(PickerContext);
  // Inside a component of the client's own the picker cannot read them before.
  useClientLayoutEffect(() => {
    for (const person of props.people) names?.set(person.id, person.name);
  }, [names, props.people]);
  return groupOf(props, first);
}

/** The groups as items, so that a server can read the chosen person's name from them, and everyone in them. */
function open(children: React.ReactNode, first: string | undefined, found: Person[]): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child)) return child;
    if (child.type === React.Fragment) return <>{open(child.props.children, first, found)}</>;
    if (child.type !== PeopleGroup) return child;
    const props = child.props as unknown as PeopleGroupProps;
    found.push(...props.people);
    return <>{groupOf(props, first)}</>;
  });
}

type InputOptions = Pick<ComboboxInputProps, "id" | "placeholder" | "className" | "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid" | "form">;

export interface PeoplePickerProps<Multiple extends boolean = false> extends InputOptions {
  /** One `PeopleGroup` or more, and a `ComboboxLoading` while a search on a server runs. */
  children?: React.ReactNode;
  /** Several people may be chosen. The value is then a list of ids. */
  multiple?: boolean & Multiple;
  /** The chosen person's id, or `null` for nobody, when you keep the state yourself. With `multiple`, a list. Use it with `onValueChange`. */
  value?: Multiple extends true ? string[] : string | null;
  /** Who is chosen at first, when `PeoplePicker` keeps the state. */
  defaultValue?: Multiple extends true ? string[] : string | null;
  /** Called with the new id when a person is chosen, or with `null` for nobody. With `multiple`, with the new list. */
  onValueChange?: (value: Multiple extends true ? string[] : string | null) => void;
  /** The person using the app. They are shown first, and not again in a group. */
  me?: Person;
  /** When given, the list has an entry with these words that means nobody: "Unassigned". Not with `multiple`. */
  nobodyLabel?: string;
  /** Read as text, as an inline Button does, for a row of details. It becomes the field when it is pressed. Needs `aria-label`. */
  inline?: boolean;
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
  /** `false` switches the built-in finding off: everyone you give is shown. For a search on a server. */
  filter?: boolean;
  /** The text a person is typing, when you keep it yourself. Empty when nobody is typing. */
  inputValue?: string;
  /** Called with the typed text as it changes, and with an empty text when the typing has ended. */
  onInputValueChange?: (text: string) => void;
  /** Whether the list is open, when you keep the state yourself. Use it with `onOpenChange`. */
  open?: boolean;
  /** Called when a person opens or closes it. */
  onOpenChange?: (open: boolean) => void;
  /** Its name in a form. The form gets the chosen id, or nothing for nobody. With `multiple`, each id under this name. */
  name?: string;
  disabled?: boolean;
  /** Someone must be chosen: the form is not sent without. */
  required?: boolean;
  /** The words of the picker, to change or translate them. */
  labels?: Partial<PeoplePickerLabels>;
}

const listOf = (value: string | string[] | null | undefined) => (Array.isArray(value) ? value : value == null ? [] : [value]);

export function PeoplePicker<Multiple extends boolean = false>(props: PeoplePickerProps<Multiple>) {
  const { children, multiple = false, defaultValue, me, nobodyLabel, inline = false, size = "md", filter, onInputValueChange, onOpenChange, name, disabled = false, required = false, labels, ...input } = props;
  const { value: _value, onValueChange: _change, inputValue: _text, open: _open, ...rest } = input;
  const words = { ...DEFAULT_PEOPLE_PICKER_LABELS, ...labels };
  const [own, setOwn] = React.useState(() => listOf(defaultValue));
  const ids = props.value === undefined ? own : listOf(props.value);
  const [typed, setTyped] = React.useState("");
  const text = props.inputValue ?? typed;

  const people: Person[] = me ? [me] : [];
  // What a server found stands alone, and the person using the app may be in it.
  const all = filter !== false || !text;
  const first = all ? me?.id : undefined;
  const items = open(children, first, people);
  // A search on a server may take a chosen person out of the list. Their name stays.
  const [names] = React.useState(() => new Map<string, string>());
  for (const person of people) names.set(person.id, person.name);
  const context = React.useMemo(() => ({ first, names }), [first, names]);

  const change = (next: string[]) => {
    const now = next.filter((id) => id !== NOBODY);
    if (now.length === ids.length && now.every((id, i) => id === ids[i])) return;
    if (props.value === undefined) setOwn(now);
    props.onValueChange?.((multiple ? now : (now[0] ?? null)) as Multiple extends true ? string[] : string | null);
  };

  const id = React.useId();
  // The message of its `Field`, for the button of `inline`. The field asks for itself.
  const described = useDescribedBy(rest.id, rest["aria-describedby"]);
  // `inline`: a button until it is pressed, and again when the field is left.
  const [editing, setEditing] = React.useState(false);
  const field = React.useRef<HTMLInputElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const back = React.useRef(false);
  const asField = !inline || editing || props.open === true;
  useClientLayoutEffect(() => {
    if (asField || !back.current) return;
    back.current = false;
    button.current?.focus();
  }, [asField]);

  React.useEffect(() => {
    const form = (field.current ?? button.current)?.form;
    const reset = () => setOwn(listOf(defaultValue));
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  });

  // All of it inside the press: a phone brings up its keyboard only for a focus that a person caused. First the field with
  // its list, and then a press on it, which opens the list at who is chosen and marks the name, so that typing replaces it.
  const edit = () => {
    flushSync(() => setEditing(true));
    field.current?.focus();
    field.current?.click();
  };

  // Each press of Enter moves the focus between the button and the field. Held down it would open and close, over and over.
  const once = (event: React.KeyboardEvent) => event.key === "Enter" && event.repeat && event.preventDefault();

  if (!asField) {
    const shown = ids.map((id) => names.get(id) ?? id).join(", ");
    const { placeholder, "aria-invalid": _invalid, "aria-label": label, "aria-labelledby": labelledby, className, ...shared } = rest;
    const says = shown || (nobodyLabel ?? placeholder ?? words.nobody);
    return (
      <>
        {/* First, because a row spaces everything but its last one. */}
        {name && !disabled ? ids.map((id) => <input key={id} type="hidden" name={name} value={id} form={rest.form} />) : null}
        <Button
          ref={button}
          variant="inline"
          size={size}
          disabled={disabled}
          aria-label={label && !labelledby ? `${label}: ${says}` : undefined}
          aria-labelledby={labelledby && `${labelledby} ${id}`}
          aria-haspopup="listbox"
          data-8gn1-button={undefined}
          data-8gn1-people-picker=""
          className={cn(!shown && "text-placeholder", className)}
          {...shared}
          aria-describedby={described}
          onClick={edit}
          onKeyDown={once}
        >
          <span id={id} className="truncate">
            {says}
          </span>
        </Button>
        {/* A button cannot hold a form back. This can: the browser moves the focus here, and then the field opens. */}
        {required && !disabled && !ids.length ? (
          <span className="relative">
            <input required aria-hidden tabIndex={-1} form={rest.form} className="sr-only" onFocus={() => setTimeout(edit)} />
          </span>
        ) : null}
      </>
    );
  }

  const combobox = (
    <Combobox<boolean>
      multiple={multiple}
      value={multiple ? ids : (ids[0] ?? (nobodyLabel === undefined || required ? null : NOBODY))}
      onValueChange={(next) => change(listOf(next))}
      filter={filter}
      inputValue={text}
      onInputValueChange={(next) => {
        setTyped(next);
        onInputValueChange?.(next);
      }}
      open={props.open}
      onOpenChange={(next) => {
        // Closed from the field itself, by a choice or with Escape: the focus goes back to the button. Not when it was left.
        if (!next && inline && field.current?.ownerDocument.activeElement === field.current) {
          back.current = true;
          setEditing(false);
        }
        onOpenChange?.(next);
      }}
      name={ids.length ? name : undefined}
      disabled={disabled}
      required={required}
    >
      <ComboboxInput ref={field} size={size} removeLabel={words.remove} chosenLabel={words.chosen} data-8gn1-combobox-input={undefined} data-8gn1-people-picker="" {...rest} />
      <ComboboxContent countLabel={words.matches}>
        <ComboboxEmpty>{words.empty}</ComboboxEmpty>
        {me && all ? personOf(me, words.you) : null}
        {nobodyLabel !== undefined && !multiple && all ? (
          <ComboboxItem value={NOBODY} textValue={nobodyLabel}>
            <span className={ROW}>
              <span aria-hidden className="size-5 shrink-0 rounded-full border border-dashed border-border-strong" />
              <span className="truncate">{nobodyLabel}</span>
            </span>
          </ComboboxItem>
        ) : null}
        <PickerContext.Provider value={context}>{items}</PickerContext.Provider>
      </ComboboxContent>
    </Combobox>
  );
  if (!inline) return combobox;
  return (
    <div
      // As far to the left as the inline Button, so that the name stands still when it becomes the field: a field's padding
      // and its border.
      className="-ml-[calc(--spacing(2)+1px)] w-[calc(100%+--spacing(2)+1px)] min-w-0"
      onKeyDownCapture={once}
      onBlur={(event) => {
        // Not when the focus goes to a chosen person in the field, and not when the whole window loses it.
        if (event.target.ownerDocument.activeElement !== event.target && !event.currentTarget.contains(event.relatedTarget)) {
          back.current = false;
          setEditing(false);
        }
      }}
    >
      {combobox}
    </div>
  );
}
