/* The look of a floating panel, in a file of its own, so that a panel can wear it without bringing the code of another. */

/** The menu's look, which the hover card shares until each has moved to the foundations. */
export const MENU_PANEL_CLASS =
  "z-50 min-w-[176px] rounded-[10px] border border-border-strong bg-surface p-1 shadow-overlay focus:outline-none";

/* Panel motion. Separate from the look, because a panel that opens has to say WHERE it came from, and that needs a
   transform-origin which each panel sets for itself. Without one it scales from its own centre and reads as unrelated
   to the control that opened it. */
export const MENU_MOTION_CLASS =
  "data-[state=open]:animate-panel-in data-[state=closed]:animate-panel-out";

/** A panel on the foundations: it floats, so it has a border and the one shadow. */
export const PANEL_CLASS =
  "z-50 min-w-48 corner-md border border-border bg-surface p-1 shadow-overlay focus:outline-none";

/** What a panel needs when the browser draws it above the page (the `popover` attribute).
 *  - The browser gives it a place in the middle, a margin and a scroll bar. Those go.
 *  - It lies in the page beside its control, so it would take over how the text around it is set. That goes too.
 *  - Closed is hidden, whatever `display` the caller gave it. It stays until its closing movement has ended, in a
 *    browser that can do that. Another closes it at once. */
export const TOP_LAYER_CLASS =
  "fixed inset-auto m-0 overflow-visible text-start text-body whitespace-normal normal-case not-italic role-default cursor-auto " +
  "data-[state=closed]:hidden transition-[display,overlay] transition-discrete duration-[var(--duration-fast)]";
