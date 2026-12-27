import * as React from "react";
import { cn } from "../../lib/cn";

/** One drawing for both modes (lucide's Layers, top layer filled; inlined, as every icon in this package): the lower layers are
 *  faded in Simple and full in Advanced. A lone layer was tried and reads as "<>" at 14px. */
function LayersMark({ all, ...props }: React.SVGProps<SVGSVGElement> & { all: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path fill="currentColor" d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" />
      <path opacity={all ? 1 : 0.4} d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" />
      <path opacity={all ? 1 : 0.4} d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" />
    </svg>
  );
}

/** Simple (top layer only) or Advanced (all three). Always an icon AND a word, so it never rests on color
 *  or on knowing the icon. */
export function ModeMark({ advanced, className }: { advanced: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium max-sm:text-sm", advanced ? "text-accent-text" : "text-muted", className)}>
      <LayersMark all={advanced} aria-hidden className="h-3.5 w-3.5 max-sm:h-4 max-sm:w-4" />
      {advanced ? "Advanced" : "Simple"}
    </span>
  );
}
