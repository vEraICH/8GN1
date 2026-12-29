"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { usePhone } from "../../lib/use-phone";
import { Button } from "../button/button";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { ModeMark } from "../mode-mark/mode-mark";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { Hint } from "../tooltip/tooltip";

/** lucide's Settings, inlined: this package carries no icon dependency. */
function Gear({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

/**
 * A screen's settings behind one gear, with the mode beside it: a panel under the gear, or a sheet at the
 * bottom of a phone. The gear's name says which screen and which mode. Fill it with {@link SettingsSwitch} and
 * {@link SettingsAction}; warnings never go in here, because a closed gear hides them.
 */
export function ScreenSettings({ label, advanced, open, onOpenChange, children, footer }: {
  label: string;
  advanced: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const phone = usePhone();
  const gearRef = React.useRef<HTMLButtonElement>(null);
  const gear = (
    <Button
      ref={gearRef}
      variant="ghost"
      size="lg"
      aria-label={`${label}. ${advanced ? "Advanced" : "Simple"} mode`}
      {...(phone ? { onClick: () => onOpenChange(true), "aria-haspopup": "dialog" as const, "aria-expanded": open } : {})}
      className={cn("shrink-0 gap-2 px-2 max-sm:h-[44px]", open && "bg-hover text-foreground")}
    >
      <ModeMark advanced={advanced} />
      <Gear className="h-4 w-4 max-sm:h-5 max-sm:w-5" />
    </Button>
  );
  if (phone) {
    return (
      <>
        {gear}
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent
            aria-describedby={undefined}
            // The gear is no trigger of the sheet's, and Safari does not give the focus to a button that is pressed: hand it back to the gear.
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              gearRef.current?.focus();
            }}
            className="bottom-0 top-auto w-full max-w-none translate-y-0 rounded-b-none p-2 pb-4"
          >
            <DialogTitle className="px-3 pb-1 pt-2 text-base">{label}</DialogTitle>
            {children}
            {footer}
            <div className="px-3 pt-2">
              <Button variant="secondary" className="h-[44px] w-full text-[16px]" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <Hint label={open ? "" : label}>
        <span>
          <PopoverTrigger asChild>{gear}</PopoverTrigger>
        </span>
      </Hint>
      <PopoverContent align="end" className="w-[304px]" aria-label={label}>
        <p className="px-2 pb-1 pt-1.5 text-sm font-semibold text-foreground">{label}</p>
        {children}
        {footer}
      </PopoverContent>
    </Popover>
  );
}
