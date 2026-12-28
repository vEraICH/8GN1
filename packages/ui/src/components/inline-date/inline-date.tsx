"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { isTouch } from "../../lib/use-phone";
import { buttonVariants } from "../button/button";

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
 * `boxed` IS A FORM FIELD: nothing is being saved, so every change is reported at once, on touch too, and what the form says about
 * the date always matches the field.
 *
 * INSIDE A DIALOG: Radix hears Escape on the document before this field does, so stopping the event here cannot keep the dialog open.
 * The input carries `data-inline-editing` while it holds a draft; pass {@link keepOpenWhileEditing} as the dialog's `onEscapeKeyDown`.
 * `data-unsaved` says the same to a page that asks before the tab is closed.
 */
export function InlineDate({ label, value, onCommit, format, className, id, boxed }: {
  label: string;
  /** "YYYY-MM-DD", or "" for no date. */
  value: string;
  onCommit: (value: string) => void;
  /** How the app writes a day: "2026-12-25" in, "Fri Dec 25" out. The app has one, so this component has none. */
  format: (iso: string) => string;
  className?: string;
  id?: string;
  /** In a form: bordered, with the calendar mark. */
  boxed?: boolean;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const typing = React.useRef(false);
  const shown = draft ?? value;
  const field = React.useRef<HTMLInputElement>(null);
  // The value last known or last committed: leaving the calendar by a click elsewhere brings a blur AND a change for the same day.
  const known = React.useRef(value);
  known.current = value;
  const commit = (v: string) => {
    if (v === known.current) return;
    known.current = v;
    onCommit(v);
  };

  const finish = (input: HTMLInputElement) => {
    typing.current = false;
    // A half-typed date reports "" too; `badInput` tells it from a cleared one. Writing the value also clears its segments.
    if (input.validity?.badInput) input.value = value;
    else if (draft !== null) commit(draft);
    setDraft(null);
  };

  const settled = React.useRef<() => void>(() => {});
  settled.current = () => {
    if (boxed || typing.current || isTouch() || !field.current) return; // these commit on their own terms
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
      /* The look of an inline Button. Its touch area lets a tap through to the input inside. A framed
         date is a field: it does not reach left. */
      className={cn(buttonVariants({ variant: "inline", size: boxed ? "md" : "sm" }), "relative flex max-sm:h-11 max-sm:after:pointer-events-none focus-within:ring-2 focus-within:ring-ring", !shown && "text-placeholder", boxed && "ml-0 w-full border-border-strong bg-surface pl-2", className)}
    >
      {shown ? format(shown) : "No date"}
      {/* The icon is lucide's Calendar, inlined: this package carries no icon dependency. */}
      {boxed ? (
        <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="ml-auto h-3.5 w-3.5 text-muted">
          <path d="M8 2v4" />
          <path d="M16 2v4" />
          <rect width="18" height="18" x="3" y="4" rx="2" />
          <path d="M3 10h18" />
        </svg>
      ) : null}
      <input
        ref={field}
        id={id}
        type="date"
        aria-label={label}
        data-inline-editing={draft !== null ? "" : undefined}
        data-unsaved={draft !== null ? "" : undefined}
        value={shown}
        onChange={(e) => {
          if (boxed) commit(e.target.value);
          else if (e.nativeEvent.type === "input" || typing.current || isTouch()) setDraft(e.target.value === value ? null : e.target.value);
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
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full"
      />
    </span>
  );
}
