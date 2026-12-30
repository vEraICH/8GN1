import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { show } from "./modal";
import { giveDialog } from "./testing/give-dialog";
import { givePopover } from "./testing/give-popover";

/* What `show()` does about the panels that `showModal()` closes. Safari's engine closes them and fires nothing; the others
   fire. Real browsers are asked in screenshots/popover-unseen.spec.ts, and the workflow runs only one of the three. */

let gone: (() => void)[] = [];
/** This browser's `showModal()` closes each open panel that does not hold the window. `aloud` is Chromium's and Firefox's way. */
function browser(aloud: boolean) {
  const showModal = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    for (const panel of document.querySelectorAll<HTMLElement>('[popover="auto"]')) if (panel.matches(":popover-open") && !panel.contains(this)) panel.hidePopover();
    showModal.call(this);
  };
  // Safari's way: what the made-up popover fires is kept back. It has no `oldState`, and what `show()` says has one.
  const hush = (event: Event) => void (aloud || (event as ToggleEvent).oldState || event.stopImmediatePropagation());
  for (const type of ["beforetoggle", "toggle"]) document.addEventListener(type, hush, true);
  return () => {
    HTMLDialogElement.prototype.showModal = showModal;
    for (const type of ["beforetoggle", "toggle"]) document.removeEventListener(type, hush, true);
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  gone = [givePopover(), giveDialog()];
});
afterEach(() => {
  for (const end of gone.reverse()) end();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

function draw(aloud: boolean) {
  gone.push(browser(aloud));
  document.body.innerHTML = `<div popover="auto" id="outer"><dialog><input id="first"><div popover="auto" id="inner"><input id="field"></div></dialog></div><div popover="auto" id="beside"><div popover="auto" id="nested"></div></div><div popover="manual" id="hint"></div>`;
  const el = (id: string) => document.getElementById(id)!;
  const heard: string[] = [];
  for (const id of ["outer", "inner", "beside", "nested", "hint"]) el(id).addEventListener("toggle", (event) => heard.push(`${id} ${(event as ToggleEvent).newState}`));
  return { el, heard, dialog: document.querySelector("dialog")! };
}
const isOpen = (el: HTMLElement) => el.matches(":popover-open");

test("a panel in the window is shown again, also with the focus that was in it", () => {
  for (const aloud of [true, false]) {
    const { el, dialog } = draw(aloud);
    dialog.setAttribute("open", "");
    el("inner").showPopover();
    el("field").focus();
    show(dialog, el("field"));
    expect(isOpen(el("inner"))).toBe(true);
    expect(document.activeElement).toBe(el("field"));
  }
});

test("a panel outside is told that it has closed where the browser does not tell it, and once where it does", () => {
  for (const aloud of [true, false]) {
    const { el, heard, dialog } = draw(aloud);
    el("beside").showPopover();
    vi.runAllTimers();
    heard.length = 0;
    show(dialog, null);
    // Not in the same moment, as a browser does not either: this runs inside an effect of React.
    expect(heard).toEqual([]);
    vi.runAllTimers();
    expect(heard).toEqual(["beside closed"]);
    expect(isOpen(el("beside"))).toBe(false);
  }
});

test("a panel in a panel outside is told before the one around it, which may take it along when it goes", () => {
  const { el, heard, dialog } = draw(false);
  el("beside").showPopover();
  el("nested").showPopover();
  vi.runAllTimers();
  heard.length = 0;
  show(dialog, null);
  vi.runAllTimers();
  expect(heard).toEqual(["nested closed", "beside closed"]);
});

test("a panel outside that is shown again meanwhile, or taken away, is told nothing", () => {
  for (const then of ["shown", "removed"]) {
    const { el, dialog } = draw(false);
    const beside = el("beside");
    // What `show()` says of its own has an `oldState`, which the made-up browser leaves out.
    const said = vi.fn();
    beside.addEventListener("toggle", (event) => (event as ToggleEvent).oldState && said());
    beside.showPopover();
    vi.runAllTimers();
    show(dialog, null);
    if (then === "shown") beside.showPopover();
    else beside.remove();
    vi.runAllTimers();
    expect(said).not.toHaveBeenCalled();
    for (const end of gone.splice(2)) end();
    document.body.innerHTML = "";
  }
});

test("a field of the window that has the focus keeps it, also when a panel is around the window", () => {
  const { el, dialog } = draw(false);
  el("outer").showPopover();
  dialog.setAttribute("open", "");
  el("first").focus();
  const left = vi.fn();
  el("first").addEventListener("blur", left);
  show(dialog, el("first"));
  expect(document.activeElement).toBe(el("first"));
  expect(left).not.toHaveBeenCalled();
});
