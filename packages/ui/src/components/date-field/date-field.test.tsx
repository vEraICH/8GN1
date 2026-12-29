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

describe("DateField, a year of more than four digits", () => {
  const input = () => screen.getByLabelText<HTMLInputElement>("Due");
  const words = () => input().parentElement!.textContent;
  const set = (v: string) => fireEvent.change(input(), { target: { value: v } });
  const type = (...days: string[]) => days.forEach((v) => (fireEvent.keyDown(input(), { key: "7" }), set(v)));
  /** What an app's `format` may do: it throws on anything that is not a day of four digits (#541). */
  const format = (iso: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new RangeError(`Invalid time value: ${iso}`);
    return `day ${iso}`;
  };
  const setup = (inline: boolean, start = "2026-12-29") => {
    const onValueChange = vi.fn();
    let change = (_: string) => {};
    const Host = () => {
      const [v, setV] = React.useState(start);
      change = setV;
      return <DateField inline={inline} label="Due" format={format} value={v} onValueChange={(n) => { onValueChange(n); setV(n); }} />;
    };
    render(<React.StrictMode><Host /></React.StrictMode>);
    return { onValueChange, fromApp: (v: string) => React.act(() => change(v)) };
  };
  const looks = [["framed", false], ["inline", true]] as const;

  it.each(looks)("%s: the field keeps it, the words stay at the last day, nothing is reported", (_, inline) => {
    const { onValueChange } = setup(inline);
    type("2027-03-12", "20277-03-12", "202777-03-12");
    expect(input().value).toBe("202777-03-12");
    expect(words()).toBe("day 2027-03-12");
    expect(input()).toHaveAttribute("data-unsaved");
    expect(onValueChange.mock.calls).toEqual(inline ? [] : [["2027-03-12"]]);
  });

  it.each(looks)("%s: leaving the field, or Enter, brings the old date back", (_, inline) => {
    // Framed has reported 2027 on the way, so that is its old date.
    const old = inline ? "2026-12-29" : "2027-03-12";
    const { onValueChange } = setup(inline);
    for (const leave of [() => fireEvent.blur(input()), () => fireEvent.keyDown(input(), { key: "Enter" })]) {
      type("2027-03-12", "20277-03-12");
      leave();
      expect(input().value).toBe(old);
      expect(words()).toBe(`day ${old}`);
      expect(input()).not.toHaveAttribute("data-unsaved");
    }
    expect(onValueChange.mock.calls).toEqual(inline ? [] : [["2027-03-12"]]);
  });

  it.each(looks)("%s: put in at once, as by a paste or a picker, the same; Escape takes it out", (_, inline) => {
    const { onValueChange } = setup(inline);
    set("20277-05-01");
    expect(input().value).toBe("20277-05-01");
    expect(words()).toBe("day 2026-12-29");
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(input().value).toBe("2026-12-29");
    expect(input()).not.toHaveAttribute("data-unsaved");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each(looks)("%s: picked in the calendar, it stays in the field until the field is left", (_, inline) => {
    const { onValueChange } = setup(inline);
    fireEvent.click(input());
    fireEvent.input(input(), { target: { value: "20277-05-01" } });
    React.act(() => void input().dispatchEvent(new Event("change", { bubbles: true })));
    expect(input().value).toBe("20277-05-01");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each(looks)("%s: a day of four digits after it is taken as ever", (_, inline) => {
    const { onValueChange } = setup(inline);
    type("20277-03-12", "2028-03-12");
    expect(input().value).toBe("2028-03-12"); // before leaving too: the long year is no longer held
    fireEvent.blur(input());
    expect(input().value).toBe("2028-03-12");
    expect(words()).toBe("day 2028-03-12");
    expect(onValueChange.mock.calls).toEqual([["2028-03-12"]]);
  });

  it("a new date from the app does not take away what is in the field; the words and the way back follow it", () => {
    const { fromApp } = setup(true);
    type("20277-03-12");
    fromApp("2030-01-02");
    expect(input().value).toBe("20277-03-12");
    expect(words()).toBe("day 2030-01-02");
    fireEvent.blur(input());
    expect(input().value).toBe("2030-01-02");
  });

  it.each(looks)("%s: a year below 1000 is shown, not reported, and leaving brings the old date back", (_, inline) => {
    const { onValueChange } = setup(inline);
    for (const day of ["0002-03-12", "0027-03-12", "0202-03-12"]) {
      type(day);
      expect(words()).toBe(`day ${day}`);
    }
    fireEvent.blur(input());
    expect(words()).toBe("day 2026-12-29");
    expect(input().value).toBe("2026-12-29");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each(looks)("%s: Firefox makes 0007 of one digit too many, and says so only as the field is left", (_, inline) => {
    const { onValueChange } = setup(inline);
    type("2027-03-12");
    fireEvent.input(input(), { target: { value: "0007-03-12" } });
    React.act(() => void input().dispatchEvent(new Event("change", { bubbles: true })));
    fireEvent.blur(input());
    expect(words()).toBe(inline ? "day 2026-12-29" : "day 2027-03-12");
    expect(onValueChange.mock.calls).toEqual(inline ? [] : [["2027-03-12"]]);
  });

  it.each(["2026-12-25T10:00:00Z", "25/12/2026", "0950-06-01"])("the app's own value %s goes to its own format as it is, and nothing is reported", (own) => {
    const onValueChange = vi.fn();
    render(<DateField label="Due" format={(v) => `own ${v}`} value={own} onValueChange={onValueChange} />);
    expect(words()).toBe(`own ${own}`);
    fireEvent.blur(input());
    set("20277-05-01");
    expect(words()).toBe(`own ${own}`);
    fireEvent.blur(input());
    expect(words()).toBe(`own ${own}`);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("with no date before, the words stay empty and the field is empty again after", () => {
    setup(true, "");
    set("20277-05-01");
    expect(words()).toBe("No date");
    fireEvent.blur(input());
    expect(input().value).toBe("");
  });

  /** Backspace in one part: the input reads "" and says `badInput`, as every browser does. */
  const remove = (half: boolean) => {
    Object.defineProperty(input(), "validity", { configurable: true, value: { badInput: half } });
    fireEvent.keyDown(input(), { key: "Backspace" });
    set("");
    fireEvent.keyUp(input(), { key: "Backspace" });
  };

  it.each(looks)("%s: a date with a part missing is not reported, and leaving, Enter or Escape brings the old one back", (_, inline) => {
    const { onValueChange } = setup(inline);
    for (const leave of [() => fireEvent.blur(input()), () => fireEvent.keyDown(input(), { key: "Enter" }), () => fireEvent.keyDown(input(), { key: "Escape" })]) {
      remove(true);
      expect(input()).toHaveAttribute("data-unsaved");
      leave();
      expect(input().value).toBe("2026-12-29");
      expect(words()).toBe("day 2026-12-29");
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each(looks)("%s: ...also in Firefox, which no longer says `badInput` when the field is left", (_, inline) => {
    const { onValueChange } = setup(inline);
    remove(true);
    fireEvent.keyDown(input(), { key: "Tab" });
    Object.defineProperty(input(), "validity", { configurable: true, value: { badInput: false } });
    fireEvent.blur(input());
    expect(words()).toBe("day 2026-12-29");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each(looks)("%s: every part taken away clears the date, reported once, on leaving", (_, inline) => {
    const { onValueChange } = setup(inline);
    remove(true);
    remove(false);
    fireEvent.blur(input());
    expect(words()).toBe("No date");
    expect(onValueChange.mock.calls).toEqual([[""]]);
  });
});
