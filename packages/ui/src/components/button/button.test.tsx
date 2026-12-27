import * as React from "react";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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

describe("Button while loading", () => {
  const button = () => screen.getByRole("button", { name: "Save" });

  it("keeps its name and says it is busy and off, without losing focus", () => {
    render(<Button loading>Save</Button>);
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).not.toBeDisabled();
    button().focus();
    expect(button()).toHaveFocus();
  });

  it("keeps its words in place, unseen, under a spinner", () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByText("Save")).toHaveClass("opacity-0", "gap-1.5");
    const spinner = button().querySelector("[data-8gn1-spinner]")!;
    expect(spinner.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(button()).toHaveClass("relative");
  });

  it("takes no press, from the pointer or the keyboard", async () => {
    const onClick = vi.fn();
    const onPointerDown = vi.fn();
    const onKeyDown = vi.fn();
    const outside = vi.fn();
    const user = userEvent.setup();
    render(
      <div onClick={outside}>
        <Button loading onClick={onClick} onPointerDown={onPointerDown} onKeyDown={onKeyDown}>
          Save
        </Button>
      </div>,
    );
    await user.click(button());
    await user.keyboard("{Enter} {ArrowDown}");
    expect(onClick).not.toHaveBeenCalled();
    expect(onPointerDown).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(outside).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it("does not send its form, by a press or by Enter in a field", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button type="submit" loading>
          Save
        </Button>
      </form>,
    );
    await user.click(button());
    await user.type(screen.getByLabelText("Name"), "x{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("is as before when not loading", () => {
    render(<Button loading={false}>Save</Button>);
    expect(button()).not.toHaveAttribute("aria-busy");
    expect(button()).not.toHaveAttribute("aria-disabled");
    expect(button().querySelector("span")).toBeNull();
  });

  it("does nothing on a link", () => {
    render(
      <Button asChild loading>
        <a href="#x">Open</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open" });
    expect(link).not.toHaveAttribute("aria-busy");
    expect(link.querySelector("svg")).toBeNull();
  });

  it("shows an inline value as text: no frame at rest, its words at the left, as wide as it is given", () => {
    render(<Button variant="inline">Robin Stone</Button>);
    const b = screen.getByRole("button", { name: "Robin Stone" });
    expect(b).toHaveClass("font-normal", "text-foreground", "justify-start", "border-transparent", "-ml-2", "control-md");
    expect(b).not.toHaveClass("font-medium", "px-3");
    expect(b).toHaveAttribute("type", "button");
  });

  it("lets an inline value with nothing chosen be in the placeholder colour", () => {
    render(<Button variant="inline" className="text-placeholder">Nobody</Button>);
    expect(screen.getByRole("button")).toHaveClass("text-placeholder");
    expect(screen.getByRole("button")).not.toHaveClass("text-foreground");
  });

  it("keeps the type it is given, and sets none on other variants", () => {
    render(
      <>
        <Button variant="inline" type="submit">a</Button>
        <Button>b</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "a" })).toHaveAttribute("type", "submit");
    expect(screen.getByRole("button", { name: "b" })).not.toHaveAttribute("type");
  });
});
