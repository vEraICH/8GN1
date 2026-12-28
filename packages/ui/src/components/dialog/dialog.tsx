import * as React from "react";
import * as RadixDialog from "@radix-ui/react-dialog";
import { cn } from "../../lib/cn";
import { useFocusBack } from "../../lib/focus-back";

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Content>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Content>
>(({ className, children, onCloseAutoFocus, ...props }, ref) => {
  const focus = useFocusBack(onCloseAutoFocus);
  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]">{focus.before}</RadixDialog.Overlay>
      <RadixDialog.Content
        ref={ref}
        className={cn(
          // `overflow-hidden` clips children to the radius this component owns. Without it, any
          // full-bleed child with a background of its own paints square corners straight over the
          // rounded ones — which is what a dialog looks like the moment it passes `p-0` to lay its
          // own header and footer edge to edge. Three do (quick-create, create-project, the user
          // invite), so the fix belongs here rather than being remembered at each call site. It clips
          // nothing in normal flow: the box is sized by its content.
          //
          // And a dialog taller than the screen scrolls INSIDE itself (`max-h` of the visible height less a 1rem margin each side,
          // `overflow-y-auto`), so on a phone its footer buttons can always be reached. `overflow-x-hidden` keeps the rounded clip across the
          // other axis. A dialog that sits below the top (`top-[Nvh] translate-y-0`) passes its own `max-h` that also subtracts its offset.
          "fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 " +
            "overflow-y-auto overflow-x-hidden rounded-[14px] border border-border bg-surface p-5 shadow-xl focus:outline-none",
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
DialogContent.displayName = "DialogContent";

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-3 flex flex-col gap-1.5", className)} {...props} />;
}

export const DialogTitle = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Title>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Title>
>(({ className, ...props }, ref) => (
  <RadixDialog.Title
    ref={ref}
    className={cn("font-display text-lg font-semibold text-foreground", className)}
    {...props}
  />
));
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof RadixDialog.Description>,
  React.ComponentPropsWithoutRef<typeof RadixDialog.Description>
>(({ className, ...props }, ref) => (
  <RadixDialog.Description ref={ref} className={cn("text-sm text-muted", className)} {...props} />
));
DialogDescription.displayName = "DialogDescription";

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-5 flex justify-end gap-2", className)} {...props} />;
}
