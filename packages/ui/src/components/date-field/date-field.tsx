"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { useHolds } from "../../lib/top-layer";
import { isTouch } from "../../lib/use-phone";
import { buttonVariants } from "../button/button";
import { useDescribedBy } from "../input/described-by";

/** The only thing a person can hand to `format` and `onValueChange`, besides "". A date input also takes a year of five or six digits. */
const isDay = (v: string) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v);
/** A year below 1000 is one on its way (0002, 0202), two digits for four (0027), or what Firefox makes of one key too many (0007). */
const isFinished = (v: string) => isDay(v) && !v.startsWith("0");

/** For a dialog's `onEscapeKeyDown`: Escape in a field that holds a draft restores the field and leaves the dialog open. */
export function keepOpenWhileEditing(event: KeyboardEvent): void {
  if (event.target instanceof Element && event.target.closest("[data-inline-editing]")) event.preventDefault();
}

/** Keys that change a date input's own segments. Space, F4 and Alt+Down open the calendar instead. */
const TYPES = (e: React.KeyboardEvent) => !e.altKey && !e.ctrlKey && !e.metaKey && (/^\d$/.test(e.key) || ["Backspace", "Delete", "ArrowUp", "ArrowDown"].includes(e.key));

/**
 * The platform's own date picker, opened by pressing anywhere on the value.
 *
 * WHEN IT COMMITS. A day picked in the calendar commits at once. A date typed on the keyboard commits on Enter or on leaving the
 * field, never per key. On a touch screen everything commits once, on leaving the field: an iPhone's date wheel reports a change on
 * every turn. Until then the value shown is the draft. Escape puts the old value back. Nothing is committed when the value did not
 * change, or when a typed date is incomplete.
 *
 * WHY THE NATIVE `change` EVENT. Moving through the open calendar with the arrow keys fires `input` for every day passed (Chromium,
 * checked 23 Dec 2026), and React's onChange listens to that. The native `change` comes once, when the calendar closes on a day.
 *
 * THE TWO LOOKS. Framed, the default, IS A FORM FIELD: it looks and measures as an `Input`, nothing is being saved, so every
 * finished day is reported at once, on touch too. `inline` reads as a
 * `Button variant="inline"`, for a row of details, and reports once for each finished change, as above.
 *
 * A DATE THAT IS NOT FINISHED is never reported, in either look: a part of it is missing, or its year is not 1000 to 9999. The
 * field keeps what was typed, and leaving it brings the old date back. A year longer than four digits is one key too many, and
 * `format` may throw on it (#541), so the words stay at the last day the field read. A year such as 0002, on the way to 2027, is
 * shown: the input is transparent, and the words are all a person sees of it.
 *
 * ON A PHONE the inline date's input reaches 44 pixels high, as a Button's touch area does. A framed date is a field, and has none.
 *
 * INSIDE A DIALOG: the dialog hears Escape on the document before this field does, so stopping the event here cannot keep it open.
 * The input carries `data-inline-editing` while it holds a draft; pass {@link keepOpenWhileEditing} as the dialog's `onEscapeKeyDown`.
 * `data-unsaved` says the same to a page that asks before the tab is closed.
 */
/* The framed look: what an `Input` is made of. The focus is on the input inside, so the frame draws
   the ring. */
const framed = "w-full border border-border-strong bg-surface px-2 corner-sm role-default max-sm:text-title";
/* The height of each size becomes the least height: a date that does not fit on one line, as with large text on a phone,
   breaks, and the field grows around it. It never asks for more room than it is given: two fields in a row would push the
   page sideways. `h-fit` and not `auto`: a flex row stretches `auto`. A height of the client's own takes `control-*` away,
   and this with it. */
const heights = {
  xs: "control-xs [&.control-xs]:h-fit [:where(&.control-xs)]:min-h-5",
  sm: "control-sm [&.control-sm]:h-fit [:where(&.control-sm)]:min-h-6",
  md: "control-md [&.control-md]:h-fit [:where(&.control-md)]:min-h-8",
  lg: "control-lg [&.control-lg]:h-fit [:where(&.control-lg)]:min-h-10",
};
/* In the two small sizes one line is taller than the field. So that one line does not make it grow, the line reaches over
   the edge by as much. Its letters do not. On a phone, where the words are a step larger, the field is comfortable and so
   taller too: the same reach is enough there. */
const low = { xs: "-my-0.5", sm: "-my-0.5", md: undefined, lg: undefined };
/* A table makes a column as narrow as its longest word. Ours scrolls in its frame, so there the date keeps its line. */
const inTable = "[[data-8gn1-table]_&]:whitespace-nowrap";
/* The frame shows the focus of the input inside it, as an `Input` shows its own: however it got there. A date is written in,
   so a press of the mouse or a finger rings it too. Not by `focus-visible`, which WebKit does not give a date input, nor by
   `focus`, which Chromium takes from the input while a part of it, such as the calendar's button, has the focus. */
const ring = "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring";
/* Said by the input inside, drawn by the frame, as an invalid `Input` is: the edge and the ring in the danger colour. */
const invalid = "has-[[aria-invalid=true]]:border-danger has-[[aria-invalid=true]]:forced-edge-2 has-[[aria-invalid=true]]:focus-within:outline-danger-text";

export interface DateFieldProps {
  /** The field's name for a screen reader. */
  label: string;
  /** "YYYY-MM-DD", or "" for no date. */
  value: string;
  /** Called once for each finished change. */
  onValueChange: (value: string) => void;
  /** How the app writes a day: "2026-12-25" in, "Fri Dec 25" out. The app has one, so this component has none. What
      a person types reaches it as "YYYY-MM-DD", with a year of four digits; your own `value` as you gave it. */
  format: (iso: string) => string;
  /** The words shown when there is no date. */
  emptyLabel?: string;
  /** Read as text, as an inline Button does, for a row of details. Without it the field is framed, for a form. */
  inline?: boolean;
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  id?: string;
  /** Marks the date as wrong: the edge and the focus ring turn to the danger colour. Say why in a `Field`'s `error`. */
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
}

/** One day, picked with the device's own picker. */
export function DateField({ label, value, onValueChange, format, className, id, inline = false, size = "md", emptyLabel = "No date", "aria-invalid": wrong }: DateFieldProps) {
  const described = useDescribedBy(id, undefined);
  useHolds(); // its calendar lies over a popover around it
  // What the input holds, and the last day it read, which is what the words say.
  const [draft, setDraft] = React.useState<{ raw: string; day: string | null } | null>(null);
  const typing = React.useRef(false);
  // A half-typed date reads "" as a cleared one does, and only `badInput` tells them apart. Firefox forgets it when the
  // person goes to the next part, so it is asked after each key.
  const half = React.useRef(false);
  const look = (input: HTMLInputElement) => (half.current = Boolean(input.validity?.badInput));
  const shown = draft?.raw ?? value;
  const words = draft?.day ?? value;
  const field = React.useRef<HTMLInputElement>(null);
  // The value last known or last committed: leaving the calendar by a click elsewhere brings a blur AND a change for the same day.
  const known = React.useRef(value);
  known.current = value;
  const commit = (v: string) => {
    if (!isFinished(v) || v === known.current) return;
    known.current = v;
    onValueChange(v);
  };

  const finish = (input: HTMLInputElement) => {
    typing.current = false;
    // Writing the value also clears the segments of a half-typed date.
    if (half.current || input.validity?.badInput) input.value = value;
    else if (draft !== null) commit(draft.raw);
    setDraft(null);
  };

  const settled = React.useRef<() => void>(() => {});
  settled.current = () => {
    // These commit on their own terms, and a year that is not finished stays a draft until the field is left.
    if (!inline || typing.current || isTouch() || !field.current || !isFinished(field.current.value)) return;
    commit(field.current.value);
    setDraft(null);
  };
  React.useEffect(() => {
    const el = field.current;
    const onNativeChange = () => settled.current();
    el?.addEventListener("change", onNativeChange);
    return () => el?.removeEventListener("change", onNativeChange);
  }, []);

  return (
    <span
      data-8gn1-date-field=""
      className={cn(
        "relative flex items-center gap-1.5",
        // An inline Button's look. Its own touch area is off: it would lie over the input and take the tap.
        inline ? cn(buttonVariants({ variant: "inline", size }), "after:hidden focus-within:border-border-strong focus-within:bg-surface") : cn(framed, heights[size], inTable),
        ring,
        invalid,
        !words && "text-placeholder",
        className,
      )}
    >
      <span className={inline ? undefined : low[size]}>{words ? format(words) : emptyLabel}</span>
      {/* The icon is lucide's Calendar, inlined: this package carries no icon dependency. */}
      {inline ? null : (
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="ml-auto size-4 shrink-0 text-muted">
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
        </svg>
      )}
      <input
        ref={field}
        id={id}
        type="date"
        aria-label={label}
        aria-invalid={wrong}
        aria-describedby={described}
        data-inline-editing={draft !== null ? "" : undefined}
        data-unsaved={draft !== null ? "" : undefined}
        value={shown}
        onChange={(e) => {
          const raw = e.target.value;
          const day = isDay(raw);
          look(e.target);
          if (!inline && isFinished(raw) && !half.current) {
            setDraft(null);
            commit(raw);
          } else if (!inline || !isFinished(raw) || e.nativeEvent.type === "input" || typing.current || isTouch()) {
            setDraft((before) => (raw === value ? null : { raw, day: day ? raw : (before?.day ?? null) }));
          }
        }}
        onKeyUp={(e) => TYPES(e) && look(e.currentTarget)}
        onKeyDown={(e) => {
          if (e.key === "Enter") finish(e.currentTarget);
          else if (e.key === "Escape" && (draft !== null || e.currentTarget.validity?.badInput)) {
            e.stopPropagation();
            typing.current = false;
            e.currentTarget.value = value;
            setDraft(null);
          } else if (TYPES(e)) typing.current = true;
        }}
        onBlur={(e) => finish(e.currentTarget)}
        onClick={(e) => {
          typing.current = false; // the calendar opens: what comes next is a pick
          try {
            e.currentTarget.showPicker();
          } catch {
            /* the field still opens by its own control */
          }
        }}
        className={cn("absolute inset-0 h-full w-full cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full", inline && "max-sm:top-1/2 max-sm:h-[max(100%,44px)] max-sm:-translate-y-1/2")}
      />
    </span>
  );
}
