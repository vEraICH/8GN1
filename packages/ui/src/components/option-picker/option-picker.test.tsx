import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OptionPicker } from "./option-picker";

const options = [{ label: "Park it", detail: "later" }, { label: "Add it to this sprint now", detail: "one step" }, { label: "Cancel it" }];

describe("OptionPicker (pick, then confirm)", () => {
  it("a tap only selects: nothing is confirmed, and Confirm names the choice", () => {
    const onConfirm = vi.fn();
    render(<OptionPicker options={options} onConfirm={onConfirm} />);
    expect(screen.queryByRole("button", { name: /^Confirm/ })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /Add it to this sprint now/ }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: /Add it to this sprint now/ }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("button", { name: "Confirm: Add it to this sprint now" })).toBeTruthy();
  });

  it("only Confirm records, with the index of the option in the card's own order", () => {
    const onConfirm = vi.fn();
    render(<OptionPicker options={options} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("radio", { name: /Add it to this sprint now/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm: Add it to this sprint now" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(1);
  });

  it("Back clears the selection and records nothing; a tap on another option moves it", () => {
    const onConfirm = vi.fn();
    render(<OptionPicker options={options} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByRole("radio", { name: /Park it/ }));
    fireEvent.click(screen.getByRole("radio", { name: /Cancel it/ }));
    expect(screen.getByRole("button", { name: "Confirm: Cancel it" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("button", { name: /^Confirm/ })).toBeNull();
    expect(screen.getAllByRole("radio").every((r) => r.getAttribute("aria-checked") === "false")).toBe(true);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("options keep the order they were given, and a mark sits on its own option without moving it", () => {
    render(
      <OptionPicker
        options={options}
        marks={[{ index: 2, text: "Builder picks" }, { index: 0, text: "Reviewer picks", reason: "Smaller blast radius", tone: "reviewer" }]}
        onConfirm={() => undefined}
      />,
    );
    expect(screen.getAllByRole("radio").map((r) => r.getAttribute("data-option-index"))).toEqual(["0", "1", "2"]);
    const first = screen.getAllByRole("radio")[0]!;
    expect(first.textContent).toContain("Reviewer picks");
    expect(first.textContent).toContain("Smaller blast radius");
    expect(screen.getAllByRole("radio")[2]!.textContent).toContain("Builder picks");
    expect(screen.getAllByRole("radio")[1]!.textContent).not.toContain("picks");
  });

  it("the note slot appears with the selection, and a busy picker cannot be tapped", () => {
    const { rerender } = render(<OptionPicker options={options} onConfirm={() => undefined}><span>note slot</span></OptionPicker>);
    expect(screen.queryByText("note slot")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /Park it/ }));
    expect(screen.getByText("note slot")).toBeTruthy();
    rerender(<OptionPicker options={options} busy onConfirm={() => undefined}><span>note slot</span></OptionPicker>);
    expect((screen.getByRole("radio", { name: /Cancel it/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
