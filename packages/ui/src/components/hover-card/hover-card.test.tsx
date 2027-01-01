import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { givePopover } from "../../lib/testing/give-popover";
import { Density } from "../density/density";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { HOVER_CARD_CLOSE_MS, HOVER_CARD_OPEN_MS, HoverCard, HoverCardContent, type HoverCardProps, HoverCardTrigger } from "./hover-card";

const card = () => {
  const el = document.querySelector<HTMLElement>("[data-8gn1-hover-card-content]");
  return el?.dataset.state === "open" ? el : null;
};
const link = () => screen.getByRole("link", { name: "The map", hidden: true });
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const rest = (el: Element, pointerType = "mouse") => fireEvent.pointerMove(el, { pointerType });
const leave = (el: Element, pointerType = "mouse") => fireEvent.pointerLeave(el, { pointerType });
const Map = ({ onClick, ...root }: HoverCardProps & { onClick?: React.MouseEventHandler }) => (
  <div>
    <p>
      Blocked by{" "}
      <HoverCard {...root}>
        <HoverCardTrigger asChild>
          <a href="#map" onClick={onClick}>
            The map
          </a>
        </HoverCardTrigger>
        <HoverCardContent>
          <h4>Cutover runbook</h4>
          <a href="#owner">Robin</a>
        </HoverCardContent>
      </HoverCard>
      .
    </p>
    <span>Empty place</span>
  </div>
);

describe.each([
  ["with the browser's popover", true],
  ["in a browser without it", false],
])("HoverCard, %s", (_, has) => {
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

  // The card stands on the tooltip's hook: with no delay, a focus that comes and goes in one step must leave nothing (#748).
  it("a focus that comes and goes in one step leaves no card, and tells its owner both changes", () => {
    const onOpenChange = vi.fn();
    render(<Map openDelay={0} onOpenChange={onOpenChange} />);
    act(() => {
      link().focus();
      link().blur();
    });
    wait(1000);
    expect(card()).toBeNull();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("renders structured preview content when open", () => {
    render(<Map open />);
    expect(screen.getByRole("heading", { name: "Cutover runbook" })).toBeVisible();
  });

  it("opens below and start-aligned by default", () => {
    // Not cosmetic on a timeline: the track to the RIGHT of a bar is where a forward dependency connector runs, and
    // hover reveals those connectors. A card anywhere else would cover what the same gesture just drew.
    render(<Map open />);
    expect(card()).toHaveAttribute("data-side", "bottom");
    expect(card()).toHaveAttribute("data-align", "start");
  });

  it("carries delays slow enough for a dense grid", () => {
    // A card that opens as fast as a tooltip chases the pointer across a chart; one that closes
    // instantly cannot be moved onto and read. These two numbers are the whole feel of the feature.
    expect(HOVER_CARD_OPEN_MS).toBeGreaterThanOrEqual(250);
    expect(HOVER_CARD_CLOSE_MS).toBeGreaterThanOrEqual(100);
    render(<Map />);
    rest(link());
    wait(HOVER_CARD_OPEN_MS - 10);
    expect(card()).toBeNull();
    wait(20);
    expect(card()).not.toBeNull();
    leave(link());
    wait(HOVER_CARD_CLOSE_MS - 10);
    expect(card()).not.toBeNull();
    wait(20);
    expect(card()).toBeNull();
  });

  it("takes other delays", () => {
    render(<Map openDelay={50} closeDelay={500} />);
    rest(link());
    wait(60);
    expect(card()).not.toBeNull();
    leave(link());
    wait(400);
    expect(card()).not.toBeNull();
    wait(110);
    expect(card()).toBeNull();
  });

  it("stays while the pointer is on it", () => {
    render(<Map />);
    rest(link());
    wait(410);
    leave(link());
    fireEvent.pointerEnter(card()!, { pointerType: "mouse" });
    wait(1000);
    expect(card()).not.toBeNull();
    leave(card()!);
    wait(130);
    expect(card()).toBeNull();
  });

  it("stays while its text is marked, until a press elsewhere", () => {
    render(<Map />);
    rest(link());
    wait(410);
    const heading = screen.getByText("Cutover runbook");
    fireEvent.pointerDown(heading);
    document.getSelection()!.selectAllChildren(heading);
    leave(card()!);
    fireEvent.pointerUp(screen.getByText("Empty place"));
    wait(1000);
    expect(card()).not.toBeNull();
    fireEvent.pointerDown(screen.getByText("Empty place"));
    fireEvent.pointerUp(screen.getByText("Empty place"));
    expect(card()).toBeNull();
    document.getSelection()!.removeAllRanges();
  });

  it("opens from the keyboard too, after the same wait, and nothing in it can take the focus by Tab", () => {
    render(<Map />);
    act(() => link().focus());
    expect(card()).toBeNull();
    wait(410);
    expect(card()).not.toBeNull();
    expect(screen.getByRole("link", { name: "Robin" })).toHaveAttribute("tabindex", "-1");
    act(() => link().blur());
    expect(card()).toBeNull();
  });

  it("a finger opens nothing, and the link still gets its tap", () => {
    const onClick = vi.fn();
    render(<Map onClick={onClick} />);
    rest(link(), "touch");
    fireEvent.pointerDown(link(), { pointerType: "touch" });
    fireEvent.pointerUp(link(), { pointerType: "touch" });
    act(() => link().focus());
    fireEvent.click(link());
    wait(1000);
    expect(card()).toBeNull();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not take the click from a control that has a handler of its own", () => {
    const own = vi.fn();
    const Own = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>((props, ref) => <button ref={ref} onClick={own} {...props} />);
    render(
      <HoverCard>
        <HoverCardTrigger asChild>
          <Own>Row</Own>
        </HoverCardTrigger>
        <HoverCardContent>Details</HoverCardContent>
      </HoverCard>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Row" }));
    expect(own).toHaveBeenCalledOnce();
  });

  it("the keyboard still opens it after a click that the page took for itself", () => {
    render(<Map onClick={(event) => event.preventDefault()} />);
    fireEvent.pointerDown(link());
    fireEvent.click(link());
    act(() => link().focus());
    wait(410);
    expect(card()).not.toBeNull();
  });

  it("follows its link and does not close when the page scrolls", () => {
    render(<Map defaultOpen />);
    fireEvent.scroll(document);
    expect(card()).not.toBeNull();
  });

  it("one Escape closes the card and leaves our Dialog open", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Settings</DialogTitle>
          <Map defaultOpen />
        </DialogContent>
      </Dialog>,
    );
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(card()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("stands outside the sentence its link is in, and React has nothing to complain about", () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<Map open />);
    expect(card()!.closest("p")).toBeNull();
    expect(said).not.toHaveBeenCalled();
    said.mockRestore();
  });

  it("wears the foundations: border, corner and shadow of a floating panel, no number of its own", () => {
    render(<Map open />);
    expect(card()).toHaveClass("border", "border-border", "corner-md", "shadow-overlay", "text-caption", "role-default", "w-80", "p-0", "overflow-hidden");
    expect(card()).not.toHaveClass("p-1", "overflow-visible", "text-body");
    expect(card()!.className).not.toMatch(/-\[\d/);
  });
});

describe("HoverCard, on the browser's popover", () => {
  let take = () => {};
  beforeEach(() => void (take = givePopover()));
  afterEach(() => take());

  it("takes the density of its region", () => {
    render(
      <Density value="comfortable">
        <Map open />
      </Density>,
    );
    expect(card()!.closest("[data-density]")).toHaveAttribute("data-density", "comfortable");
  });
});
