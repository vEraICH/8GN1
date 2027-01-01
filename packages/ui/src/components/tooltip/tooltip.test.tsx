import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { givePopover } from "../../lib/testing/give-popover";
import { Density } from "../density/density";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { Input } from "../input/input";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { Hint, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

const tips = () => screen.queryAllByRole("tooltip", { hidden: true }).filter((el) => el.dataset.state !== "closed");
const texts = () => tips().map((el) => el.textContent);
const button = (name: string) => screen.getByRole("button", { name, hidden: true });
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const rest = (el: Element, pointerType = "mouse") => fireEvent.pointerMove(el, { pointerType });
const leave = (el: Element, pointerType = "mouse") => fireEvent.pointerLeave(el, { pointerType });
const Bar = ({ names = ["Bold", "Italic"] }: { names?: string[] }) => (
  <TooltipProvider>
    {names.map((name) => (
      <Hint key={name} label={`Make it ${name}`}>
        <button type="button">{name}</button>
      </Hint>
    ))}
    <p>Empty place</p>
  </TooltipProvider>
);

/** The property worth pinning is not the styling: it is that a tooltip ADDS to a control
 *  rather than replacing it, and that the trigger keeps its own element and semantics. */
describe.each([
  ["with the browser's popover", true],
  ["in a browser without it", false],
])("Tooltip, %s", (_, has) => {
  let take = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    if (has) take = givePopover();
  });
  afterEach(() => {
    act(() => void vi.runOnlyPendingTimers());
    vi.useRealTimers();
    take();
    take = () => {};
  });

  it("renders its label when open", () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>Group</TooltipTrigger>
          <TooltipContent>One flat list, earliest schedule first</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(screen.getByText("One flat list, earliest schedule first")).toBeVisible();
    expect(button("Group")).toHaveAttribute("type", "button");
  });

  it("keeps the trigger's own element and accessible name (asChild)", () => {
    // The control must stay a button called "All links": a tooltip that renamed it would take away
    // the very thing it is there to explain.
    render(
      <TooltipProvider>
        <Hint label="Show every dependency at once">
          <button type="button" aria-pressed="false">
            All links
          </button>
        </Hint>
      </TooltipProvider>,
    );
    expect(button("All links")).toHaveAttribute("aria-pressed", "false");
  });

  it("does not make a text field into something else", () => {
    render(
      <TooltipProvider>
        <Hint label="Two letters or more">
          <Input aria-label="Words" />
        </Hint>
      </TooltipProvider>,
    );
    expect(screen.getByRole("textbox", { name: "Words" })).not.toHaveAttribute("type", "button");
  });

  /** The `title` attributes Hint replaced were often conditional, and an absent label has
   *  to mean "no tooltip" rather than "a tooltip containing nothing": otherwise every collapsed
   *  sidebar trigger and every unlocked member row grew an empty black box on hover. */
  it("renders no tooltip at all when the label is absent", () => {
    render(
      <TooltipProvider>
        <Hint label={undefined}>
          <button type="button">Remove</button>
        </Hint>
      </TooltipProvider>,
    );
    // A trigger carries its own state attribute; the bare child must not have one.
    expect(button("Remove")).not.toHaveAttribute("data-state");
  });

  it("opens when the pointer has rested, and is not in the page before", () => {
    render(<Bar />);
    rest(button("Bold"));
    wait(240);
    expect(texts()).toEqual([]);
    wait(20);
    expect(texts()).toEqual(["Make it Bold"]);
    expect(tips()[0]).toHaveAttribute("data-state", "delayed-open");
  });

  it("does not open when the pointer only passes", () => {
    render(<Bar />);
    rest(button("Bold"));
    wait(100);
    leave(button("Bold"));
    wait(1000);
    expect(texts()).toEqual([]);
  });

  it("opens at once along a row, without moving, and there is never a second one", () => {
    render(<Bar />);
    rest(button("Bold"));
    wait(300);
    leave(button("Bold"));
    rest(button("Italic"));
    expect(texts()).toEqual(["Make it Italic"]);
    expect(tips()[0]).toHaveAttribute("data-state", "instant-open");
    leave(button("Italic"));
    wait(300);
    rest(button("Bold"));
    expect(texts()).toEqual(["Make it Bold"]);
  });

  it("waits again after a pause", () => {
    render(<Bar />);
    rest(button("Bold"));
    wait(300);
    leave(button("Bold"));
    wait(130);
    wait(450);
    rest(button("Italic"));
    expect(texts()).toEqual([]);
    wait(260);
    expect(texts()).toEqual(["Make it Italic"]);
  });

  it("stays while the pointer is on it, and goes soon after", () => {
    render(<Bar />);
    rest(button("Bold"));
    wait(300);
    leave(button("Bold"));
    fireEvent.pointerEnter(tips()[0]!, { pointerType: "mouse" });
    wait(1000);
    expect(texts()).toEqual(["Make it Bold"]);
    leave(tips()[0]!);
    wait(130);
    expect(texts()).toEqual([]);
  });

  it("opens at once when the keyboard reaches the control, and closes when it leaves", () => {
    render(<Bar />);
    act(() => button("Bold").focus());
    expect(texts()).toEqual(["Make it Bold"]);
    act(() => button("Italic").focus());
    expect(texts()).toEqual(["Make it Italic"]);
    act(() => button("Italic").blur());
    expect(texts()).toEqual([]);
  });

  it("a finger opens nothing, not by resting and not by the focus it brings", () => {
    render(<Bar />);
    const bold = button("Bold");
    rest(bold, "touch");
    fireEvent.pointerDown(bold, { pointerType: "touch" });
    wait(1000);
    fireEvent.pointerUp(bold, { pointerType: "touch" });
    act(() => bold.focus());
    fireEvent.click(bold);
    wait(1000);
    expect(texts()).toEqual([]);
    // And the keyboard still works after it.
    act(() => bold.blur());
    act(() => bold.focus());
    expect(texts()).toEqual(["Make it Bold"]);
  });

  it("closes when the control is pressed, and stays closed until the pointer comes back", () => {
    render(<Bar />);
    const bold = button("Bold");
    rest(bold);
    wait(300);
    fireEvent.pointerDown(bold);
    expect(texts()).toEqual([]);
    fireEvent.click(bold);
    rest(bold);
    wait(1000);
    expect(texts()).toEqual([]);
    leave(bold);
    wait(1000);
    rest(bold);
    wait(300);
    expect(texts()).toEqual(["Make it Bold"]);
  });

  it("closes on a press elsewhere, and when what is around the control scrolls", () => {
    render(<Bar />);
    act(() => button("Bold").focus());
    fireEvent.pointerDown(screen.getByText("Empty place"));
    fireEvent.pointerUp(screen.getByText("Empty place"));
    expect(texts()).toEqual([]);
    act(() => button("Italic").focus());
    fireEvent.scroll(screen.getByText("Empty place"));
    expect(texts()).toEqual(["Make it Italic"]);
    fireEvent.scroll(document);
    expect(texts()).toEqual([]);
  });

  it("describes its control to a screen reader only while it is open", () => {
    render(<Bar />);
    expect(button("Bold")).not.toHaveAccessibleDescription();
    act(() => button("Bold").focus());
    expect(button("Bold")).toHaveAccessibleDescription("Make it Bold");
  });

  it("one Escape closes the tooltip and leaves our Dialog open", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Settings</DialogTitle>
          <Bar />
        </DialogContent>
      </Dialog>,
    );
    act(() => button("Italic").focus());
    expect(texts()).toEqual(["Make it Italic"]);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(texts()).toEqual([]);
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("tells an owner who keeps the state, and lets the owner decide", () => {
    const onOpenChange = vi.fn();
    render(
      <TooltipProvider>
        <Tooltip open={false} onOpenChange={onOpenChange}>
          <TooltipTrigger>Group</TooltipTrigger>
          <TooltipContent>One flat list</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    act(() => button("Group").focus());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(texts()).toEqual([]);
  });

  // What a tooltip was asked for is drawn a moment later. A focus can come and go before that (#748).
  const Told = ({ onOpenChange, open }: { onOpenChange: (open: boolean) => void; open?: boolean }) => (
    <TooltipProvider>
      <Tooltip open={open} onOpenChange={onOpenChange}>
        <TooltipTrigger>Group</TooltipTrigger>
        <TooltipContent>One flat list</TooltipContent>
      </Tooltip>
      <input aria-label="Elsewhere" />
    </TooltipProvider>
  );
  const said = (spy: ReturnType<typeof vi.fn>) => spy.mock.calls.map(([open]) => open);
  const elsewhere = () => screen.getByRole("textbox", { name: "Elsewhere" });

  it.each([
    ["", React.Fragment],
    [", in StrictMode", React.StrictMode],
  ])("a focus that comes and goes in one step leaves nothing open%s", (_, Around) => {
    const onOpenChange = vi.fn();
    render(
      <Around>
        <Told onOpenChange={onOpenChange} />
      </Around>,
    );
    act(() => {
      button("Group").focus();
      elsewhere().focus();
    });
    expect(texts()).toEqual([]);
    expect(said(onOpenChange)).toEqual([true, false]);
  });

  it("a blur and a focus in one step leave it open", () => {
    const onOpenChange = vi.fn();
    render(<Told onOpenChange={onOpenChange} />);
    act(() => button("Group").focus());
    act(() => {
      elsewhere().focus();
      button("Group").focus();
    });
    expect(texts()).toEqual(["One flat list"]);
    expect(said(onOpenChange)).toEqual([true, false, true]);
  });

  it("is told of each change once, also when two things close it in one step", () => {
    const onOpenChange = vi.fn();
    render(<Told onOpenChange={onOpenChange} />);
    act(() => button("Group").focus());
    act(() => {
      fireEvent.click(button("Group"));
      elsewhere().focus();
    });
    expect(said(onOpenChange)).toEqual([true, false]);
  });

  it("an owner who does not open it is asked again at the next focus", () => {
    const onOpenChange = vi.fn();
    render(<Told open={false} onOpenChange={onOpenChange} />);
    act(() => button("Group").focus());
    act(() => elsewhere().focus());
    act(() => button("Group").focus());
    expect(said(onOpenChange)).toEqual([true, true]);
    expect(texts()).toEqual([]);
  });

  it("an owner who does not close it is asked again the next time", () => {
    const onOpenChange = vi.fn();
    render(<Told open onOpenChange={onOpenChange} />);
    act(() => button("Group").focus());
    act(() => elsewhere().focus());
    act(() => button("Group").focus());
    act(() => elsewhere().focus());
    expect(said(onOpenChange)).toEqual([false, false]);
    expect(texts()).toEqual(["One flat list"]);
  });

  it("an owner who opens it unasked is asked to close it", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Told open={false} onOpenChange={onOpenChange} />);
    act(() => button("Group").focus());
    rerender(<Told open onOpenChange={onOpenChange} />);
    act(() => elsewhere().focus());
    expect(said(onOpenChange)).toEqual([true, false]);
  });

  it("a pointer that comes and leaves before it opens asks for nothing", () => {
    const onOpenChange = vi.fn();
    render(<Told onOpenChange={onOpenChange} />);
    act(() => {
      rest(button("Group"));
      leave(button("Group"));
    });
    wait(1000);
    expect(said(onOpenChange)).toEqual([]);
  });

  it("along a row by the keyboard, faster than it is drawn, only the last one stands", () => {
    render(<Bar />);
    act(() => {
      button("Bold").focus();
      button("Italic").focus();
      button("Bold").focus();
      button("Italic").focus();
    });
    expect(texts()).toEqual(["Make it Italic"]);
    act(() => button("Italic").blur());
    expect(texts()).toEqual([]);
  });

  it("leaves our Dialog its Escape when the focus came and went in one step", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Edit</DialogTitle>
          <Bar />
          <input aria-label="Elsewhere" />
        </DialogContent>
      </Dialog>,
    );
    act(() => elsewhere().focus()); // the dialog gave the focus to its first button: away from it, so that it can come anew
    wait(200);
    expect(texts()).toEqual([]);
    act(() => {
      button("Bold").focus();
      elsewhere().focus();
    });
    expect(texts()).toEqual([]);
    fireEvent.keyDown(elsewhere(), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("calls the caller's own handlers, and one that prevents the event opens nothing", () => {
    const onFocus = vi.fn((event: React.FocusEvent) => event.preventDefault());
    const onClick = vi.fn();
    render(
      <TooltipProvider>
        <Hint label="Make it bold">
          <button type="button" onFocus={onFocus} onClick={onClick}>
            Bold
          </button>
        </Hint>
      </TooltipProvider>,
    );
    act(() => button("Bold").focus());
    fireEvent.click(button("Bold"));
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledOnce();
    expect(texts()).toEqual([]);
  });

  it("closing by itself does not leave a timer that opens it after its control is gone", () => {
    const { unmount } = render(<Bar />);
    rest(button("Bold"));
    unmount();
    wait(1000);
    expect(texts()).toEqual([]);
    expect(document.body.querySelector("[data-8gn1-tooltip-content]")).toBeNull();
  });

  it("wears the foundations: a corner, a text size and a width from the theme, no number of its own", () => {
    render(<Bar />);
    act(() => button("Bold").focus());
    const tip = tips()[0]!;
    expect(tip).toHaveAttribute("data-8gn1-tooltip-content", "");
    expect(tip).toHaveClass("corner-sm", "text-caption", "bg-foreground", "text-surface", "shadow-overlay");
    expect(tip).not.toHaveClass("role-default");
    expect(tip.className).not.toMatch(/\[\d/);
  });
});

describe("Tooltip, on the browser's popover", () => {
  let take = () => {};
  beforeEach(() => void (take = givePopover()));
  afterEach(() => take());

  it("lies in the region of its control and at its start, so that it takes its density and moves nothing", () => {
    render(
      <Density value="compact">
        <Bar />
      </Density>,
    );
    act(() => button("Italic").focus());
    const region = document.querySelector("[data-density]")!;
    expect(region.firstElementChild).toContainElement(tips()[0]!);
    expect(button("Italic").nextElementSibling).toBe(screen.getByText("Empty place"));
    act(() => button("Italic").blur());
    expect(region.firstElementChild).toBe(button("Bold"));
  });

  it("does not close the panel it lies in, and one Escape closes only the tooltip", () => {
    render(
      <Popover defaultOpen>
        <PopoverTrigger>Format</PopoverTrigger>
        <PopoverContent aria-label="Format">
          <Bar />
        </PopoverContent>
      </Popover>,
    );
    const panel = screen.getByRole("dialog", { name: "Format" });
    act(() => button("Italic").focus());
    expect(panel).toContainElement(tips()[0]!);
    expect(panel).toHaveAttribute("data-state", "open");
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(texts()).toEqual([]);
    expect(panel).toHaveAttribute("data-state", "open");
  });
});

it("says what is missing when there is no provider", () => {
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<Hint label="Bold"><button type="button">B</button></Hint>)).toThrow("TooltipProvider");
  quiet.mockRestore();
});
