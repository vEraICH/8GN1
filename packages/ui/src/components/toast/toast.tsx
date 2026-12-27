import * as React from "react";
import * as RadixToast from "@radix-ui/react-toast";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

export const ToastProvider = RadixToast.Provider;
export const ToastClose = RadixToast.Close;

/** The one optional action a toast may carry ("Use projected dates"). A quiet
 *  hairline button in existing tokens — no new colour, no stripe. Radix closes the toast on click. */
export const ToastAction = React.forwardRef<
  React.ElementRef<typeof RadixToast.Action>,
  React.ComponentPropsWithoutRef<typeof RadixToast.Action>
>(({ className, ...props }, ref) => (
  <RadixToast.Action
    ref={ref}
    className={cn(
      "mt-2 inline-flex h-7 items-center rounded-[6px] border border-border bg-surface px-2.5 text-xs font-medium " +
        "text-foreground hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
      className,
    )}
    {...props}
  />
));
ToastAction.displayName = "ToastAction";

export const ToastViewport = React.forwardRef<
  React.ElementRef<typeof RadixToast.Viewport>,
  React.ComponentPropsWithoutRef<typeof RadixToast.Viewport>
>(({ className, ...props }, ref) => (
  <RadixToast.Viewport
    ref={ref}
    className={cn("fixed bottom-5 right-5 z-[60] flex w-80 max-w-[100vw] flex-col gap-2.5", className)}
    {...props}
  />
));
ToastViewport.displayName = "ToastViewport";

/* Dense toast: 8px radius, hairline border, overlay shadow.
   The tone reads through a leading dot (::before), not a side stripe. */
const toastVariants = cva(
  "relative rounded-[8px] border border-border bg-surface py-3 pl-7 pr-3.5 shadow-overlay " +
    "before:absolute before:left-3 before:top-[17px] before:h-2 before:w-2 before:rounded-full before:content-['']",
  {
    variants: {
      variant: {
        default: "before:bg-primary",
        ok: "before:bg-success",
        warn: "before:bg-warning",
        danger: "before:bg-danger",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface ToastProps
  extends React.ComponentPropsWithoutRef<typeof RadixToast.Root>,
    VariantProps<typeof toastVariants> {}

export const Toast = React.forwardRef<React.ElementRef<typeof RadixToast.Root>, ToastProps>(
  ({ className, variant, ...props }, ref) => (
    // `data-8gn1-toast` is the motion hook, a data attribute rather than a class so that a
    // consumer passing `className` cannot drop the entrance and exit by accident — the styling seam
    // and the motion seam are deliberately different attributes.
    <RadixToast.Root
      ref={ref}
      data-8gn1-toast=""
      className={cn(toastVariants({ variant }), className)}
      {...props}
    />
  ),
);
Toast.displayName = "Toast";

export const ToastTitle = React.forwardRef<
  React.ElementRef<typeof RadixToast.Title>,
  React.ComponentPropsWithoutRef<typeof RadixToast.Title>
>(({ className, ...props }, ref) => (
  <RadixToast.Title ref={ref} className={cn("text-sm font-medium text-foreground", className)} {...props} />
));
ToastTitle.displayName = "ToastTitle";

export const ToastDescription = React.forwardRef<
  React.ElementRef<typeof RadixToast.Description>,
  React.ComponentPropsWithoutRef<typeof RadixToast.Description>
>(({ className, ...props }, ref) => (
  <RadixToast.Description ref={ref} className={cn("text-xs text-muted", className)} {...props} />
));
ToastDescription.displayName = "ToastDescription";
