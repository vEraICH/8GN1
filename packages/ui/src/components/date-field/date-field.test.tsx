import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { DateField, keepOpenWhileEditing } from "./date-field";

describe("DateField", () => {
  const day = (iso: string) => `day ${iso}`;
  const input = () => screen.getByLabelText<HTMLInputElement>("Due");
  const pick = (v: string) => fireEvent.change(input(), { target: { value: v } });
  const type = (v: string) => { fireEvent.keyDown(input(), { key: "3" }); pick(v); };
  const setup = (value = "2026-12-29") => {
    const onValueChange = vi.fn();
    const Host = () => {
      const [v, setV] = React.useState(value);
      return <DateField inline label="Due" format={day} value={v} onValueChange={(n) => { onValueChange(n); setV(n); }} />;
    };
    render(<Host />);
    return onValueChange;
  };
  const touch = () => vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === "(pointer: coarse)" }));
  afterEach(() => vi.unstubAllGlobals());

  it("reads as the app writes a day, or 'No date'", () => {
    setup();
    expect(screen.getByText("day 2026-12-29")).toBeInTheDocument();
    pick("");
    expect(screen.getByText("No date")).toBeInTheDocument();
  });

  it("takes its own words for no date, framed and inline", () => {
    render(
      <>
        <DateField label="Due" format={day} value="" emptyLabel="Not set" onValueChange={() => {}} />
        <DateField inline label="Start" format={day} value="" emptyLabel="ยังไม่กำหนด" onValueChange={() => {}} />
      </>,
    );
    expect(screen.getByText("Not set")).toBeInTheDocument();
    expect(screen.getByText("ยังไม่กำหนด")).toBeInTheDocument();
    expect(screen.queryByText("No date")).toBeNull();
  });

  it("a press opens the platform's calendar, and a picked day commits at once, one time", () => {
    const onValueChange = setup();
    const showPicker = vi.fn();
    input().showPicker = showPicker;
    fireEvent.click(input());
    expect(showPicker).toHaveBeenCalledOnce();
    pick("2026-12-31");
    expect(onValueChange.mock.calls).toEqual([["2026-12-31"]]);
    fireEvent.blur(input());
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("moving through the open calendar with the arrow keys commits once, when the calendar closes", () => {
    const onValueChange = setup();
    fireEvent.click(input());
    // What Chromium sends: an `input` for every day passed, then one `change` when Enter closes the calendar.
    for (const d of ["2026-12-30", "2026-12-31", "2027-01-01"]) fireEvent.input(input(), { target: { value: d } });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByText("day 2027-01-01")).toBeInTheDocument();
    input().dispatchEvent(new Event("change", { bubbles: true }));
    fireEvent.blur(input());
    expect(onValueChange.mock.calls).toEqual([["2027-01-01"]]);
  });

  it("...or once when the calendar is left by a click elsewhere: the blur comes first, then the change", () => {
    const onValueChange = setup();
    fireEvent.click(input());
    fireEvent.input(input(), { target: { value: "2026-12-30" } });
    fireEvent.blur(input());
    input().dispatchEvent(new Event("change", { bubbles: true }));
    expect(onValueChange.mock.calls).toEqual([["2026-12-30"]]);
  });

  it("framed, in a form, every change is reported at once, on touch too", () => {
    touch();
    const onValueChange = vi.fn();
    const Host = () => {
      const [v, setV] = React.useState("");
      return <DateField label="Due" format={day} value={v} onValueChange={(n) => { onValueChange(n); setV(n); }} />;
    };
    render(<Host />);
    pick("2026-12-30");
    pick("2026-12-31");
    fireEvent.blur(input());
    expect(onValueChange.mock.calls).toEqual([["2026-12-30"], ["2026-12-31"]]);
  });

  it("a typed date commits on Enter, not per key", () => {
    const onValueChange = setup();
    type("2026-12-03");
    type("2026-12-30");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByText("day 2026-12-30")).toBeInTheDocument();
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.blur(input());
    expect(onValueChange.mock.calls).toEqual([["2026-12-30"]]);
  });

  it("…or on leaving the field; an unchanged value commits nothing", () => {
    const onValueChange = setup();
    type("2026-12-30");
    fireEvent.blur(input());
    expect(onValueChange.mock.calls).toEqual([["2026-12-30"]]);
    type("2026-12-31");
    type("2026-12-30");
    fireEvent.blur(input());
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("typing, then picking in the calendar, commits the pick at once", () => {
    const onValueChange = setup();
    type("2026-12-03");
    fireEvent.click(input());
    pick("2027-01-04");
    expect(onValueChange.mock.calls).toEqual([["2027-01-04"]]);
    expect(screen.getByText("day 2027-01-04")).toBeInTheDocument();
    fireEvent.blur(input());
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("a half-typed date is dropped, never saved as 'no date'", () => {
    const onValueChange = setup();
    fireEvent.keyDown(input(), { key: "Backspace" });
    pick("");
    Object.defineProperty(input(), "validity", { configurable: true, value: { badInput: true } });
    fireEvent.blur(input());
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByText("day 2026-12-29")).toBeInTheDocument();
  });

  it("on a touch screen several changes are one commit, when the field loses focus", () => {
    touch();
    const onValueChange = setup();
    fireEvent.click(input());
    for (const d of ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-04"]) pick(d);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByText("day 2027-01-04")).toBeInTheDocument();
    fireEvent.blur(input());
    expect(onValueChange.mock.calls).toEqual([["2027-01-04"]]);
  });

  it("Escape restores a draft and keeps the dialog around it open; the next Escape closes it", () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} onEscapeKeyDown={keepOpenWhileEditing}>
          <DialogTitle>Task</DialogTitle>
          <DateField inline label="Due" format={day} value="2026-12-29" onValueChange={onValueChange} />
        </DialogContent>
      </Dialog>,
    );
    type("2026-12-30");
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(screen.getByText("day 2026-12-29")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("DateField, its two looks", () => {
  const day = (iso: string) => `day ${iso}`;
  const root = () => document.querySelector("[data-8gn1-date-field]")!;
  const field = (props: { inline?: boolean; size?: "xs" | "sm" | "md" | "lg" }) => <DateField label="Due" format={day} value="2026-12-29" onValueChange={() => {}} {...props} />;

  it.each(["xs", "sm", "md", "lg"] as const)("is as high as a control at size %s, framed and inline", (size) => {
    const { rerender } = render(field({ size }));
    expect(root()).toHaveClass(`control-${size}`, "bg-surface", "border-border-strong");
    rerender(field({ size, inline: true }));
    expect(root()).toHaveClass(`control-${size}`, "border-transparent", "-ml-2");
    expect(root()).not.toHaveClass("bg-surface");
  });

  it("is framed and md unless told otherwise, with the calendar mark; inline has none", () => {
    const { rerender } = render(field({}));
    expect(root()).toHaveClass("control-md", "w-full");
    expect(root().querySelector("svg")).not.toBeNull();
    rerender(field({ inline: true }));
    expect(root().querySelector("svg")).toBeNull();
  });
});
