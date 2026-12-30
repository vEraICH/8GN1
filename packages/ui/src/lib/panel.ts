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

/** What `fitPanel` has written on a panel: for each name what stood there before, and what it wrote. */
const fitted = new WeakMap<HTMLElement, Map<string, [was: string, ours: string]>>();
/** Has it written anything on this panel? */
export const isFitted = (panel: HTMLElement) => fitted.has(panel);

/** No panel is larger than the window, whatever least or greatest size its classes give it: with large text on a phone, the
 *  least width of a menu is wider than the screen. One that is larger is given the size there is, and scrolls in it. One that
 *  fits keeps its classes untouched. `height` is left out for a panel that limits its own height.
 *  A word that is longer than its panel is wide is broken. Only there: said of every panel, it would also let a table or a
 *  row squeeze a word that had room. A `list` is a menu or the like: words in rows, and nothing else. */
export function fitPanel(panel: HTMLElement, width: number, { height, list }: { height?: number; list?: boolean } = {}) {
  const { style } = panel;
  // Back to what stood there. What the client has written since then is newer, and stays.
  fitted.get(panel)?.forEach(([was, ours], name) => style.getPropertyValue(name) === ours && style.setProperty(name, was));
  fitted.delete(panel);
  const written = new Map<string, [string, string]>();
  const write = (name: string, value: string) => {
    const was = written.get(name)?.[0] ?? style.getPropertyValue(name);
    style.setProperty(name, value);
    written.set(name, [was, style.getPropertyValue(name)]);
  };
  const wide = panel.offsetWidth > width;
  if (wide) for (const name of ["min-width", "max-width"]) write(name, `${width}px`);
  const long = () => panel.scrollWidth > panel.clientWidth;
  if (long()) {
    write("overflow-wrap", "break-word");
    // That breaks a word in a text, and not one in a row, which is as wide as its words. `anywhere` does, but it breaks every
    // word of a table down to its letters, and of whatever a client lets scroll sideways. Those stay as wide as they are.
    const scrolls = !list && /auto|scroll/.test(getComputedStyle(panel).overflowX);
    if (long() && !scrolls && !panel.querySelector("table")) write("overflow-wrap", "anywhere");
  }
  // Asked after the width: narrower text is taller.
  const tall = height !== undefined && panel.offsetHeight > height;
  if (tall) write("max-height", `${height}px`);
  // Each side by itself: a client may have written only one of the two.
  if (wide || tall) for (const side of ["x", "y"]) (write(`overflow-${side}`, "auto"), write(`overscroll-behavior-${side}`, "contain"));
  if (written.size) fitted.set(panel, written);
}

/** What a panel needs when the browser draws it above the page (the `popover` attribute).
 *  - The browser gives it a place in the middle, a margin and a scroll bar. Those go.
 *  - It lies in the page beside its control, so it would take over how the text around it is set. That goes too.
 *  - Closed is hidden, whatever `display` the caller gave it. It stays until its closing movement has ended, in a
 *    browser that can do that. Another closes it at once. */
export const TOP_LAYER_CLASS =
  "fixed inset-auto m-0 overflow-visible text-start text-body whitespace-normal normal-case not-italic role-default cursor-auto " +
  "data-[state=closed]:hidden transition-[display,overlay] transition-discrete duration-[var(--duration-fast)]";
