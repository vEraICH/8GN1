import * as React from "react";
import { cn } from "@8gn1/ui";

// The editor's own drawings, so that the plug-in needs no icon package. Each is decoration: the button or the menu entry
// around it has the name.
// A path holds curves and no arc (`a` or `A`): a browser turns an arc into curves with the mathematics of its machine, and
// two machines round the last digit differently. Then the pictures differ from one machine to the next.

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

export const BoldIcon = icon("M7 5h6C14.933 5 16.5 6.567 16.5 8.5C16.5 10.433 14.933 12 13 12H7zM7 12h7C15.933 12 17.5 13.567 17.5 15.5C17.5 17.433 15.933 19 14 19H7z");
export const ItalicIcon = icon("M11 5h7M6 19h7M14 5l-4 14");
export const CodeIcon = icon("M9 7l-5 5 5 5M15 7l5 5-5 5");
export const LinkIcon = icon("M10 14C10.759 14.861 11.852 15.354 13 15.354C14.148 15.354 15.241 14.861 16 14l3-3C20.657 9.343 20.657 6.657 19 5C17.343 3.343 14.657 3.343 13 5l-1 1M14 10C13.241 9.139 12.148 8.646 11 8.646C9.852 8.646 8.759 9.139 8 10l-3 3C3.343 14.657 3.343 17.343 5 19C6.657 20.657 9.343 20.657 11 19l1-1");
export const BulletsIcon = icon("M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", SIDED);
export const NumbersIcon = icon("M10 6h10M10 12h10M10 18h10M4 4.5h1.2V9M3.5 14.5h3M3.5 14.5c0-1.6 3-1.6 3 0M6.5 14.5l-3 4h3", SIDED);
export const PlusIcon = icon("M12 5v14M5 12h14");
export const MoreIcon = icon("M4 12C4 12.552 4.448 13 5 13C5.552 13 6 12.552 6 12C6 11.448 5.552 11 5 11C4.448 11 4 11.448 4 12M11 12C11 12.552 11.448 13 12 13C12.552 13 13 12.552 13 12C13 11.448 12.552 11 12 11C11.448 11 11 11.448 11 12M18 12C18 12.552 18.448 13 19 13C19.552 13 20 12.552 20 12C20 11.448 19.552 11 19 11C18.448 11 18 11.448 18 12");
export const HeadingIcon = icon("M6 5v14M18 5v14M6 12h12");
export const QuoteIcon = icon("M5 5v14M10 8h9M10 12h9M10 16h5", SIDED);
export const CodeBlockIcon = icon("M3 5h18v14H3zM10 9l-3 3 3 3M14 9l3 3-3 3");
export const TableIcon = icon("M3 5h18v14H3zM3 10h18M3 14.5h18M12 5v14");
export const TasksIcon = icon("M3 7l2 2 3-4M3 16l2 2 3-4M12 7h9M12 16h9", SIDED);
