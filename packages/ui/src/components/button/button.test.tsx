import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./button";

describe("Button", () => {
  it("renders a button with the primary variant by default", () => {
    render(<Button>Create task</Button>);
    const btn = screen.getByRole("button", { name: "Create task" });
    expect(btn).toHaveClass("bg-primary");
  });

  it("applies the destructive variant", () => {
    render(<Button variant="destructive">Delete</Button>);
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("bg-danger");
  });

  it("renders as its child element when asChild is set", () => {
    render(
      <Button asChild>
        <a href="/x">Open</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open" });
    expect(link).toHaveClass("bg-primary");
  });

  it("is disabled when the disabled prop is set", () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("takes its height from the theme, by the one set of size names", () => {
    render(
      <>
        <Button size="xs">A</Button>
        <Button size="sm">B</Button>
        <Button>C</Button>
        <Button size="lg">D</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "A" })).toHaveClass("control-xs");
    expect(screen.getByRole("button", { name: "B" })).toHaveClass("control-sm");
    expect(screen.getByRole("button", { name: "C" })).toHaveClass("control-md");
    expect(screen.getByRole("button", { name: "D" })).toHaveClass("control-lg");
  });

  it("is a square at its own size when iconOnly is set", () => {
    render(
      <Button size="sm" iconOnly aria-label="Add">
        <svg />
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Add" });
    expect(btn).toHaveClass("control-sm", "aspect-square", "px-0");
    expect(btn).not.toHaveClass("px-2");
  });

  it("writes its name and its variant on its element", () => {
    render(
      <>
        <Button>Save</Button>
        <Button variant="ghost">Cancel</Button>
        <Button asChild variant="outline">
          <a href="/x">Open</a>
        </Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("data-8gn1-button", "variant=primary");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("data-8gn1-button", "variant=ghost");
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("data-8gn1-button", "variant=outline");
  });

  it("has no shadow and draws its focus ring as an outline", () => {
    render(<Button variant="secondary">Duplicate</Button>);
    const btn = screen.getByRole("button", { name: "Duplicate" });
    expect(btn.className).not.toMatch(/shadow|ring-/);
    expect(btn).toHaveClass("focus-ring", "corner-sm");
  });
});
