export const CONTROLS = 'button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable="true"]';

/** A table's frame or a box of code that is a stop only so that the keys can scroll it. It is no control
 *  (docs/conventions/parts-that-scroll.md). */
export const SCROLL_STOP = "[data-8gn1-scroll-stop]";

/** The focus goes to the first control that takes it, with its text selected, or else to the window itself. A link is no
 *  control, and a toast that lies in the window is not its own. */
export function focusFirst(el: HTMLElement) {
  for (const control of [...el.querySelectorAll<HTMLElement>(CONTROLS), el]) {
    if (control !== el && (control.tabIndex < 0 || control.matches(SCROLL_STOP) || control.closest("[data-8gn1-toast-viewport]"))) continue;
    control.focus({ preventScroll: true });
    if (el.ownerDocument.activeElement !== control) continue;
    if (control instanceof HTMLInputElement) control.select();
    return;
  }
}
