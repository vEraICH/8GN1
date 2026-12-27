import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dialog, DialogContent, DialogTitle } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Field } from "../src/components/input/input";
import { InlineDate, keepOpenWhileEditing } from "../src/components/inline-date/inline-date";
import { InlineValue } from "../src/components/inline-value/inline-value";

describe("A horizontal Field and InlineValue", () => {
  it("shows the label and a named value that opens its menu from the keyboard", async () => {
    render(
      <Field label="Status" orientation="horizontal">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><InlineValue aria-label="Status: To do">To do</InlineValue></DropdownMenuTrigger>
          <DropdownMenuContent><DropdownMenuItem>Done</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </Field>,
    );
    expect(screen.getByText("Status")).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Status: To do" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("menuitem", { name: "Done" })).toBeInTheDocument();
  });
});

describe("InlineDate", () => {
  const day = (iso: string) => `day ${iso}`;
  const input = () => screen.getByLabelText<HTMLInputElement>("Due");
  const pick = (v: string) => fireEvent.change(input(), { target: { value: v } });
  const type = (v: string) => { fireEvent.keyDown(input(), { key: "3" }); pick(v); };
  const setup = (value = "2026-12-29") => {
    const onCommit = vi.fn();
    const Host = () => {
      const [v, setV] = React.useState(value);
      return <InlineDate label="Due" format={day} value={v} onCommit={(n) => { onCommit(n); setV(n); }} />;
    };
    render(<Host />);
    return onCommit;
  };
  const touch = () => vi.stubGlobal("matchMedia", (q: string) => ({ matches: q === "(pointer: coarse)" }));
  afterEach(() => vi.unstubAllGlobals());

  it("reads as the app writes a day, or 'No date'", () => {
    setup();
    expect(screen.getByText("day 2026-12-29")).toBeInTheDocument();
    pick("");
    expect(screen.getByText("No date")).toBeInTheDocument();
  });

  it("a press opens the platform's calendar, and a picked day commits at once, one time", () => {
    const onCommit = setup();
    const showPicker = vi.fn();
    input().showPicker = showPicker;
    fireEvent.click(input());
    expect(showPicker).toHaveBeenCalledOnce();
    pick("2026-12-31");
    expect(onCommit.mock.calls).toEqual([["2026-12-31"]]);
    fireEvent.blur(input());
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it("moving through the open calendar with the arrow keys commits once, when the calendar closes", () => {
    const onCommit = setup();
    fireEvent.click(input());
    // What Chromium sends: an `input` for every day passed, then one `change` when Enter closes the calendar.
    for (const d of ["2026-12-30", "2026-12-31", "2027-01-01"]) fireEvent.input(input(), { target: { value: d } });
    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByText("day 2027-01-01")).toBeInTheDocument();
    input().dispatchEvent(new Event("change", { bubbles: true }));
    fireEvent.blur(input());
    expect(onCommit.mock.calls).toEqual([["2027-01-01"]]);
  });

  it("...or once when the calendar is left by a click elsewhere: the blur comes first, then the change", () => {
    const onCommit = setup();
    fireEvent.click(input());
    fireEvent.input(input(), { target: { value: "2026-12-30" } });
    fireEvent.blur(input());
    input().dispatchEvent(new Event("change", { bubbles: true }));
    expect(onCommit.mock.calls).toEqual([["2026-12-30"]]);
  });

  it("in a form (boxed) every change is reported at once, on touch too", () => {
    touch();
    const onCommit = vi.fn();
    const Host = () => {
      const [v, setV] = React.useState("");
      return <InlineDate boxed label="Due" format={day} value={v} onCommit={(n) => { onCommit(n); setV(n); }} />;
    };
    render(<Host />);
    pick("2026-12-30");
    pick("2026-12-31");
    fireEvent.blur(input());
    expect(onCommit.mock.calls).toEqual([["2026-12-30"], ["2026-12-31"]]);
  });

  it("a typed date commits on Enter, not per key", () => {
    const onCommit = setup();
    type("2026-12-03");
    type("2026-12-30");
    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByText("day 2026-12-30")).toBeInTheDocument();
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.blur(input());
    expect(onCommit.mock.calls).toEqual([["2026-12-30"]]);
  });

  it("…or on leaving the field; an unchanged value commits nothing", () => {
    const onCommit = setup();
    type("2026-12-30");
    fireEvent.blur(input());
    expect(onCommit.mock.calls).toEqual([["2026-12-30"]]);
    type("2026-12-31");
    type("2026-12-30");
    fireEvent.blur(input());
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it("typing, then picking in the calendar, commits the pick at once", () => {
    const onCommit = setup();
    type("2026-12-03");
    fireEvent.click(input());
    pick("2027-01-04");
    expect(onCommit.mock.calls).toEqual([["2027-01-04"]]);
    expect(screen.getByText("day 2027-01-04")).toBeInTheDocument();
    fireEvent.blur(input());
    expect(onCommit).toHaveBeenCalledOnce();
  });

  it("a half-typed date is dropped, never saved as 'no date'", () => {
    const onCommit = setup();
    fireEvent.keyDown(input(), { key: "Backspace" });
    pick("");
    Object.defineProperty(input(), "validity", { configurable: true, value: { badInput: true } });
    fireEvent.blur(input());
    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByText("day 2026-12-29")).toBeInTheDocument();
  });

  it("on a touch screen several changes are one commit, when the field loses focus", () => {
    touch();
    const onCommit = setup();
    fireEvent.click(input());
    for (const d of ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-04"]) pick(d);
    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByText("day 2027-01-04")).toBeInTheDocument();
    fireEvent.blur(input());
    expect(onCommit.mock.calls).toEqual([["2027-01-04"]]);
  });

  it("Escape restores a draft and keeps the dialog around it open; the next Escape closes it", () => {
    const onCommit = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} onEscapeKeyDown={keepOpenWhileEditing}>
          <DialogTitle>Task</DialogTitle>
          <InlineDate label="Due" format={day} value="2026-12-29" onCommit={onCommit} />
        </DialogContent>
      </Dialog>,
    );
    type("2026-12-30");
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(screen.getByText("day 2026-12-29")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onCommit).not.toHaveBeenCalled();
  });
});
