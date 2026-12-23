"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { Button } from "../button/button";

/**
 * A pick the agents made, drawn on the option it names: "Builder picks" for the builder, "Reviewer picks" for the Reviewer, each with its one line of why. The marks are read-only facts — they
 * never select, never promote an option to the top and never answer for the person.
 */
export type OptionMark = {
  /** The option's place in the card's own order. */
  index: number;
  /** What the chip says, e.g. "Builder picks". */
  text: string;
  /** The agent's one line of why, if it gave one. */
  reason?: string | null;
  /** The builder's pick and the Reviewer's pick look different, so two agents on one option are told apart. */
  tone?: "builder" | "reviewer";
};

export type PickOption = { label: string; detail?: string | null };

/**
 * Pick, then confirm. A tap on an option only SELECTS it: nothing is recorded, nothing is sent. Once one is selected, a Confirm button names the choice ("Confirm: Add it to S1 now") and Back clears it;
 * only Confirm calls `onConfirm`. Options keep the order they were given in — a recommendation is a mark on its option, not a first place. Phone-first: every target is 44px tall, the buttons are full width and sit
 * in the thumb's reach below the list. No option is selected until the person taps one.
 */
export function OptionPicker({
  options,
  marks = [],
  onConfirm,
  busy = false,
  disabled = false,
  confirmVerb = "Confirm",
  busyText = "Recording…",
  label = "Options",
  children,
  className,
}: {
  options: readonly PickOption[];
  marks?: readonly OptionMark[];
  /** Called with the selected option's index, by the Confirm button and nothing else. */
  onConfirm: (index: number) => void | Promise<void>;
  busy?: boolean;
  disabled?: boolean;
  confirmVerb?: string;
  busyText?: string;
  label?: string;
  /** Shown once an option is selected, above Confirm — e.g. an optional note. */
  children?: React.ReactNode;
  className?: string;
}) {
  const [picked, setPicked] = React.useState<number | null>(null);
  const group = React.useId();
  const chosen = picked !== null ? options[picked] : undefined;
  return (
    <div className={cn("flex flex-col gap-2", className)} data-option-picker data-picked={picked ?? undefined}>
      <div role="radiogroup" aria-label={label} className="flex flex-col gap-1.5">
        {options.map((o, i) => {
          const on = picked === i;
          const mine = marks.filter((m) => m.index === i);
          return (
            <button
              key={`${i}:${o.label}`}
              type="button"
              role="radio"
              aria-checked={on}
              id={`${group}-${i}`}
              disabled={busy || disabled}
              onClick={() => setPicked(i)}
              data-option-index={i}
              className={cn(
                "flex min-h-11 items-start gap-2.5 rounded-[8px] border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                on ? "border-primary bg-surface-2" : "border-border hover:bg-hover",
              )}
            >
              <span aria-hidden className={cn("mt-[3px] h-3 w-3 shrink-0 rounded-full border", on ? "border-primary bg-primary" : "border-border-strong")} />
              <span className="min-w-0 flex-1">
                <span className="font-medium text-foreground">{o.label}</span>
                {o.detail ? <span className="block text-xs text-muted">{o.detail}</span> : null}
                {mine.length > 0 ? (
                  <span className="mt-1 flex flex-col gap-0.5" data-option-marks>
                    {mine.map((m, n) => (
                      <span key={n} className="text-xs text-foreground-2" data-mark={m.tone ?? "builder"}>
                        <span
                          className={cn(
                            "inline-flex h-5 items-center rounded-[4px] border px-1.5 text-[11px] font-medium",
                            m.tone === "reviewer" ? "border-review/50 bg-review-bg text-review" : "border-border-strong text-foreground-2",
                          )}
                        >
                          {m.text}
                        </span>
                        {m.reason ? <span className="ml-1.5 text-muted">{m.reason}</span> : null}
                      </span>
                    ))}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      {chosen ? (
        <div className="flex flex-col gap-2" data-option-confirm>
          {children}
          <Button size="lg" className="h-11 w-full" disabled={busy || disabled} onClick={() => void onConfirm(picked!)}>
            {busy ? busyText : `${confirmVerb}: ${chosen.label}`}
          </Button>
          <Button variant="outline" size="md" className="h-11 w-full" disabled={busy} onClick={() => setPicked(null)}>
            Back
          </Button>
        </div>
      ) : null}
    </div>
  );
}
