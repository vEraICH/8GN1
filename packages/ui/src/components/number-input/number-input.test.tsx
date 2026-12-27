import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { NumberInput } from "./number-input";

const field = () => screen.getByRole("spinbutton", { name: "Seats" });

describe("NumberInput", () => {
  it("is the browser's number field under one name", () => {
    render(<NumberInput aria-label="Seats" />);
    expect(field()).toHaveAttribute("type", "number");
    expect(field()).toHaveAttribute("data-8gn1-number-input", "");
    expect(field()).not.toHaveAttribute("data-8gn1-input");
  });

  it.each(["xs", "sm", "md", "lg"] as const)("is as high as a control at size %s", (size) => {
    render(<NumberInput aria-label="Seats" size={size} />);
    expect(field()).toHaveClass(`control-${size}`);
  });

  it("is md unless told otherwise, and keeps a width it is given", () => {
    render(<NumberInput aria-label="Seats" className="max-w-24" />);
    expect(field()).toHaveClass("control-md", "max-w-24");
  });

  it("fades when disabled, as Input does", () => {
    render(<NumberInput aria-label="Seats" disabled />);
    expect(field()).toBeDisabled();
    expect(field()).toHaveClass("disabled:opacity-50", "disabled:cursor-not-allowed");
  });

  it("passes on what is typed and hands out its element", async () => {
    const onChange = vi.fn((e: React.ChangeEvent<HTMLInputElement>) => e.target.valueAsNumber);
    const ref = React.createRef<HTMLInputElement>();
    render(<NumberInput ref={ref} aria-label="Seats" onChange={onChange} />);
    await userEvent.type(field(), "42");
    expect(onChange).toHaveLastReturnedWith(42);
    expect(ref.current).toBe(field());
  });

  it.each([
    [{}, null],
    [{ min: -10 }, null],
    [{ min: 0 }, "numeric"],
    [{ min: 1, step: 5 }, "numeric"],
    [{ min: 0, step: "0.01" }, "decimal"],
    [{ min: 0, step: "any" }, "decimal"],
    [{ min: 0.5 }, "decimal"],
    [{ min: 0, inputMode: "text" as const }, "text"],
  ])("with %o asks a phone for the keyboard %s", (props, mode) => {
    render(<NumberInput aria-label="Seats" {...props} />);
    expect(field().getAttribute("inputmode")).toBe(mode);
  });

  it("lets go of the focus when the wheel turns over it, so the value cannot slip", () => {
    const onWheel = vi.fn();
    render(<NumberInput aria-label="Seats" defaultValue={5} onWheel={onWheel} />);
    field().focus();
    fireEvent.wheel(field(), { deltaY: 100 });
    expect(field()).not.toHaveFocus();
    expect(field()).toHaveValue(5);
    expect(onWheel).toHaveBeenCalledOnce();
  });

  it("leaves the focus where it is when the wheel turns over a field that does not have it", () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <NumberInput aria-label="Seats" />
      </>,
    );
    screen.getByRole("button").focus();
    fireEvent.wheel(field(), { deltaY: 100 });
    expect(screen.getByRole("button")).toHaveFocus();
  });
});
