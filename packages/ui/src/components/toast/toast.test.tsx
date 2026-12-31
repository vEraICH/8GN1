import * as React from "react";
import { act, configure, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { giveDialog } from "../../lib/testing/give-dialog";
import { givePopover } from "../../lib/testing/give-popover";
import { Banner } from "../banner/banner";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { Toast, ToastAction, ToastClose, ToastDescription, type ToastProps, ToastProvider, ToastTitle, ToastViewport, type ToastViewportProps } from "./toast";

// As every developer runs it: React does each effect twice when a part comes.
beforeAll(() => configure({ reactStrictMode: true }));
afterAll(() => configure({ reactStrictMode: false }));

let take = () => {};
beforeEach(() => {
  take = givePopover();
  vi.useFakeTimers();
});
afterEach(() => {
  act(() => vi.runOnlyPendingTimers());
  vi.useRealTimers();
  take();
});

interface One extends ToastProps {
  name: string;
  undo?: () => void;
  more?: string;
}
const Message = ({ name, undo, more, ...props }: One) => (
  <Toast aria-label={name} {...props}>
    <ToastTitle>{name}</ToastTitle>
    {more ? <ToastDescription>{more}</ToastDescription> : null}
    {undo ? (
      <ToastAction altText="Undo it in the list" onClick={undo}>
        Undo {name}
      </ToastAction>
    ) : null}
    <ToastClose>Dismiss {name}</ToastClose>
  </Toast>
);
const Page = ({ toasts, children, viewport }: { toasts: One[]; children?: React.ReactNode; viewport?: ToastViewportProps }) => (
  <ToastProvider>
    <button type="button">Before</button>
    {children}
    {toasts.map((one) => (
      <Message key={one.name} {...one} />
    ))}
    <ToastViewport {...viewport} />
  </ToastProvider>
);
const three: One[] = [{ name: "First" }, { name: "Second" }, { name: "Third" }];

const toast = (name: string) => [...document.querySelectorAll<HTMLElement>("[data-8gn1-toast]")].find((el) => el.getAttribute("aria-label") === name) ?? null;
const names = () => [...document.querySelectorAll("[data-8gn1-toast]")].map((el) => el.getAttribute("aria-label"));
const region = () => document.querySelector<HTMLElement>("[data-8gn1-toast-viewport]")!;
const pile = () => region().querySelectorAll("ol")[1]!;
const isOpen = () => pile().hasAttribute("data-open");
const button = (name: string) => [...document.querySelectorAll("button")].find((el) => el.textContent === name)!;
const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));
/** It has left, its movement too. jsdom never says that a movement ended. */
const left = () => pass(400);
const pointer = (el: Element | Document, type: string, { pointerType = "mouse", clientX = 0, clientY = 0, isPrimary = true } = {}) => {
  const event = new MouseEvent(type, { bubbles: !/enter|leave/.test(type), cancelable: true, clientX, clientY });
  for (const [key, value] of Object.entries({ pointerType, isPrimary, pointerId: 1 })) Object.defineProperty(event, key, { value });
  fireEvent(el, event);
};
const tap = (el: Element) => {
  pointer(el, "pointerdown", { pointerType: "touch" });
  pointer(el, "pointerup", { pointerType: "touch" });
  fireEvent.click(el);
};
const press = (key: string, more = {}) => fireEvent.keyDown(document.activeElement ?? document.body, { key, code: key, ...more });
const settled = () => act(async () => void (await Promise.resolve()));
const heard = (how: "polite" | "assertive") => document.querySelector(`[aria-live="${how}"]`)!.textContent;

describe("Toast, its look", () => {
  // With forced colours the tone's drawing stands where the dot did. It is the `Banner`'s of the same meaning, both from
  // lib/tone-sign.tsx, and this holds them alike. The browser test says that it is seen only there.
  it.each([
    ["default", "neutral"],
    ["ok", "success"],
    ["warn", "warning"],
    ["danger", "danger"],
  ] as const)("has the drawing of its tone: %s", (variant, tone) => {
    const shapes = (svg: Element) => [...svg.children].map((shape) => shape.outerHTML);
    const banner = render(<Banner tone={tone}>Late</Banner>);
    const theirs = shapes(banner.container.querySelector("svg")!);
    banner.unmount();
    render(
      <ToastProvider>
        <Toast variant={variant}>
          <ToastTitle>Late</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    const sign = document.querySelector("[data-8gn1-toast] > div > svg")!;
    expect(shapes(sign)).toEqual(theirs);
    expect(sign).toHaveAttribute("aria-hidden", "true");
    expect(sign).toHaveClass("hidden", "forced-colors:block");
  });

  it("stands on the foundations, with its tone in a dot", () => {
    render(<Page toasts={[{ name: "Saved", variant: "ok", undo: () => {}, more: "In the list." }]} />);
    const el = toast("Saved")!;
    for (const name of ["corner-md", "border", "border-border", "shadow-overlay"]) expect(el).toHaveClass(name);
    expect(el.firstElementChild).toHaveClass("before:bg-success");
    expect(el.className + el.firstElementChild!.className).not.toMatch(/border-l-|\[\d+px\]/);
    // A long address breaks, or it would run under the buttons.
    expect(screen.getByText("Saved")).toHaveClass("text-body", "role-strong", "wrap-anywhere");
    expect(screen.getByText("In the list.")).toHaveClass("text-small", "role-subtle", "wrap-anywhere");
  });

  it("has the action in the row of the title, before the close button", () => {
    render(<Page toasts={[{ name: "Saved", undo: () => {} }]} />);
    expect(screen.getByText("Saved")).toHaveClass("col-start-2", "row-start-1");
    expect(button("Undo Saved")).toHaveClass("col-start-3", "row-start-1", "control-sm");
    expect(button("Dismiss Saved")).toHaveClass("col-start-4", "row-start-1");
  });

  it("puts the action below, at the right, on a phone where the title is too long beside it", () => {
    const watch = vi.fn();
    vi.stubGlobal("ResizeObserver", class { observe = watch; disconnect() {} });
    const height = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(44);
    const lines = document.head.appendChild(document.createElement("style"));
    lines.textContent = "[data-8gn1-toast-title] { line-height: 22px }";
    const { unmount } = render(<Page toasts={[{ name: "Two lines", undo: () => {} }]} />);
    expect(toast("Two lines")!.firstElementChild).toHaveAttribute("data-tight");
    expect(button("Undo Two lines")).toHaveClass("max-sm:group-data-tight/toast:row-start-3", "max-sm:group-data-tight/toast:justify-self-end");
    expect(watch).toHaveBeenCalled();
    unmount();
    height.mockReturnValue(22);
    render(<Page toasts={[{ name: "One line", undo: () => {} }]} />);
    expect(toast("One line")!.firstElementChild).not.toHaveAttribute("data-tight");
    lines.remove();
    height.mockRestore();
    vi.unstubAllGlobals();
  });

  it("hands on what the caller writes", () => {
    const ref = React.createRef<HTMLLIElement>();
    render(
      <ToastProvider>
        <Toast ref={ref} id="mine" className="mt-1">
          <ToastTitle>Saved</ToastTitle>
        </Toast>
        <ToastViewport className="static" id="place" />
      </ToastProvider>,
    );
    expect(ref.current).toBe(document.getElementById("mine"));
    expect(ref.current).toHaveClass("mt-1");
    expect(document.getElementById("place")).toBe(region());
  });
});

describe("Toast, its time", () => {
  it("leaves after four seconds, or after the time it is given", () => {
    render(<Page toasts={[{ name: "Four" }, { name: "Ten", duration: 10_000 }, { name: "Always", duration: Infinity }]} />);
    pass(3999);
    expect(toast("Four")).toHaveAttribute("data-state", "open");
    pass(1);
    expect(toast("Four")).toHaveAttribute("data-state", "closed");
    left();
    expect(names()).toEqual(["Ten", "Always"]);
    pass(5600);
    expect(toast("Ten")).toHaveAttribute("data-state", "closed");
    pass(100_000);
    expect(names()).toEqual(["Always"]);
  });

  it("has the new time when the provider is given another", () => {
    const App = ({ duration }: { duration: number }) => (
      <ToastProvider duration={duration}>
        <Message name="Saved" />
        <ToastViewport />
      </ToastProvider>
    );
    const view = render(<App duration={1000} />);
    act(() => vi.advanceTimersByTime(900));
    view.rerender(<App duration={3000} />);
    act(() => vi.advanceTimersByTime(2900));
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
    act(() => vi.advanceTimersByTime(200));
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
  });

  it("keeps what is left of its time while a person points at it", () => {
    render(<Page toasts={[{ name: "Saved" }]} />);
    pass(3000);
    pointer(pile(), "pointerenter");
    pass(20_000);
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
    pointer(pile(), "pointerleave");
    pass(999);
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
    pass(1);
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
  });

  it("waits while the focus is in it, and goes on when the focus has left", () => {
    render(<Page toasts={[{ name: "Saved" }]} />);
    act(() => button("Dismiss Saved").focus());
    pass(20_000);
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
    act(() => button("Before").focus());
    pass(4000);
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
  });

  it("waits while the person has left the window", () => {
    render(<Page toasts={[{ name: "Saved" }]} />);
    fireEvent.blur(window);
    pass(20_000);
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
    fireEvent.focus(window);
    pass(4000);
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
  });

  it("waits while its page is in the background", () => {
    render(<Page toasts={[{ name: "Saved" }]} />);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    pass(20_000);
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    pass(4000);
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
  });

  it("holds only the failure that is pointed at, while the pile is closed", () => {
    render(<Page toasts={[{ name: "Failed", variant: "danger" }, { name: "Saved" }]} />);
    pointer(toast("Failed")!, "pointerover");
    pass(4000);
    expect(toast("Failed")).toHaveAttribute("data-state", "open");
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
  });
});

describe("Toast, how it is closed", () => {
  it("does its action once, tells its owner once, and is gone after its movement", () => {
    const undo = vi.fn();
    const change = vi.fn();
    render(<Page toasts={[{ name: "Saved", undo, onOpenChange: change }]} />);
    const el = toast("Saved")!;
    fireEvent.click(button("Undo Saved"));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(change.mock.calls).toEqual([[false]]);
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
    fireEvent.transitionEnd(button("Undo Saved")); // The button's own movement is not the toast's.
    expect(toast("Saved")).not.toBeNull();
    fireEvent.transitionEnd(el);
    expect(toast("Saved")).toBeNull();
  });

  it("tells its owner once when two things close it in the same moment", () => {
    const change = vi.fn();
    render(<Page toasts={[{ name: "Saved", open: true, onOpenChange: change }]} />);
    act(() => {
      button("Dismiss Saved").click();
      button("Dismiss Saved").click();
    });
    expect(change).toHaveBeenCalledTimes(1);
    expect(toast("Saved")).toHaveAttribute("data-state", "open"); // Its owner keeps it.
  });

  it("stays when the caller prevents the press", () => {
    render(
      <ToastProvider>
        <Toast aria-label="Kept">
          <ToastAction altText="Again" onClick={(event) => event.preventDefault()}>
            Again
          </ToastAction>
          <ToastClose onClick={(event) => event.preventDefault()}>No</ToastClose>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    fireEvent.click(button("Again"));
    fireEvent.click(button("No"));
    expect(toast("Kept")).toHaveAttribute("data-state", "open");
  });

  it("still hears Escape after it has become a failure", () => {
    const { rerender } = render(<Page toasts={[{ name: "Saving" }]} />);
    rerender(<Page toasts={[{ name: "Saving", variant: "danger" }]} />);
    act(() => button("Dismiss Saving").focus());
    press("Escape");
    expect(toast("Saving")).toHaveAttribute("data-state", "closed");
  });

  it("comes again when its owner opens it again", () => {
    const { rerender } = render(<Page toasts={[{ name: "Saved", open: true }]} />);
    rerender(<Page toasts={[{ name: "Saved", open: false }]} />);
    left();
    expect(toast("Saved")).toBeNull();
    rerender(<Page toasts={[{ name: "Saved", open: true }]} />);
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
  });

  it("has its whole time again when it is opened while it still leaves", () => {
    const { rerender } = render(<Page toasts={[{ name: "Saved", open: true }]} />);
    pass(3900);
    rerender(<Page toasts={[{ name: "Saved", open: false }]} />);
    pass(100);
    const change = vi.fn();
    rerender(<Page toasts={[{ name: "Saved", open: true, onOpenChange: change }]} />);
    pass(3999);
    expect(change).not.toHaveBeenCalled();
    pass(1);
    expect(change).toHaveBeenCalledWith(false);
  });

  const swipe = (el: Element, to: number, { y = 0, pointerType = "touch", end = "pointerup", isPrimary = true } = {}) => {
    pointer(el, "pointerdown", { pointerType, isPrimary });
    pointer(el, "pointermove", { pointerType, clientX: to / 2, clientY: y / 2 });
    pointer(el, "pointermove", { pointerType, clientX: to, clientY: y });
    const seen = toast("Saved")!.style.getPropertyValue("--toast-swipe");
    pointer(el, end, { pointerType, clientX: to, clientY: y });
    return seen;
  };
  it("follows a finger to the right and leaves, also when the finger came down on a button", () => {
    const undo = vi.fn();
    render(<Page toasts={[{ name: "Saved", undo }]} />);
    expect(swipe(button("Undo Saved"), 80)).toBe("80px");
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
    expect(undo).not.toHaveBeenCalled();
  });
  it.each([
    ["a short one", 40, {}],
    ["one to the left", -80, {}],
    ["one that goes up or down more than across", 80, { y: 200 }],
    ["one that the browser takes over", 80, { end: "pointercancel" }],
    ["a mouse, which marks the words", 80, { pointerType: "mouse" }],
    ["a second finger", 80, { isPrimary: false }],
  ])("stays after a swipe that is none: %s", (_name, to, how) => {
    render(<Page toasts={[{ name: "Saved" }]} />);
    swipe(toast("Saved")!, to, how);
    expect(toast("Saved")).toHaveAttribute("data-state", "open");
    expect(toast("Saved")).not.toHaveAttribute("data-swipe");
    expect(toast("Saved")!.style.getPropertyValue("--toast-swipe")).toBe("");
  });

  it("closes on Escape when the focus is in it, and gives the focus back", () => {
    render(<Page toasts={[{ name: "Saved" }]} />);
    act(() => button("Before").focus());
    press("Escape");
    expect(toast("Saved")).toHaveAttribute("data-state", "open"); // The focus is not in it.
    act(() => button("Dismiss Saved").focus());
    press("Escape");
    expect(toast("Saved")).toHaveAttribute("data-state", "closed");
    expect(button("Before")).toHaveFocus();
  });

  it("leaves no timer and no listener behind", () => {
    const added = [window, document].map((target) => vi.spyOn(target, "addEventListener"));
    const removed = [window, document].map((target) => vi.spyOn(target, "removeEventListener"));
    const types = (spies: typeof added | typeof removed) => spies.map((spy) => spy.mock.calls.map(([type]) => type).filter((type) => type !== "selectionchange").sort()); // That one is React's own.
    const { unmount } = render(<Page toasts={[{ name: "Saved" }, { name: "Gone" }]} />);
    fireEvent.click(button("Dismiss Gone"));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    act(() => vi.advanceTimersByTime(0)); // What the popover of these tests still has to tell.
    expect(vi.getTimerCount()).toBe(0);
    expect(types(added).flat()).toContain("blur");
    expect(types(removed)).toEqual(types(added));
    [...added, ...removed].forEach((spy) => spy.mockRestore());
  });
});

describe("Several toasts stand in a pile", () => {
  it("shows the newest whole, and at most two edges behind it", () => {
    render(<Page toasts={[{ name: "Zeroth" }, ...three]} />);
    expect(names()).toEqual(["Zeroth", "First", "Second", "Third"]);
    expect(toast("Third")).not.toHaveAttribute("data-behind");
    expect(toast("Third")!.firstElementChild).toBeVisible();
    for (const name of ["Zeroth", "First", "Second"]) {
      expect(toast(name)).toHaveAttribute("data-behind");
      expect(toast(name)!.firstElementChild).not.toBeVisible(); // So the Tab key does not stop there.
    }
    expect(toast("Second")).toHaveClass("scale-x-95");
    expect(toast("First")).toHaveClass("scale-x-90");
    expect(toast("Second")).not.toHaveClass("opacity-0");
    expect(pile()).toHaveClass("pt-4"); // Room for two edges.
    expect(toast("Zeroth")).toHaveClass("opacity-0");
  });

  const expectOpen = (is: boolean) => {
    expect(isOpen()).toBe(is);
    for (const name of ["First", "Second"]) {
      if (is) expect(toast(name)!.firstElementChild).toBeVisible();
      else expect(toast(name)!.firstElementChild).not.toBeVisible();
    }
  };

  it("opens while a pointer is on it", () => {
    render(<Page toasts={three} />);
    pointer(pile(), "pointerenter");
    expectOpen(true);
    pointer(pile(), "pointerleave");
    expectOpen(false);
  });

  it("opens for a finger, and closes when the finger touches beside it", () => {
    render(<Page toasts={three} />);
    pointer(pile(), "pointerenter", { pointerType: "touch" });
    expectOpen(false); // Only a tap, and not a finger that goes by.
    tap(toast("Third")!);
    expectOpen(true);
    tap(toast("First")!);
    expectOpen(true);
    pointer(button("Before"), "pointerdown", { pointerType: "touch" });
    expectOpen(false);
  });

  it("opens when a key brings the focus to it, and closes when the focus leaves", () => {
    render(<Page toasts={three} />);
    press("F8");
    expect(region()).toHaveFocus();
    expectOpen(true);
    act(() => button("Dismiss First").focus());
    expectOpen(true);
    act(() => button("Before").focus());
    expectOpen(false);
  });

  it.each(["Undo Third", "Dismiss Third"])("does only what the button does, when a finger presses %s", (name) => {
    const undo = vi.fn();
    render(<Page toasts={[three[0]!, three[1]!, { name: "Third", undo }]} />);
    const el = button(name);
    pointer(el, "pointerdown", { pointerType: "touch" });
    pointer(el, "pointerup", { pointerType: "touch" });
    act(() => el.focus()); // Some browsers give a pressed button the focus.
    expectOpen(false);
    fireEvent.click(el);
    expectOpen(false);
    expect(undo).toHaveBeenCalledTimes(name.startsWith("Undo") ? 1 : 0);
    expect(toast("Third")).toHaveAttribute("data-state", "closed");
  });

  it("closes on Escape, however it was opened, and then only opens for a new pointer", () => {
    render(<Page toasts={three} />);
    pointer(pile(), "pointerenter");
    press("Escape");
    expectOpen(false);
    expect(names()).toHaveLength(3);
    tap(toast("Third")!);
    expectOpen(true);
    press("Escape");
    expectOpen(false);
    act(() => button("Before").focus());
    press("F8");
    expectOpen(true);
    press("Escape");
    expectOpen(false);
    expect(button("Before")).toHaveFocus();
    expect([...document.querySelectorAll("[data-8gn1-toast][data-state=open]")]).toHaveLength(3);
  });

  it("stops every clock while it is open, and lets each go on by itself after", () => {
    render(<Page toasts={[{ name: "First" }, { name: "Failed", variant: "danger" }, { name: "Second", duration: 6000 }]} />);
    pass(1000);
    pointer(pile(), "pointerenter");
    pass(60_000);
    expect(names()).toHaveLength(3);
    pointer(pile(), "pointerleave");
    pass(3000);
    expect([toast("First")!.dataset.state, toast("Failed")!.dataset.state, toast("Second")!.dataset.state]).toEqual(["closed", "closed", "open"]);
    pass(2000);
    expect(toast("Second")).toHaveAttribute("data-state", "closed");
  });

  it("is free again for the next toasts when all have left under a pointer", () => {
    const { rerender } = render(<Page toasts={three} />);
    pointer(pile(), "pointerenter");
    rerender(<Page toasts={[]} />);
    rerender(<Page toasts={three} />);
    expectOpen(false);
  });

  it("does not open by itself for the next one, after a finger touched one that was alone", () => {
    const { rerender } = render(<Page toasts={[three[0]!]} />);
    tap(toast("First")!);
    rerender(<Page toasts={three} />);
    expectOpen(false);
  });

  it("keeps one that is alone after a finger touched it, until the finger touches beside it", () => {
    render(<Page toasts={[{ name: "Alone" }]} />);
    tap(toast("Alone")!);
    act(() => region().focus()); // The browser gives the focus of a tap to the place around the toast.
    pass(20_000);
    expect(toast("Alone")).toHaveAttribute("data-state", "open");
    tap(document.body);
    act(() => region().blur());
    pass(4000);
    expect(toast("Alone")).toHaveAttribute("data-state", "closed");
  });

  it("gives the focus to the others when the one that had it is closed by a key, and back when it was the last", () => {
    render(<Page toasts={[{ name: "First" }, { name: "Second" }]} />);
    act(() => button("Before").focus());
    press("F8");
    act(() => button("Dismiss Second").focus());
    fireEvent.click(button("Dismiss Second"));
    expect(region()).toHaveFocus();
    left();
    act(() => button("Dismiss First").focus());
    fireEvent.click(button("Dismiss First"));
    expect(button("Before")).toHaveFocus();
  });

  describe("after a press on a button of one", () => {
    // Safari gives the focus of a press to the place around the button.
    const click = (name: string, focus: () => HTMLElement = () => button(name)) => {
      pointer(button(name), "pointerdown");
      act(() => focus().focus());
      fireEvent.click(button(name));
    };
    const two = three.slice(0, 2);

    it.each([
      ["the button", undefined],
      ["the place around it, as in Safari", region],
    ])("gives the focus back, and not to the others, when it was on %s", (_name, focus) => {
      render(<Page toasts={two} />);
      act(() => button("Before").focus());
      click("Dismiss Second", focus);
      expect(button("Before")).toHaveFocus();
    });

    it.each([
      ["the button", undefined],
      ["the place around it, as in Safari", region],
    ])("lets the others go on when nothing had the focus before, and it was on %s", (_name, focus) => {
      render(<Page toasts={two} />);
      click("Dismiss Second", focus);
      expect(document.body).toHaveFocus();
      pass(4000);
      expect(toast("First")).toHaveAttribute("data-state", "closed");
    });

    it("lets the focus go when what had it cannot take it any more", () => {
      render(<Page toasts={two} />);
      act(() => button("Before").focus());
      (button("Before") as HTMLButtonElement).disabled = true;
      click("Dismiss Second");
      expect(document.body).toHaveFocus();
    });

    it("does not give the focus to what had it long ago", () => {
      render(<Page toasts={two} />);
      act(() => button("Before").focus());
      press("F8");
      act(() => region().blur()); // A press on the empty page.
      click("Dismiss Second");
      expect(document.body).toHaveFocus();
    });

    it("still knows what had the focus after the person has left the window and come back", () => {
      render(<Page toasts={two} />);
      act(() => button("Before").focus());
      act(() => button("Dismiss Second").focus());
      fireEvent.focusOut(button("Dismiss Second")); // It keeps the focus: the window has lost it.
      fireEvent.focusIn(button("Dismiss Second"));
      fireEvent.click(button("Dismiss Second"));
      act(() => button("Dismiss First").focus());
      press("Escape");
      expect(button("Before")).toHaveFocus();
    });
  });

  it.each([true, false])("lets the others go on when the one with the focus is taken out of the page; the browser tells of the focus: %s", async (tells) => {
    // Chromium sends `focusout` for it, jsdom does not.
    const remove = Node.prototype.removeChild;
    const spy = vi.spyOn(Node.prototype, "removeChild").mockImplementation(function <T extends Node>(this: Node, el: T) {
      if (tells && el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      return remove.call(this, el) as T;
    });
    const told = vi.fn();
    const { rerender } = render(<Page toasts={three} />);
    region().addEventListener("focusout", told);
    act(() => button("Before").focus());
    act(() => button("Dismiss Third").focus());
    rerender(<Page toasts={three.slice(0, 2)} />);
    expect(told).toHaveBeenCalledTimes(tells ? 1 : 0);
    await settled();
    expect(isOpen()).toBe(false);
    pointer(button("Dismiss Second"), "pointerdown");
    act(() => button("Dismiss Second").focus());
    fireEvent.click(button("Dismiss Second"));
    expect(document.body).toHaveFocus(); // And not what had it long ago.
    pass(4000);
    expect(toast("First")).toHaveAttribute("data-state", "closed");
    spy.mockRestore();
  });

  it.each(["popover", "menu"])("gives the focus back to the button of a %s, which closes when the focus leaves it", async (kind) => {
    render(
      <Page toasts={[{ name: "Saved" }]}>
        {kind === "menu" ? (
          <DropdownMenu>
            <DropdownMenuTrigger>More</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>One</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Popover>
            <PopoverTrigger>More</PopoverTrigger>
            <PopoverContent>
              <input aria-label="Name" />
            </PopoverContent>
          </Popover>
        )}
      </Page>,
    );
    act(() => button("More").focus());
    if (kind === "menu") press("Enter");
    else fireEvent.click(button("More"));
    await settled();
    expect(document.querySelector("[popover][id]")).toContainElement(document.activeElement as HTMLElement);
    press("F8");
    await settled();
    act(() => button("Dismiss Saved").focus());
    fireEvent.click(button("Dismiss Saved"));
    expect(button("More")).toHaveFocus();
  });

  it("never hides a failure: it stands whole above the pile, also when newer ones come", () => {
    const failed: One = { name: "Failed", variant: "danger" };
    const { rerender } = render(<Page toasts={[failed]} />);
    rerender(<Page toasts={[failed, ...three]} />);
    const [whole, piled] = region().querySelectorAll("ol");
    expect(whole).toContainElement(toast("Failed"));
    expect(piled).not.toContainElement(toast("Failed"));
    expect(names()[0]).toBe("Failed");
    expect(toast("Failed")).not.toHaveAttribute("data-behind");
    expect(toast("Failed")!.firstElementChild).toBeVisible();
    pass(4000);
    left();
    expect(names()).toEqual([]);
  });
});

describe("Toast, what a screen reader hears", () => {
  it("says each one once, politely, also one that stands behind", () => {
    render(<Page toasts={[{ name: "First", more: "It is in the list" }, { name: "Second", undo: () => {} }]} />);
    expect(heard("polite")).toBe(""); // The place is there first.
    pass(100);
    expect(heard("polite")).toBe("First. It is in the list.Second. Undo it in the list.");
    expect(heard("assertive")).toBe("");
    pass(1000);
    expect(heard("polite")).toBe("");
    pointer(pile(), "pointerenter");
    pass(5000);
    expect(heard("polite")).toBe("");
  });

  it("says a failure at once", () => {
    render(<Page toasts={[{ name: "Failed", variant: "danger" }]} />);
    pass(100);
    expect(heard("assertive")).toBe("Failed.");
    expect(heard("polite")).toBe("");
  });

  it("says one again, at once, when it becomes a failure", () => {
    const { rerender } = render(<Page toasts={[{ name: "Saving" }]} />);
    pass(1100);
    rerender(<Page toasts={[{ name: "Saving", variant: "danger" }]} />);
    pass(100);
    expect(heard("assertive")).toBe("Saving.");
    expect(heard("polite")).toBe("");
  });

  it("calls the place by its name and its key, and takes others", () => {
    const { unmount } = render(<Page toasts={three} />);
    expect(screen.getByRole("region", { name: /^Notifications .F8.$/ })).toBe(region());
    unmount();
    render(<Page toasts={three} viewport={{ hotkey: ["altKey", "KeyT"], label: "Meldungen ({hotkey})" }} />);
    expect(screen.getByRole("region", { name: "Meldungen (alt+T)" })).toBe(region());
    press("F8");
    expect(region()).not.toHaveFocus();
    press("t", { code: "KeyT" });
    expect(region()).not.toHaveFocus();
    press("t", { code: "KeyT", altKey: true });
    expect(region()).toHaveFocus();
  });

  it("is not there for anybody while there are no toasts", () => {
    render(<Page toasts={[]} />);
    expect(region()).toHaveClass("hidden");
    press("F8");
    expect(region()).not.toHaveFocus();
  });
});

describe("Toast over a dialog", () => {
  const Boats = ({ toasts, dialog, second = false, onDialog, children }: { toasts: One[]; dialog: boolean; second?: boolean; onDialog?: (open: boolean) => void; children?: React.ReactNode }) => (
    <Page toasts={toasts}>
      <Dialog open={dialog} onOpenChange={onDialog}>
        <DialogContent aria-describedby={undefined} data-testid="dialog">
          <DialogTitle>Berth 14</DialogTitle>
          <button type="button">One</button>
          <button type="button">Two</button>
          {children}
          <Dialog open={second}>
            <DialogContent aria-describedby={undefined} data-testid="second">
              <DialogTitle>Sure?</DialogTitle>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>
    </Page>
  );
  const undo = vi.fn();
  beforeEach(() => undo.mockClear());
  const one: One[] = [{ name: "Moved", undo }];

  it("is drawn inside the open dialog, first in it, above everything", async () => {
    render(<Boats toasts={one} dialog />);
    await settled();
    const dialog = screen.getByTestId("dialog");
    expect(dialog).toContainElement(toast("Moved"));
    expect(dialog.firstElementChild).toContainElement(toast("Moved")); // The last one keeps its place: a dialog may space and rule by it.
    expect(region().matches(":popover-open")).toBe(true);
    expect(region()).toHaveAttribute("popover", "manual");
    expect(region().closest('[aria-hidden="true"]')).toBeNull();
    expect(dialog).toContainElement(document.querySelector('[aria-live="polite"]'));
  });

  it("leaves the first focus to the dialog that opens", async () => {
    const { rerender } = render(<Boats toasts={one} dialog={false} />);
    rerender(<Boats toasts={one} dialog />);
    const frame = region().parentElement!;
    await settled();
    expect(frame.hasAttribute("inert")).toBe(true); // jsdom gives it the focus all the same. Real browsers are asked in research/overlays.
    pass(50);
    expect(frame.hasAttribute("inert")).toBe(false);
  });

  it("keeps the focus that is in it when the dialog closes", async () => {
    const back = giveDialog();
    const { rerender } = render(<Boats toasts={one} dialog={false} />);
    act(() => button("Before").focus());
    rerender(<Boats toasts={one} dialog />);
    await settled();
    const undo = toast("Moved")!.querySelector("button")!;
    act(() => undo.focus());
    rerender(<Boats toasts={one} dialog={false} />);
    await settled();
    expect(screen.queryByTestId("dialog")).toBeNull();
    expect(undo).toHaveFocus();
    back();
  });

  it("does its action once, and the dialog stays", async () => {
    const onDialog = vi.fn();
    render(<Boats toasts={one} dialog onDialog={onDialog} />);
    await settled();
    pass(50);
    const el = button("Undo Moved");
    pointer(el, "pointerdown");
    act(() => el.focus());
    pointer(el, "pointerup");
    fireEvent.click(el);
    pass(50);
    expect(undo).toHaveBeenCalledTimes(1);
    expect(onDialog).not.toHaveBeenCalled();
    pointer(document.body, "pointerdown"); // Beside both, the dialog hears it as before.
    fireEvent.click(document.body);
    pass(50);
    expect(onDialog).toHaveBeenCalledWith(false);
  });

  it("goes with the dialog that opens, into a second one, and back to the page", async () => {
    const { rerender } = render(<Boats toasts={one} dialog={false} />);
    const el = toast("Moved");
    rerender(<Boats toasts={one} dialog />);
    await settled();
    expect(screen.getByTestId("dialog")).toContainElement(el);
    expect(region().matches(":popover-open")).toBe(true);
    expect(region()).not.toHaveAttribute("data-still");
    rerender(<Boats toasts={one} dialog second />);
    await settled();
    pass(50);
    await settled();
    expect(screen.getByTestId("second")).toContainElement(el);
    rerender(<Boats toasts={one} dialog={false} />);
    await settled();
    expect(toast("Moved")).toBe(el); // The same one, so its clock and its words go on.
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(region().matches(":popover-open")).toBe(true);
  });

  it("goes back to the page when the last toast has left, and is there for the next one", async () => {
    const { rerender } = render(<Boats toasts={one} dialog />);
    await settled();
    const place = region();
    rerender(<Boats toasts={[]} dialog />);
    await settled();
    expect(screen.getByTestId("dialog")).not.toContainElement(place);
    expect(document.body).toContainElement(place);
  });

  it("keeps the focus that is in a toast when the dialog around it closes", async () => {
    const Plain = ({ dialog }: { dialog: boolean }) => (
      <Page toasts={one}>
        <dialog open={dialog}>Berth 14</dialog>
      </Page>
    );
    const { rerender } = render(<Plain dialog />);
    await settled();
    expect(document.querySelector("dialog")).toContainElement(toast("Moved"));
    act(() => button("Undo Moved").focus());
    rerender(<Plain dialog={false} />);
    await settled();
    expect(document.querySelector("dialog")).not.toContainElement(toast("Moved"));
    expect(button("Undo Moved")).toHaveFocus();
  });

  it("does the same with a large one", async () => {
    render(
      <Page toasts={one}>
        <Dialog open>
          <DialogContent size="lg" aria-describedby={undefined} data-testid="large">
            <DialogTitle>Boats</DialogTitle>
          </DialogContent>
        </Dialog>
      </Page>,
    );
    await settled();
    expect(screen.getByTestId("large")).toContainElement(toast("Moved"));
  });

  it("does not go into a panel, which is no dialog", async () => {
    render(
      <Page toasts={one}>
        <Popover defaultOpen>
          <PopoverTrigger>More</PopoverTrigger>
          <PopoverContent>Panel</PopoverContent>
        </Popover>
      </Page>,
    );
    await settled();
    expect(screen.getByText("Panel")).not.toContainElement(toast("Moved"));
  });

  it.each([
    ["a panel of the browser's own", { popover: "manual" }],
    ["one that is closing", { "data-state": "closed" }],
    ["one that is hidden behind another", { "aria-hidden": true }],
    ["one that stays in the page out of sight", { style: { visibility: "hidden" } }],
  ])("does not go into %s", async (_name, how) => {
    render(
      <Page toasts={one}>
        <div role="dialog" data-testid="other" {...(how as object)} />
      </Page>,
    );
    await settled();
    expect(screen.getByTestId("other")).not.toContainElement(toast("Moved"));
  });

  it("is not hidden from a screen reader by a dialog that hides all beside it", async () => {
    render(<Page toasts={one} />);
    await settled();
    region().setAttribute("aria-hidden", "true");
    await settled();
    expect(region()).not.toHaveAttribute("aria-hidden");
  });

  it("lets nobody else hear the Escape that it used", () => {
    render(<Page toasts={three} />);
    const other = vi.fn();
    document.addEventListener("keydown", other, true);
    pointer(pile(), "pointerenter");
    expect(press("Escape")).toBe(false); // Nor does the browser, which would close its own dialog.
    expect(other).not.toHaveBeenCalled();
    expect(press("Escape")).toBe(true);
    expect(other).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", other, true);
  });

  it("does the same with the Tab key in a dialog that keeps no keys itself", async () => {
    render(
      <Page toasts={one}>
        <dialog open>
          <button type="button">One</button>
          <button type="button">Two</button>
        </dialog>
      </Page>,
    );
    await settled();
    pass(50);
    expect(document.querySelector("dialog")).toContainElement(toast("Moved"));
    act(() => button("Undo Moved").focus());
    press("Tab");
    expect(button("Undo Moved")).toHaveFocus(); // Forwards is the browser's.
    press("Tab", { shiftKey: true });
    expect(button("Two")).toHaveFocus();
    press("F8");
    press("Tab", { shiftKey: true });
    expect(button("Two")).toHaveFocus();
  });

  it("takes Escape for itself: first the pile closes, then the dialog", async () => {
    const onDialog = vi.fn();
    render(<Boats toasts={three} dialog onDialog={onDialog} />);
    await settled();
    pass(50);
    act(() => button("One").focus());
    pointer(pile(), "pointerenter");
    press("Escape");
    expect(isOpen()).toBe(false);
    expect(onDialog).not.toHaveBeenCalled();
    press("Escape");
    expect(onDialog).toHaveBeenCalledWith(false);
  });

  it("lets the Tab key go on backwards, from the toasts to the end of the dialog", async () => {
    render(<Boats toasts={one} dialog />);
    await settled();
    pass(50);
    act(() => button("Undo Moved").focus());
    press("Tab", { shiftKey: true });
    expect(button("Two")).toHaveFocus();
    act(() => button("Dismiss Moved").focus());
    press("Tab", { shiftKey: true });
    expect(button("Dismiss Moved")).toHaveFocus(); // Not the first: that way is the browser's.
  });
});

describe("Toast without the feature, and on a server", () => {
  it("is an ordinary box where the browser has no popover", () => {
    take();
    render(<Page toasts={three} />);
    expect(region()).not.toHaveAttribute("popover");
    expect(screen.getByRole("button", { name: "Dismiss Third" })).toBeVisible();
    take = givePopover();
  });

  it("draws nothing on a server", () => {
    vi.stubGlobal("document", undefined);
    const html = renderToString(<Page toasts={three} />);
    vi.unstubAllGlobals();
    expect(html).not.toContain("Third");
  });

  it("says where its parts belong", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Toast>a</Toast>)).toThrow("<Toast> must be inside <ToastProvider>.");
    expect(() => render(<ToastClose>a</ToastClose>)).toThrow("<ToastClose> must be inside <Toast>.");
    quiet.mockRestore();
  });
});
