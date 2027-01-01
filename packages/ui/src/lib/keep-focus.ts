import { stopsIn } from "./toast-frame";

/* Where the focus goes when what had it, or what was opened beside it, is no longer there for it. */

/** What a person can choose with a press. Safari gives most of these no focus. */
const CHOICES = 'button, a[href], input, select, textarea, label, summary, [tabindex], [contenteditable="true"]';

/** A dialog, also a popover's panel, the drawer of a shell, and a dialog's body, which is a stop only so that the keys
 *  scroll it: what is around a button, and no place that a person chooses. */
const WINDOWS = 'dialog, [role="dialog"], [role="alertdialog"], [data-8gn1-shell-drawer] > [tabindex], [data-8gn1-dialog-body]';
export const windowAround = (it: Element, button: HTMLElement | null) => it.matches(WINDOWS) && it.contains(button);

/** A press beside a panel, on nothing, while its button is in a dialog. The person has chosen no new place, and the focus
 *  would lie on the dialog: the Tab key would start at its top. On the page itself the focus is left alone. */
export function onNothing(target: EventTarget | null, button: HTMLElement | null) {
  if (!(target instanceof Element) || !button?.closest(WINDOWS)) return false;
  // Words that a person has just selected stay selected. Safari lets go of them when a button gets the focus.
  if (target.ownerDocument.getSelection()?.isCollapsed === false) return false;
  const choice = target.closest(`${CHOICES}, ${WINDOWS}`);
  // A row or a tab's panel around the button can take the focus, and a person who presses it has chosen it.
  return !choice || windowAround(choice, button);
}

/** On each window that the focus can be left on, while it is watched. */
const BOX = "data-8gn1-focus-box";
/** An open menu looks after its own focus. */
const BOXES = `[${BOX}], [data-8gn1-dropdown-menu-content][data-state="open"]`;

const watched = new Set<() => void>();
/** A window over these has closed: what had the focus in one of them may have gone meanwhile. */
export const lookAgain = () => watched.forEach((look) => look());

/** Can the control still have the focus? Where nothing is drawn at all, as in a test without layout, each counts as drawn. */
function usable(control: HTMLElement, box: HTMLElement) {
  if (!control.isConnected || control.matches(":disabled")) return false;
  // Only in the window: a modal dialog is alive also where the page around it is inert.
  const off = control.closest("[hidden], [inert]");
  if (off && box.contains(off)) return false;
  if (getComputedStyle(control).visibility === "hidden") return false;
  // Never drawn, and the focus is there all the same: a control in a canvas, and an area of a map.
  if (control.matches("canvas *, area")) return true;
  // A client's own element may have no box itself (`display: contents`), and the field with the focus is in its shadow root.
  let drawn: Element = control;
  while (drawn.parentElement && getComputedStyle(drawn).display === "contents") drawn = drawn.parentElement;
  return drawn.getClientRects().length > 0 || box.getClientRects().length === 0;
}

/** While a dialog, a popover's panel or a drawer is open: when the control that has the focus goes away, is hidden or is
 *  switched off, the focus goes to the window itself, and not to the page (#454). The next Tab goes on from where the
 *  control stood. An app that puts the focus somewhere in the same moment wins: we look a frame later.
 *
 *  It needs to watch: Firefox and Safari tell nobody when what has the focus is taken out, and no event says that a
 *  control was switched off. What it costs: after a change in the window, one look in the next frame at the one control.
 *
 *  Returns the function that ends it. */
export function keepFocus(box: HTMLElement) {
  const page = box.ownerDocument;
  const view = page.defaultView!;
  let last: HTMLElement | null = null;
  // Where it stands, or stood: a range stays at its place in the page when what it held is taken out.
  const place = page.createRange();
  /** We have put the focus on the window, and nothing else has had it since. */
  let fell = false;
  let frame = 0;
  let later: ReturnType<typeof setTimeout> | undefined;

  const remember = (target: EventTarget | null) => {
    if (target === box || !(target instanceof HTMLElement) || !box.contains(target)) return;
    last = target;
    place.selectNode(target);
    fell = false;
  };
  const look = () => {
    frame = 0;
    later = undefined;
    if (!last) return;
    const at = page.activeElement;
    if (at && at !== page.body && at !== page.documentElement && at !== last) return;
    // Still on the page with a control that can have it: somebody has taken the focus from it on purpose.
    if (usable(last, box)) return;
    // The window that is left, around where it stood: only that one acts.
    const stood = place.startContainer;
    const around = (stood instanceof Element ? stood : stood.parentElement)?.closest(BOXES);
    if (around !== box) return;
    box.focus({ preventScroll: true });
    fell = page.activeElement === box;
  };
  const soon = () => {
    if (!last || frame || later !== undefined) return;
    // After the frame: by then the app has had its turn, and the browser has done what it does by itself.
    frame = view.requestAnimationFrame(() => (later = setTimeout(look)));
  };
  const focused = (event: FocusEvent) => remember(event.target);
  // A browser may say that the focus has gone, also where nothing in the page has changed: a stylesheet hid the control.
  const left = ({ relatedTarget }: FocusEvent) => void (relatedTarget || soon());
  // A press beside the window, on what lies under it or around it: the person has left, and what goes now is no loss. A
  // window that lies over this one is not beside it: what the focus came from is kept until that one has closed.
  const beside = ({ target }: Event) => {
    if (target instanceof Element && !box.contains(target) && target.closest("dialog") === box.closest("dialog")) last = null;
  };
  // A press on nothing in the window sends the focus to it. The person has chosen that place, and Tab goes on from there.
  const pressed = () => {
    if (page.activeElement === box) {
      last = null;
      fell = false;
    }
  };
  // From the window itself, Tab goes on from where the control stood. A browser would start at the top.
  const tab = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || event.defaultPrevented || event.target !== box || !last || !(fell || !usable(last, box))) return;
    // Of radios with one name the Tab key knows the chosen one only.
    const passed = (stop: HTMLElement) => stop instanceof HTMLInputElement && stop.type === "radio" && !stop.checked && [...box.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked')].some((it) => it.name === stop.name);
    const stops = stopsIn(box).filter((stop) => !passed(stop));
    const to = event.shiftKey ? stops.filter((stop) => place.comparePoint(stop, 0) < 0).at(-1) : stops.find((stop) => place.comparePoint(stop, 0) > 0);
    // Nothing that way: the browser goes on as it would.
    if (!to) return;
    event.preventDefault();
    to.focus();
  };

  box.setAttribute(BOX, "");
  remember(page.activeElement);
  box.addEventListener("focusin", focused);
  box.addEventListener("focusout", left);
  box.addEventListener("mouseup", pressed);
  box.addEventListener("keydown", tab);
  page.addEventListener("pointerdown", beside, true);
  const changes = new MutationObserver(soon);
  changes.observe(box, { subtree: true, childList: true, attributes: true });
  watched.add(soon);
  return () => {
    watched.delete(soon);
    changes.disconnect();
    view.cancelAnimationFrame(frame);
    clearTimeout(later);
    box.removeAttribute(BOX);
    box.removeEventListener("focusin", focused);
    box.removeEventListener("focusout", left);
    box.removeEventListener("mouseup", pressed);
    box.removeEventListener("keydown", tab);
    page.removeEventListener("pointerdown", beside, true);
  };
}
