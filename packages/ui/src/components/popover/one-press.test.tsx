import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { giveDialog } from "../../lib/testing/give-dialog";
import { givePopover } from "../../lib/testing/give-popover";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../combobox/combobox";
import { DateField } from "../date-field/date-field";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { Popover, PopoverContent, type PopoverProps, PopoverTrigger } from "./popover";

/* One press beside closes one thing (#598). Real browsers are asked in screenshots/one-press.spec.ts. */

let gone: (() => void)[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  gone = [givePopover(), giveDialog()];
});
afterEach(() => {
  cleanup();
  for (const end of gone.reverse()) end();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const settled = () => act(() => vi.advanceTimersByTimeAsync(50));
const panel = (name: string) => screen.queryByRole("dialog", { name, hidden: true });
const menu = () => screen.queryByRole("menu", { hidden: true });
const kind = (name: string) => panel(name)!.getAttribute("popover");
const click = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name, hidden: true }));
  await settled();
};
const press = async (on: Element = document.body) => {
  fireEvent.pointerDown(on);
  fireEvent.pointerUp(on);
  await settled();
};
const escape = async (more: object = {}) => {
  fireEvent.keyDown(document.activeElement!, { key: "Escape", ...more });
  await settled();
};

const Menu = (props: { onOpenChange?: (open: boolean) => void }) => (
  <DropdownMenu {...props}>
    <DropdownMenuTrigger>Sort</DropdownMenuTrigger>
    <DropdownMenuContent>
      <DropdownMenuItem>Name</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
function Filters({ children, ...props }: PopoverProps) {
  return (
    <Popover {...props}>
      <PopoverTrigger>Filters</PopoverTrigger>
      <PopoverContent aria-label="Filters">{children}</PopoverContent>
    </Popover>
  );
}

describe.each([false, true])("one press, one thing (StrictMode: %s)", (strict) => {
  const draw = (ui: React.ReactNode) => render(ui, { wrapper: strict ? React.StrictMode : undefined });

  it("is the browser's own popover while it holds nothing that opens over the page", async () => {
    draw(
      <Filters>
        <input aria-label="Name" />
      </Filters>,
    );
    await click("Filters");
    expect(kind("Filters")).toBe("auto");
  });

  it("closes the menu at a press beside both, and the popover at the next one, and tells each once", async () => {
    const told: string[] = [];
    draw(
      <Filters onOpenChange={(open) => told.push(`filters ${open}`)}>
        <Menu onOpenChange={(open) => told.push(`menu ${open}`)} />
      </Filters>,
    );
    await click("Filters");
    expect(kind("Filters")).toBe("manual");
    await click("Sort");
    await press();
    expect(menu()).toBeNull();
    expect(panel("Filters")).not.toBeNull();
    await press();
    expect(panel("Filters")).toBeNull();
    expect(told).toEqual(["filters true", "menu true", "menu false", "filters false"]);
  });

  it("closes both at a press on a button outside", async () => {
    draw(
      <>
        <Filters>
          <Menu />
        </Filters>
        <button type="button">Elsewhere</button>
      </>,
    );
    await click("Filters");
    await click("Sort");
    await press(screen.getByRole("button", { name: "Elsewhere" }));
    expect(menu()).toBeNull();
    expect(panel("Filters")).toBeNull();
  });

  it("stays when a finger gives the window around it the focus after the press, and tells an owner that keeps it open once", async () => {
    const told = vi.fn();
    draw(
      <div tabIndex={-1} data-testid="around">
        <Filters open onOpenChange={told}>
          <Menu />
        </Filters>
      </div>,
    );
    await settled();
    await click("Sort");
    const around = screen.getByTestId("around");
    fireEvent.pointerDown(around);
    fireEvent.pointerUp(around);
    act(() => around.focus());
    await settled();
    expect(told).not.toHaveBeenCalled();
    fireEvent.pointerDown(around);
    fireEvent.pointerUp(around);
    act(() => screen.getByRole("button", { name: "Filters", hidden: true }).focus());
    act(() => around.focus());
    await settled();
    expect(told).toHaveBeenCalledTimes(1);
  });

  it("closes the list of a combobox at a press beside both, and the popover stays", async () => {
    draw(
      <Filters>
        <Combobox>
          <ComboboxInput aria-label="Country" />
          <ComboboxContent>
            <ComboboxItem value="fr">France</ComboboxItem>
          </ComboboxContent>
        </Combobox>
      </Filters>,
    );
    await click("Filters");
    const field = screen.getByRole("combobox", { hidden: true });
    act(() => field.focus());
    fireEvent.keyDown(field, { key: "ArrowDown" });
    await settled();
    expect(field.getAttribute("aria-expanded")).toBe("true");
    await press();
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(panel("Filters")).not.toBeNull();
  });

  it("closes a popover in a popover before the outer one", async () => {
    draw(
      <Filters>
        <Popover>
          <PopoverTrigger>Shade</PopoverTrigger>
          <PopoverContent aria-label="Shades">Pick</PopoverContent>
        </Popover>
      </Filters>,
    );
    await click("Filters");
    await click("Shade");
    expect(kind("Shades")).toBe("auto");
    await press();
    expect(panel("Shades")).toBeNull();
    expect(panel("Filters")).not.toBeNull();
    await press();
    expect(panel("Filters")).toBeNull();
  });

  it("closes on Escape after what is in it, one at a time, also in a Dialog", async () => {
    draw(
      <Dialog defaultOpen>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Rename</DialogTitle>
          <Filters>
            <Menu />
          </Filters>
        </DialogContent>
      </Dialog>,
    );
    await settled();
    await click("Filters");
    await click("Sort");
    await escape();
    expect(menu()).toBeNull();
    expect(panel("Filters")).not.toBeNull();
    await escape();
    expect(panel("Filters")).toBeNull();
    expect(panel("Rename")).not.toBeNull();
    await escape();
    expect(panel("Rename")).toBeNull();
  });

  it("leaves the Escape to a popover in it that the browser closes", async () => {
    draw(
      <Filters>
        <Popover>
          <PopoverTrigger>Shade</PopoverTrigger>
          <PopoverContent aria-label="Shades">
            <input aria-label="Number" />
          </PopoverContent>
        </Popover>
      </Filters>,
    );
    await click("Filters");
    await click("Shade");
    await escape();
    expect(panel("Shades")).toBeNull();
    expect(panel("Filters")).not.toBeNull();
    await escape();
    expect(panel("Filters")).toBeNull();
  });

  it("stays at an Escape that a field in it uses, or that ends a word being written", async () => {
    draw(
      <Filters>
        <Menu />
        <input aria-label="Own" onKeyDown={(event) => event.preventDefault()} />
        <input aria-label="Word" />
      </Filters>,
    );
    await click("Filters");
    act(() => screen.getByLabelText("Own").focus());
    await escape();
    act(() => screen.getByLabelText("Word").focus());
    await escape({ isComposing: true });
    await escape({ keyCode: 229 });
    await escape({ repeat: true });
    expect(panel("Filters")).not.toBeNull();
    await escape();
    expect(panel("Filters")).toBeNull();
  });

  it("is closed, and says so once, when a dialog opens beside it", async () => {
    const told = vi.fn();
    function Page() {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <Filters onOpenChange={told}>
            <Menu />
          </Filters>
          <button type="button" onClick={() => setOpen(true)}>
            Rename
          </button>
          <Dialog open={open}>
            <DialogContent aria-describedby={undefined} onOpenAutoFocus={(event) => event.preventDefault()}>
              <DialogTitle>Rename it</DialogTitle>
            </DialogContent>
          </Dialog>
        </>
      );
    }
    draw(<Page />);
    await click("Filters");
    // By the keyboard or by code: no press, and no focus that moves first.
    await click("Rename");
    expect(panel("Filters")).toBeNull();
    expect(told.mock.calls).toEqual([[true], [false]]);
  });

  it("is seen in a Dialog that opens with both open, and nothing is told", async () => {
    const told = vi.fn();
    draw(
      <Dialog defaultOpen>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Rename</DialogTitle>
          <Filters defaultOpen onOpenChange={told}>
            <Menu />
          </Filters>
        </DialogContent>
      </Dialog>,
    );
    await settled();
    expect(panel("Filters")!.matches(":popover-open")).toBe(true);
    expect(told).not.toHaveBeenCalled();
  });

  it("hears the way back of an Android phone, once each time, and not an Escape that a field has used", async () => {
    const all: Watcher[] = [];
    class Watcher extends EventTarget {
      gone = false;
      constructor() {
        super();
        all.push(this);
      }
      destroy() {
        this.gone = true;
      }
    }
    vi.stubGlobal("CloseWatcher", Watcher);
    const alive = () => all.filter((one) => !one.gone);
    /** As the browser does it: it asks the one that came last, and that one is done. */
    const back = async () => {
      const one = alive().at(-1)!;
      one.gone = true;
      one.dispatchEvent(new Event("close"));
      await settled();
    };
    const told = vi.fn();
    const ui = (open: boolean) => (
      <Filters open={open} onOpenChange={told}>
        <Menu />
        <input aria-label="Own" onKeyDown={(event) => event.stopPropagation()} />
      </Filters>
    );
    const drawn = draw(ui(true));
    await settled();
    expect(alive()).toHaveLength(1);
    await back();
    expect(told.mock.calls).toEqual([[false]]);
    // Its owner has kept it open: it hears the next one too.
    await back();
    expect(told).toHaveBeenCalledTimes(2);
    // Chrome sends the same request for the key, when the field has not prevented it.
    fireEvent.keyDown(screen.getByLabelText("Own"), { key: "Escape" });
    await back();
    fireEvent.keyUp(screen.getByLabelText("Own"), { key: "Escape" });
    expect(told).toHaveBeenCalledTimes(2);
    // The window has lost the focus with the key down, so nobody hears it come up. The next way back is one.
    fireEvent.keyDown(screen.getByLabelText("Own"), { key: "Escape" });
    fireEvent.blur(window);
    await back();
    expect(told).toHaveBeenCalledTimes(3);
    // A field that lets go of the focus at the key is no such thing.
    act(() => screen.getByLabelText("Own").focus());
    fireEvent.keyDown(screen.getByLabelText("Own"), { key: "Escape" });
    act(() => screen.getByLabelText("Own").blur());
    await back();
    expect(told).toHaveBeenCalledTimes(3);
    // The page keeps the coming up of the key to itself. No more than that one request is lost.
    await back();
    expect(told).toHaveBeenCalledTimes(4);
    expect(alive()).toHaveLength(1);
    // From the moment it closes it hears nothing, though it is in the page until its movement has ended.
    panel("Filters")!.getAnimations = () => [{ finished: new Promise(() => {}) }] as unknown as Animation[];
    drawn.rerender(ui(false));
    await settled();
    expect(panel("Filters")).not.toBeNull();
    expect(alive()).toHaveLength(0);
  });

  it("leaves the way back to the browser while it holds nothing that opens over the page", async () => {
    const made = vi.fn();
    vi.stubGlobal("CloseWatcher", class extends EventTarget { constructor() { super(); made(); } destroy() {} });
    draw(<Filters defaultOpen>Words</Filters>);
    await settled();
    expect(made).not.toHaveBeenCalled();
  });

  it.each([
    ["a label", <label key="0" data-testid="aim">Name</label>],
    ["a text that can be written in", <div key="1" contentEditable="plaintext-only" suppressContentEditableWarning data-testid="aim" />],
    ["a link by its role", <span key="2" role="link" data-testid="aim" />],
    ["a tab by its role", <span key="3" role="tab" tabIndex={-1} data-testid="aim" />],
    ["one of several in a menu that is always there", <span key="4" role="menuitemradio" aria-checked={false} tabIndex={-1} data-testid="aim" />],
  ])("closes both at a press on %s outside", async (_, aim) => {
    draw(
      <>
        <Filters>
          <Menu />
        </Filters>
        {aim}
      </>,
    );
    await click("Filters");
    await click("Sort");
    await press(screen.getByTestId("aim"));
    expect(menu()).toBeNull();
    expect(panel("Filters")).toBeNull();
  });

  it("stays the browser's own for a menu in a Dialog that is written in it", async () => {
    draw(
      <Filters>
        <Dialog defaultOpen>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Rename</DialogTitle>
            <Menu />
          </DialogContent>
        </Dialog>
      </Filters>,
    );
    await click("Filters");
    expect(kind("Filters")).toBe("auto");
  });

  it("keeps the focus, and tells nothing, when a menu comes after it has opened", async () => {
    const told = vi.fn();
    const ui = (late: boolean) => (
      <Filters onOpenChange={told}>
        <input aria-label="Search" />
        {late && <Menu />}
      </Filters>
    );
    const drawn = draw(ui(false));
    await click("Filters");
    expect(kind("Filters")).toBe("auto");
    drawn.rerender(ui(true));
    await settled();
    expect(kind("Filters")).toBe("manual");
    expect(panel("Filters")!.matches(":popover-open")).toBe(true);
    expect(document.activeElement).toBe(screen.getByLabelText("Search"));
    expect(told.mock.calls).toEqual([[true]]);
  });

  it.each(["from the start", "when a menu comes later"])("is one that stays before anybody sees it, %s", async (when) => {
    let seen: string | null = null;
    function Page() {
      const [there, setThere] = React.useState(when === "from the start");
      // As the page is when the browser is about to draw it.
      React.useLayoutEffect(() => void (seen = kind("Filters")));
      return (
        <>
          <Filters defaultOpen>{there && <Menu />}</Filters>
          <button type="button" onClick={() => setThere(true)}>
            Load
          </button>
        </>
      );
    }
    draw(<Page />);
    if (when !== "from the start") {
      expect(seen).toBe("auto");
      fireEvent.click(screen.getByRole("button", { name: "Load", hidden: true }));
    }
    expect(seen).toBe("manual");
    await settled();
  });

  it("does not end a movement of the caller's own that never ends, when a menu comes later", async () => {
    const movement = (endTime: number) => ({
      effect: { getComputedTiming: () => ({ endTime }) },
      finished: Promise.resolve(),
      finish: vi.fn(() => {
        if (endTime === Infinity) throw new DOMException("It never ends.", "InvalidStateError");
      }),
    });
    const [opening, endless] = [movement(100), movement(Infinity)];
    const ui = (late: boolean) => <Filters>{late && <Menu />}</Filters>;
    const drawn = draw(ui(false));
    await click("Filters");
    panel("Filters")!.getAnimations = () => [opening, endless] as unknown as Animation[];
    drawn.rerender(ui(true));
    await settled();
    expect(panel("Filters")!.matches(":popover-open")).toBe(true);
    expect(opening.finish).toHaveBeenCalled();
    expect(endless.finish).not.toHaveBeenCalled();
  });

  it("stays open behind a dialog that is written in it", async () => {
    const told = vi.fn();
    draw(
      <Filters onOpenChange={told}>
        <Menu />
        <Dialog>
          <DialogTrigger>Rename</DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Rename it</DialogTitle>
          </DialogContent>
        </Dialog>
      </Filters>,
    );
    await click("Filters");
    expect(kind("Filters")).toBe("manual");
    await click("Rename");
    expect(panel("Rename it")).not.toBeNull();
    expect(panel("Filters")!.matches(":popover-open")).toBe(true);
    expect(told.mock.calls).toEqual([[true]]);
  });

  it("closes when a key sends the focus away, also after a press that was for the menu", async () => {
    draw(
      <>
        <Filters>
          <Menu />
        </Filters>
        <h2 tabIndex={-1}>Results</h2>
      </>,
    );
    await click("Filters");
    await click("Sort");
    await press();
    expect(panel("Filters")).not.toBeNull();
    fireEvent.keyDown(document.body, { key: "g" });
    act(() => screen.getByRole("heading", { hidden: true }).focus());
    await settled();
    expect(panel("Filters")).toBeNull();
  });

  it.each(["press", "Escape"])("closes at the second %s, also in a browser that still calls the calendar open", async (how) => {
    const matches = Element.prototype.matches;
    Element.prototype.matches = function (selector: string) {
      return selector === ":open" ? this === document.activeElement : matches.call(this, selector);
    };
    gone.push(() => void (Element.prototype.matches = matches));
    vi.stubGlobal("CSS", { supports: () => true });
    draw(
      <Filters>
        <DateField label="Due" value="2026-12-30" onValueChange={() => {}} format={(day) => day} />
      </Filters>,
    );
    await click("Filters");
    act(() => screen.getByLabelText("Due").focus());
    await settled();
    // jsdom's stand-in closes nothing by this key that is `manual`, so what closes it is ours.
    const go = () => (how === "press" ? press() : escape());
    await go();
    expect(panel("Filters")).not.toBeNull();
    // A press on the field opens it again, and that opening has a press or a key of its own.
    await press(screen.getByLabelText("Due"));
    await go();
    expect(panel("Filters")).not.toBeNull();
    await go();
    expect(panel("Filters")).toBeNull();
  });

  it("has a press for the calendar of each field, one after the other, also where the first is still called open", async () => {
    const opened = new Set<Element>();
    const matches = Element.prototype.matches;
    Element.prototype.matches = function (selector: string) {
      return selector === ":open" ? opened.has(this) : matches.call(this, selector);
    };
    gone.push(() => void (Element.prototype.matches = matches));
    vi.stubGlobal("CSS", { supports: () => true });
    draw(
      <Filters>
        <DateField label="From" value="2026-12-30" onValueChange={() => {}} format={(day) => day} />
        <DateField label="Until" value="2026-12-30" onValueChange={() => {}} format={(day) => day} />
      </Filters>,
    );
    await click("Filters");
    // By the keyboard, so that no press in the panel comes between.
    for (const label of ["From", "Until"]) {
      act(() => screen.getByLabelText(label).focus());
      await settled();
      opened.add(screen.getByLabelText(label));
      await settled();
      await press();
      expect(panel("Filters")).not.toBeNull();
    }
    await press();
    expect(panel("Filters")).toBeNull();
  });

  it("does not ask in every frame for a field that opens nothing", async () => {
    vi.stubGlobal("CSS", { supports: () => true });
    let asked = 0;
    const matches = Element.prototype.matches;
    Element.prototype.matches = function (selector: string) {
      if (selector !== ":open") return matches.call(this, selector);
      asked++;
      return false;
    };
    gone.push(() => void (Element.prototype.matches = matches));
    draw(
      <Filters>
        <input aria-label="Name" />
        <DateField label="Due" value="2026-12-30" onValueChange={() => {}} format={(day) => day} />
      </Filters>,
    );
    await click("Filters");
    const times = async (does: () => void) => {
      act(does);
      await settled();
      asked = 0;
      await act(() => vi.advanceTimersByTimeAsync(200));
      return asked;
    };
    expect(await times(() => screen.getByLabelText("Name").focus())).toBe(0);
    expect(await times(() => screen.getByLabelText("Due").focus())).toBeGreaterThan(5);
    // Away from it, or with the popover gone, it ends.
    expect(await times(() => screen.getByLabelText("Due").blur())).toBe(0);
    expect(await times(() => screen.getByLabelText("Due").focus())).toBeGreaterThan(5);
    expect(await times(() => void fireEvent.keyDown(document.activeElement!, { key: "Escape" }))).toBe(0);
  });

  it("stays at a press beside the calendar of a DateField in it, and closes at the next", async () => {
    let calendar = false;
    const matches = Element.prototype.matches;
    Element.prototype.matches = function (selector: string) {
      return selector === ":open" ? calendar && this === document.activeElement : matches.call(this, selector);
    };
    gone.push(() => void (Element.prototype.matches = matches));
    vi.stubGlobal("CSS", { supports: () => true });
    draw(
      <Filters>
        <DateField label="Due" value="2026-12-30" onValueChange={() => {}} format={(day) => day} />
      </Filters>,
    );
    await click("Filters");
    act(() => screen.getByLabelText("Due").focus());
    calendar = true;
    await settled();
    // As a browser does: it closes the calendar, and then the page hears of the press.
    calendar = false;
    await press();
    expect(panel("Filters")).not.toBeNull();
    await press();
    expect(panel("Filters")).toBeNull();
  });
});
