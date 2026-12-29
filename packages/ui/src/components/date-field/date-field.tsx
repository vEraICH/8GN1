"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { isTouch } from "../../lib/use-phone";
import { buttonVariants } from "../button/button";

/** The only thing `format` and `onValueChange` are given, besides "". A date input also takes a year of five or six digits. */
const isDay = (v: string) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v);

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
 * THE TWO LOOKS. Framed, the default, IS A FORM FIELD: it looks and measures as an `Input`, nothing is being saved, so every change
 * is reported at once, on touch too, and what the form says about the date always matches the field. `inline` reads as a
 * `Button variant="inline"`, for a row of details, and reports once for each finished change, as above.
 *
 * A YEAR LONGER THAN FOUR DIGITS is one key too many, and `format` may throw on it (#541). The field keeps what was typed, the
 * words stay at the last day it read, nothing is reported, and leaving the field brings the old date back, in both looks. A year
 * such as 0002, on the way to 2027, is a day of four digits like any other: nothing tells it from one that is meant.
 *
 * ON A PHONE the inline date's input reaches 44 pixels high, as a Button's touch area does. A framed date is a field, and has none.
 *
 * INSIDE A DIALOG: the dialog hears Escape on the document before this field does, so stopping the event here cannot keep it open.
 * The input carries `data-inline-editing` while it holds a draft; pass {@link keepOpenWhileEditing} as the dialog's `onEscapeKeyDown`.
 * `data-unsaved` says the same to a page that asks before the tab is closed.
 */
/* The framed look: what an `Input` is made of. The focus is on the input inside, so the frame draws
   the ring. */
const framed = "w-full border border-border-strong bg-surface px-2 corner-sm role-default focus-within:border-primary max-sm:text-title";
const heights = { xs: "control-xs", sm: "control-sm", md: "control-md", lg: "control-lg" };
const ring = "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring";

export interface DateFieldProps {
  /** The field's name for a screen reader. */
  label: string;
  /** "YYYY-MM-DD", or "" for no date. Anything else reads as no date. */
  value: string;
  /** Called once for each finished change. */
  onValueChange: (value: string) => void;
  /** How the app writes a day: "2026-12-25" in, "Fri Dec 25" out. The app has one, so this component has none. Always
      given "YYYY-MM-DD", with a year of four digits. */
  format: (iso: string) => string;
  /** The words shown when there is no date. */
  emptyLabel?: string;
  /** Read as text, as an inline Button does, for a row of details. Without it the field is framed, for a form. */
  inline?: boolean;
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  id?: string;
}

/** One day, picked with the device's own picker. */
export function DateField({ label, value, onValueChange, format, className, id, inline = false, size = "md", emptyLabel = "No date" }: DateFieldProps) {
  // What the input holds, and the last day it read, which is what the words say.
  const [draft, setDraft] = React.useState<{ raw: string; day: string | null } | null>(null);
  const typing = React.useRef(false);
  const shown = draft?.raw ?? value;
  const words = draft?.day ?? (isDay(value) ? value : "");
  const field = React.useRef<HTMLInputElement>(null);
  // The value last known or last committed: leaving the calendar by a click elsewhere brings a blur AND a change for the same day.
  const known = React.useRef(value);
  known.current = value;
  const commit = (v: string) => {
    if (!isDay(v) || v === known.current) return;
    known.current = v;
    onValueChange(v);
  };

  const finish = (input: HTMLInputElement) => {
    typing.current = false;
    // A half-typed date reports "" too; `badInput` tells it from a cleared one. Writing the value also clears its segments.
    if (input.validity?.badInput) input.value = value;
    else if (draft !== null) commit(draft.raw);
    setDraft(null);
  };

  const settled = React.useRef<() => void>(() => {});
  settled.current = () => {
    // These commit on their own terms, and a long year stays a draft until the field is left.
    if (!inline || typing.current || isTouch() || !field.current || !isDay(field.current.value)) return;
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
        inline ? cn(buttonVariants({ variant: "inline", size }), "after:hidden has-[:focus-visible]:border-border-strong has-[:focus-visible]:bg-surface") : cn(framed, heights[size]),
        ring,
        !words && "text-placeholder",
        className,
      )}
    >
      {words ? format(words) : emptyLabel}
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
        data-inline-editing={draft !== null ? "" : undefined}
        data-unsaved={draft !== null ? "" : undefined}
        value={shown}
        onChange={(e) => {
          const raw = e.target.value;
          const day = isDay(raw);
          if (!inline && day) {
            setDraft(null);
            commit(raw);
          } else if (!day || e.nativeEvent.type === "input" || typing.current || isTouch()) {
            setDraft((before) => (raw === value ? null : { raw, day: day ? raw : (before?.day ?? null) }));
          }
        }}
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
