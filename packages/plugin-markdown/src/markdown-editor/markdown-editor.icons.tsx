import * as React from "react";
import { cn } from "@8gn1/ui";

// The editor's own drawings, so that the plug-in needs no icon package. Each is decoration: the button or the menu entry
// around it has the name.

const icon = (path: string, extra?: string) =>
  function Icon() {
    return (
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("size-4 shrink-0", extra)}>
        <path d={path} />
      </svg>
    );
  };

/** A drawing that has a side is turned over where the text runs from the right. */
const SIDED = "rtl:-scale-x-100";

export const BoldIcon = icon("M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z");
export const ItalicIcon = icon("M11 5h7M6 19h7M14 5l-4 14");
export const CodeIcon = icon("M9 7l-5 5 5 5M15 7l5 5-5 5");
export const LinkIcon = icon("M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1");
export const BulletsIcon = icon("M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", SIDED);
export const NumbersIcon = icon("M10 6h10M10 12h10M10 18h10M4 4.5h1.2V9M3.5 14.5h3M3.5 14.5c0-1.6 3-1.6 3 0M6.5 14.5l-3 4h3", SIDED);
export const PlusIcon = icon("M12 5v14M5 12h14");
export const MoreIcon = icon("M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0");
export const HeadingIcon = icon("M6 5v14M18 5v14M6 12h12");
export const QuoteIcon = icon("M5 5v14M10 8h9M10 12h9M10 16h5", SIDED);
export const CodeBlockIcon = icon("M3 5h18v14H3zM10 9l-3 3 3 3M14 9l3 3-3 3");
export const TableIcon = icon("M3 5h18v14H3zM3 10h18M3 14.5h18M12 5v14");
export const TasksIcon = icon("M3 7l2 2 3-4M3 16l2 2 3-4M12 7h9M12 16h9", SIDED);
