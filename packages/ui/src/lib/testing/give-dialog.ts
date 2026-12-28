/** jsdom knows the element `dialog`, and cannot open it over the page. This gives it `showModal()`, as the standard says:
 *  it opens a closed one only, and sends the focus to the element with `autofocus`, or else to the first that can take it.
 *  `closeByBrowser` is what the browser does when nobody stops it. Real browsers are asked in research/overlays. */
export function giveDialog() {
  const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  const before = new WeakMap<HTMLElement, Element | null>();
  proto.showModal = function (this: HTMLDialogElement) {
    if (this.hasAttribute("open")) throw new Error("It is open already.");
    if (!this.isConnected) throw new Error("It is not in the page.");
    before.set(this, document.activeElement);
    this.setAttribute("open", "");
    if (this.inert) return (document.activeElement as HTMLElement | null)?.blur();
    (this.querySelector<HTMLElement>("[autofocus]") ?? this.querySelector<HTMLElement>("a[href], button, input, [tabindex]") ?? this).focus();
  };
  return () => void delete proto.showModal;
}
export function closeByBrowser(el: HTMLDialogElement) {
  el.removeAttribute("open");
  el.dispatchEvent(new Event("close"));
}
