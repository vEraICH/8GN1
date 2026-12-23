import { Button } from "../button/button";
import { Hint, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

const bell = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6 9a6 6 0 0112 0c0 6 2.5 7 2.5 7h-17S6 15 6 9zM10 20a2 2 0 004 0" />
  </svg>
);

/** `Hint` is the short way: wrap a control and give it a label. Rest the pointer on the button. */
export const hint = () => (
  <TooltipProvider>
    <div style={{ padding: "28px 8px 8px" }}>
      <Hint label="Notifications">
        <Button variant="ghost" size="icon" aria-label="Notifications" data-sample-trigger="hover">
          {bell}
        </Button>
      </Hint>
    </div>
  </TooltipProvider>
);

/** Placed below the control with `side`. */
export const below = () => (
  <TooltipProvider>
    <Hint label="Copy the link to this page" side="bottom">
      <Button variant="secondary" data-sample-trigger="hover">
        Copy link
      </Button>
    </Hint>
  </TooltipProvider>
);

/** The parts used directly, for when `Hint` does not fit. */
export const parts = () => (
  <TooltipProvider>
    <div style={{ padding: "28px 8px 8px" }}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" data-sample-trigger="hover">
            Export
          </Button>
        </TooltipTrigger>
        <TooltipContent>Download as a spreadsheet</TooltipContent>
      </Tooltip>
    </div>
  </TooltipProvider>
);
