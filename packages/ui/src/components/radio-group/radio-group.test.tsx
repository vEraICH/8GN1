import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Radio, RadioGroup, type RadioGroupProps } from "./radio-group";

const three = (props: Partial<RadioGroupProps> = {}) => (
  <RadioGroup label="How often" {...props}>
    <Radio value="day" label="Every day" />
    <Radio value="week" label="Every week" hint="On Monday." />
    <Radio value="month" label="Every month" />
  </RadioGroup>
);
const radio = (name: string) => screen.getByRole("radio", { name });

describe("RadioGroup", () => {
  it("names the group, each option, and gives the hint as the description", () => {
    render(three());
    expect(screen.getByRole("radiogroup", { name: "How often" })).toBeInTheDocument();
    expect(radio("Every week")).toHaveAccessibleDescription("On Monday.");
    expect(radio("Every day")).not.toHaveAttribute("aria-describedby");
  });

  it("chooses exactly one, and keeps the state when asked to", async () => {
    const onValueChange = vi.fn();
    render(three({ defaultValue: "week", onValueChange }));
    expect(radio("Every week")).toBeChecked();
    await userEvent.click(screen.getByText("Every month"));
    expect(radio("Every month")).toBeChecked();
    expect(radio("Every week")).not.toBeChecked();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("month");
  });

  it("chooses when the hint is pressed", async () => {
    render(three());
    await userEvent.click(screen.getByText("On Monday."));
    expect(radio("Every week")).toBeChecked();
  });

  it("leaves the state to the caller, also while nothing is chosen", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(three({ value: null, onValueChange }));
    await userEvent.click(radio("Every day"));
    expect(onValueChange).toHaveBeenCalledWith("day");
    expect(radio("Every day")).not.toBeChecked();
    rerender(three({ value: "day", onValueChange }));
    expect(radio("Every day")).toBeChecked();
  });

  it("moves and chooses with the arrow keys, as the browser does", async () => {
    render(three({ defaultValue: "day" }));
    await userEvent.tab();
    expect(radio("Every day")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(radio("Every week")).toBeChecked();
  });

  it("keeps two groups apart, and takes a name for a form", () => {
    render(
      <form aria-label="f">
        {three({ defaultValue: "day", name: "often" })}
        {three({ defaultValue: "month" })}
      </form>,
    );
    const [first, , third, fourth] = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(first!.name).toBe("often");
    expect(fourth!.name).not.toBe("often");
    expect(first).toBeChecked();
    expect(third).not.toBeChecked();
    expect(new FormData(screen.getByRole("form") as HTMLFormElement).get("often")).toBe("day");
  });

  it("says what is wrong, in the danger text shade", () => {
    render(three({ error: "Choose one." }));
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAccessibleDescription("Choose one.");
    expect(screen.getByText("Choose one.")).toHaveClass("text-small", "text-danger-text");
  });

  it("switches every option off when the group is disabled", () => {
    render(three({ disabled: true }));
    for (const el of screen.getAllByRole("radio")) expect(el).toBeDisabled();
  });

  it("follows the foundations", () => {
    render(three());
    const el = radio("Every day");
    expect(el).toHaveClass("size-3.5", "accent-primary", "focus-ring");
    expect(el.closest("label")).toHaveClass("touch-area", "max-sm:min-h-10");
    expect(screen.getByText("How often")).toHaveClass("text-small", "role-default");
    expect(screen.getByText("On Monday.")).toHaveClass("role-subtle");
    expect(el.getAttribute("data-8gn1-radio")).toBe("");
    expect(screen.getByRole("radiogroup").getAttribute("data-8gn1-radio-group")).toBe("");
  });

  it("refuses a Radio outside a group, with a message that says so", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Radio value="a" label="A" />)).toThrow("must be inside <RadioGroup>");
    quiet.mockRestore();
  });
});
