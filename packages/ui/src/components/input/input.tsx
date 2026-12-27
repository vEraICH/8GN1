import * as React from "react";
import { cn } from "../../lib/cn";
import { variants } from "../../lib/variants";

/* Everything a field measures comes from the theme: its height and text from the control height
   (`control-*`), its corners from the corner dial (`corner-sm`), its focus ring from `focus-ring`.
   The border turns to the brand colour on focus, and to the danger colour when the control says
   `aria-invalid`; an invalid field's focus ring is in the danger colour too.
   A disabled field fades as a disabled Button does, and the pointer says it cannot be used.
   A disabled Checkbox gets the pointer only: the browser already greys it, and fading it again
   hides whether it is ticked.
   On a phone a field's text is the title step: below 16 pixels, iOS zooms the page when a field is
   tapped. A field cannot hold `touch-area`, so none is here. */
const off = "disabled:cursor-not-allowed disabled:opacity-50";
const field = cn(off, "border border-border-strong bg-surface px-2 corner-sm focus-ring focus:border-primary max-sm:text-title");
const invalid = "aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:outline-danger/30";
const text = "w-full role-default placeholder:text-placeholder";

const heights = { xs: "control-xs", sm: "control-sm", md: "control-md", lg: "control-lg" };
const inputVariants = variants(cn(field, invalid, text), { size: heights }, { size: "md" });
const selectVariants = variants(cn(field, "role-default"), { size: heights }, { size: "md" });

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, size = "md", ...props }, ref) => (
  <input ref={ref} data-8gn1-input="" className={cn(inputVariants({ size }), className)} {...props} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    data-8gn1-textarea=""
    className={cn(field, invalid, text, "min-h-16 resize-y py-1.5 text-body", className)}
    {...props}
  />
));
Textarea.displayName = "Textarea";

/* Styled NATIVE <select>. Deliberately the platform picker (mobile-friendly, zero behavior change);
   a rich popup select can supersede it later if a use case demands.

   NOTE: being the native picker, this control owns Escape — Esc closes its open popup,
   and that same keydown still bubbles to window with defaultPrevented=false, so any window-level
   Esc handler must exempt it. Same for <Input type="date">. A rich popup select built on a popover
   would not have this trait (Radix preventDefaults the Esc it consumes). */
export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  /** Its height, the same name and height as every other control. */
  size?: "xs" | "sm" | "md" | "lg";
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({ className, size = "md", ...props }, ref) => (
  <select ref={ref} data-8gn1-select="" className={cn(selectVariants({ size }), className)} {...props} />
));
Select.displayName = "Select";

/* Styled NATIVE checkbox. accent-color rides the brand, so it re-skins with the accent like every
   control. Its box is sized in steps, so it grows with density. */
export const Checkbox = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      type="checkbox"
      data-8gn1-checkbox=""
      className={cn("size-3.5 shrink-0 accent-primary focus-ring disabled:cursor-not-allowed", className)}
      {...props}
    />
  ),
);
Checkbox.displayName = "Checkbox";

export interface FieldProps {
  htmlFor: string;
  label?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

export function Field({ htmlFor, label, hint, error, children }: FieldProps) {
  return (
    <div data-8gn1-field="" className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={htmlFor} className="text-small role-default">
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <span className="text-small text-danger">{error}</span>
      ) : hint ? (
        <span className="text-small role-subtle">{hint}</span>
      ) : null}
    </div>
  );
}
