import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Checkbox, Field, Input, Select } from "./input";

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
