import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { giveDialog } from "../../lib/testing/give-dialog";
import { givePopover } from "../../lib/testing/give-popover";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../combobox/combobox";
import { DateField } from "../date-field/date-field";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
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
