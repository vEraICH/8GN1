import * as React from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { cn } from "../../lib/cn";
import { useFocusBack } from "../../lib/focus-back";

// A large centered modal — near-fullscreen, for content panels (e.g. a detail view).
// Built on Radix Dialog so it inherits focus-trap, ESC-to-close, scroll-lock, and aria wiring; it's
// the big sibling of Dialog (which stays for small confirm-style prompts). Feature shells drive
// `open`/`onOpenChange`; the scale+fade motion is the DS animate-modal utilities (theme.css), and
// Radix's Presence keeps the content mounted through the exit animation so both directions animate.
// Height HUGS content: a `max-h` cap (not a fixed `h`) so a sparse item shrinks to its
// content instead of stranding a tall white void below; when content exceeds the cap the flex body
// scrolls. Width stays fixed — a jumping modal width on each item would be worse than a little slack.

export const Modal = RadixDialog.Root;
export const ModalTrigger = RadixDialog.Trigger;
export const ModalClose = RadixDialog.Close;

export const ModalContent = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Content>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Content>
>(({ className, children, onCloseAutoFocus, ...props }, ref) => {
  const focus = useFocusBack(onCloseAutoFocus);
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out">{focus.before}</RadixDialog.Overlay>
      <RadixDialog.Content
        ref={ref}
        className={cn(
          "fixed left-1/2 top-1/2 z-50 flex w-[min(1100px,94vw)] max-h-[min(88vh,900px)] " +
            "-translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[16px] border border-border " +
            "bg-surface shadow-overlay focus:outline-none " +
            "data-[state=open]:animate-modal-in data-[state=closed]:animate-modal-out",
          className,
        )}
        {...props}
        onCloseAutoFocus={focus.onCloseAutoFocus}
      >
        {children}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
});
ModalContent.displayName = "ModalContent";

export const ModalTitle = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Title>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Title>
>(({ className, ...props }, ref) => (
  <RadixDialog.Title
    ref={ref}
    className={cn("font-display text-base font-semibold text-foreground", className)}
    {...props}
  />
));
ModalTitle.displayName = "ModalTitle";

export const ModalDescription = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Description>
>(({ className, ...props }, ref) => (
  <RadixDialog.Description ref={ref} className={cn("text-sm text-muted", className)} {...props} />
));
ModalDescription.displayName = "ModalDescription";
