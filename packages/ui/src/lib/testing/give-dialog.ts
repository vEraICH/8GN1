/** jsdom knows the element `dialog`, and cannot open it over the page. This gives it `showModal()`, as the standard says:
 *  it opens a closed one only, and sends the focus to the element with `autofocus`, or else to the first that can take it.
 *  `closeByBrowser` is what the browser does when nobody stops it. Real browsers are asked in research/overlays. */
export function giveDialog() {
  const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  const modal: Element[] = []; // In the order they opened.
  proto.showModal = function (this: HTMLDialogElement) {
    if (this.hasAttribute("open")) throw new Error("It is open already.");
    if (!this.isConnected) throw new Error("It is not in the page.");
    modal.push(this);
    this.setAttribute("open", "");
    if (this.inert) return (document.activeElement as HTMLElement | null)?.blur();
    (this.querySelector<HTMLElement>("[autofocus]") ?? this.querySelector<HTMLElement>("a[href], button, input, [tabindex]") ?? this).focus();
  };
  // What lies beside the window on top is dead, so it cannot take the focus.
  const own = HTMLElement.prototype.focus;
  const now = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "focus")!;
  const focus = function (this: HTMLElement, ...args: [FocusOptions?]) {
    const top = modal.filter((el) => el.isConnected && el.hasAttribute("open")).at(-1);
    if (!top || top.contains(this)) own.apply(this, args);
  };
  Object.defineProperty(HTMLElement.prototype, "focus", { configurable: true, get: () => focus });
  return () => {
    delete proto.showModal;
    Object.defineProperty(HTMLElement.prototype, "focus", now);
  };
}
export function closeByBrowser(el: HTMLDialogElement) {
  el.removeAttribute("open");
  el.dispatchEvent(new Event("close"));
}
