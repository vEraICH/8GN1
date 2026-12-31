"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { variants } from "../../lib/variants";
import { Described, useDescribedBy } from "./described-by";

/* Everything a field measures comes from the theme: its height and text from the control height
   (`control-*`), its corners from the corner dial (`corner-sm`), its focus ring from `focus-ring`.
   The border turns to the brand colour on focus, and to the danger colour when the control says
   `aria-invalid`; an invalid field's focus ring is in the danger colour too.
   With forced colours our colours are gone: an invalid field has an edge of 2 pixels, and a disabled one is in the
   system's grey, not faded (docs/conventions/forced-colours.md).
   A disabled field fades as a disabled Button does, and the pointer says it cannot be used.
   A disabled Checkbox gets the pointer only: the browser already greys it, and fading it again
   hides whether it is ticked.
   On a phone a field's text is the title step: below 16 pixels, iOS zooms the page when a field is
   tapped. A field cannot hold `touch-area`, so none is here. */
const off = "disabled:cursor-not-allowed disabled:opacity-50 disabled:forced-off";
const field = cn(off, "border border-border-strong bg-surface px-2 corner-sm focus-ring focus:border-primary max-sm:text-title");
const invalid = "aria-[invalid=true]:border-danger aria-[invalid=true]:forced-edge-2 aria-[invalid=true]:focus-visible:outline-danger/30";
const text = "w-full role-default placeholder:text-placeholder";

const heights = { xs: "control-xs", sm: "control-sm", md: "control-md", lg: "control-lg" };
const inputVariants = variants(cn(field, invalid, text), { size: heights }, { size: "md" });
const selectVariants = variants(cn(field, invalid, "role-default"), { size: heights }, { size: "md" });

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, size = "md", "aria-describedby": given, ...props }, ref) => (
  <input ref={ref} data-8gn1-input="" className={cn(inputVariants({ size }), className)} {...props} aria-describedby={useDescribedBy(props.id, given)} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, "aria-describedby": given, ...props }, ref) => (
  <textarea
    ref={ref}
    data-8gn1-textarea=""
    className={cn(field, invalid, text, "min-h-16 resize-y py-1.5 text-body", className)}
    {...props}
    aria-describedby={useDescribedBy(props.id, given)}
  />
));
Textarea.displayName = "Textarea";

/* Styled NATIVE <select>. Deliberately the platform picker (mobile-friendly, zero behavior change);
   a rich popup select can supersede it later if a use case demands.

   NOTE: being the native picker, this control owns Escape — Esc closes its open popup,
   and that same keydown still bubbles to window with defaultPrevented=false, so any window-level
   Esc handler must exempt it. Same for <Input type="date">. A rich popup select built on a popover
   would not have this trait (ours prevent the default of the Esc they consume). */
export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({ className, size = "md", "aria-describedby": given, ...props }, ref) => (
  <select ref={ref} data-8gn1-select="" className={cn(selectVariants({ size }), className)} {...props} aria-describedby={useDescribedBy(props.id, given)} />
));
Select.displayName = "Select";

/* Styled NATIVE checkbox. accent-color rides the brand, so it re-skins with the accent like every
   control. Its box is sized in steps, so it grows with density. */
export const Checkbox = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">>(
  ({ className, "aria-describedby": given, ...props }, ref) => (
    <input
      ref={ref}
      type="checkbox"
      data-8gn1-checkbox=""
      className={cn("size-3.5 shrink-0 accent-primary focus-ring disabled:cursor-not-allowed", className)}
      {...props}
      aria-describedby={useDescribedBy(props.id, given)}
    />
  ),
);
Checkbox.displayName = "Checkbox";

export interface FieldProps {
  /** The `id` of the control inside, to tie the label to it. Leave it out where the value is plain text or a button. */
  htmlFor?: string;
  label?: string;
  /** `vertical` puts the label above; `horizontal` puts it on the left, as in a panel of details. */
  orientation?: "vertical" | "horizontal";
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

/* Beside its label, a Field is a row of two columns: the label, 20 steps wide (26 on a phone, and never
   more than four tenths of the window), then the value. The limit is a part of the window and not of the
   row: a row as wide as what is in it has no width yet to take a part of, and its label lay under its value.
   A word longer than its column breaks, so that no letter lies under the value.
   Rows stack with nothing between them; on a phone they are taller and ruled off.
   A hint or an error stands under the value. */
const row =
  "grid grid-cols-[--spacing(20)_minmax(0,1fr)] gap-x-2 max-sm:grid-cols-[min(--spacing(26),40vw)_minmax(0,1fr)] max-sm:border-b max-sm:border-border max-sm:text-title";
const cell = "grid min-h-9 min-w-0 content-center max-sm:min-h-12";

export function Field({ htmlFor, label, orientation = "vertical", hint, error, children }: FieldProps) {
  const beside = orientation === "horizontal";
  const size = beside ? "text-small max-sm:text-title" : "text-small";
  const Label = htmlFor ? "label" : "span";
  const name = label ? (
    <Label htmlFor={htmlFor} className={cn(size, beside ? cn(cell, "wrap-anywhere role-subtle") : "role-default")}>
      {label}
    </Label>
  ) : null;
  // The control with the `id` of `htmlFor` names the message by itself, while there is one.
  const messageId = htmlFor && (error || hint) ? `${htmlFor}-message` : undefined;
  const outer = React.useContext(Described);
  const described = messageId ? new Map(outer).set(htmlFor!, messageId) : outer;
  const control = <Described.Provider value={described}>{children}</Described.Provider>;
  const message = error ? (
    <span id={messageId} className={cn(size, "text-danger-text")}>{error}</span>
  ) : hint ? (
    <span id={messageId} className={cn(size, "role-subtle")}>{hint}</span>
  ) : null;
  if (!beside) {
    return (
      <div data-8gn1-field="" className="flex flex-col gap-1.5">
        {name}
        {control}
        {message}
      </div>
    );
  }
  return (
    <div data-8gn1-field="" className={row}>
      {name ?? <span />}
      <div className={cn(cell, "text-small role-default max-sm:text-title")}>{control}</div>
      {message ? <div className="col-start-2 min-w-0 pb-1">{message}</div> : null}
    </div>
  );
}
