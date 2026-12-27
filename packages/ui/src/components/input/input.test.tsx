import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Checkbox, Field, Input, Select, Textarea } from "./input";

describe("Input / Field", () => {
  it("renders an input associated with its label", () => {
    render(
      <Field htmlFor="title" label="Task title">
        <Input id="title" defaultValue="Workload view" />
      </Field>,
    );
    expect(screen.getByLabelText("Task title")).toHaveValue("Workload view");
  });

  it("shows the error message and marks the input invalid", () => {
    render(
      <Field htmlFor="est" label="Estimate" error="Must be positive">
        <Input id="est" aria-invalid />
      </Field>,
    );
    expect(screen.getByText("Must be positive")).toBeInTheDocument();
    expect(screen.getByLabelText("Estimate")).toHaveAttribute("aria-invalid", "true");
  });

  it("Select renders a native select with options", () => {
    render(
      <Select aria-label="Priority" defaultValue="high">
        <option value="high">High</option>
        <option value="low">Low</option>
      </Select>,
    );
    const select = screen.getByLabelText("Priority");
    expect(select.tagName).toBe("SELECT");
    expect(select).toHaveValue("high");
    fireEvent.change(select, { target: { value: "low" } });
    expect(select).toHaveValue("low");
  });

  it("Checkbox is a native checkbox that toggles", () => {
    render(<Checkbox aria-label="Step 1" defaultChecked={false} />);
    const box = screen.getByRole("checkbox", { name: "Step 1" });
    fireEvent.click(box);
    expect(box).toBeChecked();
  });
});

describe("Input and friends follow the foundations", () => {
  it.each(["xs", "sm", "md", "lg"] as const)("Input and Select take the %s control height, and no other", (size) => {
    render(
      <>
        <Input size={size} aria-label="a" />
        <Select size={size} aria-label="b" />
      </>,
    );
    for (const el of [screen.getByLabelText("a"), screen.getByLabelText("b")]) {
      expect(el).toHaveClass(`control-${size}`, "corner-sm", "focus-ring");
      expect(el).not.toHaveAttribute("size");
      expect(el.className).not.toMatch(/\b(h-\d|text-(xs|sm)\b|rounded-\[|ring-)/);
    }
  });

  it("is md when no size is written", () => {
    render(<Input aria-label="a" />);
    expect(screen.getByLabelText("a")).toHaveClass("control-md");
  });

  it("gives a field's text the title step on a phone", () => {
    render(
      <>
        <Input aria-label="a" />
        <Textarea aria-label="b" />
        <Select aria-label="c" />
      </>,
    );
    for (const name of ["a", "b", "c"]) expect(screen.getByLabelText(name)).toHaveClass("max-sm:text-title");
  });

  it("gives a Textarea the body step and no control height", () => {
    render(<Textarea aria-label="a" />);
    const el = screen.getByLabelText("a");
    expect(el).toHaveClass("text-body", "min-h-16");
    expect(el.className).not.toContain("control-");
  });

  it("sizes a Checkbox in steps", () => {
    render(<Checkbox aria-label="a" />);
    expect(screen.getByLabelText("a")).toHaveClass("size-3.5", "focus-ring");
  });

  it("writes each name on its element, with no value", () => {
    const { container } = render(
      <Field htmlFor="i" label="Label" hint="Hint">
        <Input id="i" />
        <Textarea aria-label="t" />
        <Select aria-label="s" />
        <Checkbox aria-label="c" />
      </Field>,
    );
    for (const name of ["field", "input", "textarea", "select", "checkbox"]) {
      expect(container.querySelector(`[data-8gn1-${name}]`)?.getAttribute(`data-8gn1-${name}`)).toBe("");
    }
    expect(screen.getByText("Label")).toHaveClass("text-small", "role-default");
    expect(screen.getByText("Hint")).toHaveClass("text-small", "role-subtle");
  });

  it("shows a disabled control as one and says with the pointer that it cannot be used", () => {
    render(
      <>
        <Input aria-label="input" disabled />
        <Textarea aria-label="textarea" disabled />
        <Select aria-label="select" disabled />
        <Checkbox aria-label="checkbox" disabled />
      </>,
    );
    for (const name of ["input", "textarea", "select"]) {
      expect(screen.getByLabelText(name)).toBeDisabled();
      expect(screen.getByLabelText(name)).toHaveClass("disabled:opacity-50", "disabled:cursor-not-allowed");
    }
    // The browser greys a checkbox itself; a second fade would hide whether it is ticked.
    expect(screen.getByLabelText("checkbox")).toHaveClass("disabled:cursor-not-allowed");
    expect(screen.getByLabelText("checkbox")).not.toHaveClass("disabled:opacity-50");
  });
});
