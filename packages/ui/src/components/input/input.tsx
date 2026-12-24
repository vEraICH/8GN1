import * as React from "react";
import { cn } from "../../lib/cn";

/* Dense fields: ~30px tall, 6px radius, 13px text, on the
   bright surface with a strong hairline (matches the hybrid's edit form). */
const fieldBase =
  "w-full rounded-[6px] border border-border-strong bg-surface px-2 py-1.5 text-sm text-foreground placeholder:text-placeholder " +
  "focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring " +
  "aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger/30";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(fieldBase, className)} {...props} />,
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldBase, "min-h-16 resize-y", className)} {...props} />
));
Textarea.displayName = "Textarea";

/* Styled NATIVE <select> — promoted from two duplicated app-side SELECT consts + one
   drifted hand-styling. Deliberately the platform picker (mobile-friendly, zero behavior change);
   a rich popup select can supersede it later if a use case demands. Compact 28px inline density
   (the edit-rail default, the dominant use); pass className for width/spacing.

   NOTE: being the native picker, this control owns Escape — Esc closes its open popup,
   and that same keydown still bubbles to window with defaultPrevented=false, so any window-level
   Esc handler must exempt it (see `ownsEscape` in the work-item edit-guard). Same for <Input
   type="date">. A rich popup select built on the DS Popover would not have this trait (Radix
   preventDefaults the Esc it consumes). */
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "h-7 rounded-[6px] border border-border-strong bg-surface px-2 text-sm text-foreground " +
          "focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring",
        className,
      )}
      {...props}
    />
  ),
);
Select.displayName = "Select";

/* Styled NATIVE checkbox — promoted from two copy-pasted app-side stylings (checklists,
   quick-create). accent-color rides the brand, so it re-skins with the accent like every control. */
export const Checkbox = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, "type">>(
  ({ className, ...props }, ref) => (
    <input ref={ref} type="checkbox" className={cn("h-3.5 w-3.5 shrink-0 accent-primary", className)} {...props} />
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
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={htmlFor} className="text-xs font-semibold text-foreground-2">
          {label}
        </label>
      ) : null}
      {children}
      {error ? (
        <span className="text-xs text-danger">{error}</span>
      ) : hint ? (
        <span className="text-xs text-muted">{hint}</span>
      ) : null}
    </div>
  );
}
