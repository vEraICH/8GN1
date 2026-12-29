/* The look of a floating panel, in a file of its own, so that a panel can wear it without bringing the code of another. */

/* Panel motion. Separate from the look, because a panel that opens has to say WHERE it came from, and that needs a
   transform-origin which each panel sets for itself. Without one it scales from its own centre and reads as unrelated
   to the control that opened it. */
export const MENU_MOTION_CLASS =
  "data-[state=open]:animate-panel-in data-[state=closed]:animate-panel-out";

/** A panel on the foundations: it floats, so it has a border and the one shadow. */
export const PANEL_CLASS =
  "z-50 min-w-48 corner-md border border-border bg-surface p-1 shadow-overlay focus:outline-none";
/** The same, under the name that clients know. */
export const MENU_PANEL_CLASS = PANEL_CLASS;

/** What `fitPanel` writes on a panel, and what stood there before. */
const FITTED = ["min-width", "max-width", "max-height", "overflow", "overscroll-behavior", "overflow-wrap"];
const before = new WeakMap<HTMLElement, string[]>();

/** No panel is larger than the window, whatever least or greatest size its classes give it: with large text on a phone, the
 *  least width of a menu is wider than the screen. One that is larger is given the size there is, and scrolls in it. One that
 *  fits keeps its classes untouched. `height` is left out for a panel that limits its own height.
 *  A word that is longer than its panel is wide is broken. Only there: said of every panel, it would also let a table or a
 *  row squeeze a word that had room. */
export function fitPanel(panel: HTMLElement, width: number, height?: number) {
  const { style } = panel;
  const was = before.get(panel);
  if (was) FITTED.forEach((name, i) => style.setProperty(name, was[i]!));
  before.delete(panel);
  const wide = panel.offsetWidth > width;
  // Its own numbers, kept before anything is written.
  const own = FITTED.map((name) => style.getPropertyValue(name));
  if (wide) style.minWidth = style.maxWidth = `${width}px`;
  const long = panel.scrollWidth > panel.clientWidth;
  if (long) style.overflowWrap = "anywhere";
  // Asked after the width: narrower text is taller.
  const tall = height !== undefined && panel.offsetHeight > height;
  if (tall) style.maxHeight = `${height}px`;
  if (!wide && !long && !tall) return;
  before.set(panel, own);
  if (!wide && !tall) return;
  style.overflow = "auto";
  style.overscrollBehavior = "contain";
}

/** What a panel needs when the browser draws it above the page (the `popover` attribute).
 *  - The browser gives it a place in the middle, a margin and a scroll bar. Those go.
 *  - It lies in the page beside its control, so it would take over how the text around it is set. That goes too.
 *  - Closed is hidden, whatever `display` the caller gave it. It stays until its closing movement has ended, in a
 *    browser that can do that. Another closes it at once. */
export const TOP_LAYER_CLASS =
  "fixed inset-auto m-0 overflow-visible text-start text-body whitespace-normal normal-case not-italic role-default cursor-auto " +
  "data-[state=closed]:hidden transition-[display,overlay] transition-discrete duration-[var(--duration-fast)]";
