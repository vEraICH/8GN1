import { afterEach, describe, expect, it, vi } from "vitest";
import { keepFocus, lookAgain } from "./keep-focus";

// What the browser tests cannot show: a browser that says nothing when the control that has the focus is switched off or
// taken away, as older Safaris do for a disabled button. jsdom says nothing either. The rest is in
// screenshots/dialog-focus.spec.ts.
let end = () => {};
afterEach(() => {
  end();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

/** Longer than the frame and the task that `keepFocus` waits. */
const later = () => new Promise((done) => setTimeout(done, 60));

function open() {
  document.body.innerHTML = '<div tabindex="-1"><button>Save</button></div>';
  const box = document.body.firstElementChild as HTMLElement;
  end = keepFocus(box);
  const button = box.querySelector("button")!;
  button.focus();
  return { box, button };
}

describe("a browser that says nothing", () => {
  it.each(["disabled", "hidden", "inert"])("leaves the focus on the window when the control gets %s", async (name) => {
    const { box, button } = open();
    button.setAttribute(name, "");
    await later();
    expect(document.activeElement).toBe(box);
  });

  it("leaves it there when the control is taken away", async () => {
    const { box, button } = open();
    button.remove();
    await later();
    expect(document.activeElement).toBe(box);
  });

  it("does nothing when something else changes", async () => {
    const { button } = open();
    button.setAttribute("title", "Saves it");
    await later();
    expect(document.activeElement).toBe(button);
  });

  // A modal dialog lives on in a page that another library has made inert, and the person in it may be writing.
  it("does nothing when the page around the window is inert", async () => {
    const { button } = open();
    document.body.setAttribute("inert", "");
    button.setAttribute("title", "Saves it");
    await later();
    document.body.removeAttribute("inert");
    expect(document.activeElement).toBe(button);
  });

  it("does nothing once it has ended", async () => {
    const { box, button } = open();
    end();
    button.remove();
    await later();
    expect(document.activeElement).not.toBe(box);
  });

  it("leaves nothing behind once it has ended", () => {
    const calls = (on: "addEventListener" | "removeEventListener") => vi.spyOn(EventTarget.prototype, on).mock.calls;
    const [came, went] = [calls("addEventListener"), calls("removeEventListener")];
    open();
    expect(came).toHaveLength(5);
    end();
    expect(went).toEqual(came);
    // A window over it that closes now asks it no more.
    const asked = vi.spyOn(window, "requestAnimationFrame");
    lookAgain();
    expect(asked).not.toHaveBeenCalled();
  });
});
