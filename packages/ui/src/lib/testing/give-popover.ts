import { act } from "@testing-library/react";

/** jsdom has no popover feature, so by itself it is the browser that lacks it. This gives it one that does what the
 *  standard says: `beforetoggle` at once and `toggle` a moment later, Escape and a press outside close the one on top,
 *  and opening one closes the others that do not hold it. One that is `manual` closes by none of these and closes no
 *  other. One whose kind changes while it is open is closed. Real browsers are asked in research/overlays. */
export function givePopover() {
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  const matches = Element.prototype.matches;
  const open: HTMLElement[] = [];
  const isAuto = (el: HTMLElement) => el.getAttribute("popover") !== "manual";
  const topAuto = () => open.filter(isAuto).at(-1);
  const tell = (el: HTMLElement, type: string, newState: string) => el.dispatchEvent(Object.assign(new Event(type), { newState }));
  const hide = (el: HTMLElement) => {
    if (!open.includes(el)) return;
    tell(el, "beforetoggle", "closed");
    open.splice(open.indexOf(el), 1);
    setTimeout(() => act(() => void tell(el, "toggle", open.includes(el) ? "open" : "closed")));
  };
  proto.showPopover = function (this: HTMLElement) {
    if (open.includes(this)) throw new Error("It is open already.");
    if (!this.hasAttribute("popover")) throw new Error("It is no popover.");
    if (isAuto(this)) for (const other of [...open]) if (isAuto(other) && !other.contains(this)) hide(other);
    tell(this, "beforetoggle", "open");
    open.push(this);
    setTimeout(() => act(() => void tell(this, "toggle", open.includes(this) ? "open" : "closed")));
  };
  proto.hidePopover = function (this: HTMLElement) {
    hide(this);
  };
  proto.getAnimations = () => [];
  const setAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name: string, value: string) {
    if (name === "popover" && this.getAttribute(name) !== value) hide(this as HTMLElement);
    setAttribute.call(this, name, value);
  };
  Element.prototype.matches = function (selector: string) {
    return selector === ":popover-open" ? open.includes(this as HTMLElement) : matches.call(this, selector);
  };
  // jsdom's own style sheet hides every popover, open or not.
  const seen = document.head.appendChild(document.createElement("style"));
  seen.textContent = "[popover] { display: block }";
  let pressed: EventTarget | null = null;
  const down = (event: Event) => void (pressed = event.target);
  const up = (event: Event) => {
    const top = topAuto();
    if (top && pressed instanceof Node && !top.contains(pressed) && !top.contains(event.target as Node)) hide(top);
  };
  const key = (event: KeyboardEvent) => void (event.key === "Escape" && topAuto() && hide(topAuto()!));
  // The browser acts after the page has heard the event, whether or not the page stopped it from going further.
  document.addEventListener("pointerdown", down, true);
  document.addEventListener("pointerup", up, true);
  const dispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event: Event) {
    const result = dispatch.call(this, event);
    if (event.type === "keydown" && !event.defaultPrevented) key(event as KeyboardEvent);
    return result;
  };
  return () => {
    for (const name of ["showPopover", "hidePopover", "getAnimations"]) delete proto[name];
    Element.prototype.matches = matches;
    Element.prototype.setAttribute = setAttribute;
    EventTarget.prototype.dispatchEvent = dispatch;
    seen.remove();
    document.removeEventListener("pointerdown", down, true);
    document.removeEventListener("pointerup", up, true);
  };
}
